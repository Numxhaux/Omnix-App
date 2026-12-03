#!/usr/bin/env python3
"""Copy existing Omnix identities to Firebase without logging account data."""

import argparse
import base64
import json
import re
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

FIREBASE_PROJECT = "omnix-61746"
SUPABASE_PROJECT = "qsaaipuaxcreiljnwcgs"
FIREBASE = ["npx", "-y", "firebase-tools@latest"]
BCRYPT = re.compile(r"\$2[aby]\$\d{2}\$[A-Za-z0-9./]{53}")

ACCOUNTS = """
SELECT u.id::text AS uid, u.email, u.encrypted_password,
       u.email_confirmed_at IS NOT NULL AS verified,
       (u.deleted_at IS NOT NULL OR u.banned_until > now() OR u.is_anonymous OR u.is_sso_user
        OR EXISTS (SELECT 1 FROM auth.mfa_factors AS f WHERE f.user_id = u.id)) IS TRUE AS unsupported,
       COALESCE(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name') AS display_name,
       (SELECT jsonb_agg(jsonb_build_object('provider', i.provider, 'subject', i.provider_id))
        FROM auth.identities AS i WHERE i.user_id = u.id) AS identities
FROM auth.users AS u ORDER BY u.id;
"""


def run(command, *, cwd=None):
    result = subprocess.run(command, cwd=cwd, capture_output=True, text=True, check=False)
    if result.returncode:
        raise SystemExit(f"{command[2]} {command[3]} failed with status {result.returncode}.")
    return result.stdout


def firebase_users(path):
    run([*FIREBASE, "auth:export", str(path), "--format=json", "--project", FIREBASE_PROJECT])
    return json.loads(path.read_text()).get("users", [])


def convert(rows):
    users = []
    emails = set()
    for row in rows:
        email = row["email"]
        if row["unsupported"] or not email or email.casefold() in emails:
            raise SystemExit("Source includes an unsupported or duplicate account. Resolve it before importing.")
        emails.add(email.casefold())
        user = {"localId": row["uid"], "email": email, "emailVerified": row["verified"]}
        if row["display_name"]:
            user["displayName"] = row["display_name"][:128]
        password = row["encrypted_password"]
        if password:
            if not BCRYPT.fullmatch(password):
                raise SystemExit("Source includes an unsupported password hash.")
            user["passwordHash"] = base64.b64encode(password.encode()).decode()
        providers = []
        for identity in row["identities"] or []:
            if identity["provider"] == "email":
                continue
            if identity["provider"] != "google" or not identity["subject"]:
                raise SystemExit("Source includes an unsupported federated identity.")
            providers.append({"providerId": "google.com", "rawId": identity["subject"]})
        if providers:
            user["providerUserInfo"] = providers
        users.append(user)
    return users


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, default=Path(__file__).resolve().parents[2] / "Omnix")
    parser.add_argument("--apply", action="store_true", help="Import missing accounts into the configured Firebase project.")
    args = parser.parse_args()
    output = run(["npx", "-y", "supabase@latest", "db", "query", f"--remote={SUPABASE_PROJECT}", "--read-only", ACCOUNTS], cwd=args.source)
    users = convert(json.loads(output[output.index("{"):])["rows"])
    with TemporaryDirectory(prefix="omnix-firebase-auth-") as temporary:
        path = Path(temporary) / "firebase-accounts.json"
        destination = firebase_users(path)
        ids = {user["localId"]: user.get("email", "").casefold() for user in destination}
        emails = {email: uid for uid, email in ids.items()}
        for user in users:
            uid, email = user["localId"], user["email"].casefold()
            if ids.get(uid, email) != email or emails.get(email, uid) != uid:
                raise SystemExit("Firebase has an email or UID collision. No accounts were imported.")
        pending = [user for user in users if user["localId"] not in ids]
        print(f"Source accounts: {len(users)}. Pending import: {len(pending)}.")
        if not args.apply or not pending:
            return
        path.write_text(json.dumps({"users": pending}))
        path.chmod(0o600)
        run([*FIREBASE, "auth:import", str(path), "--hash-algo", "BCRYPT", "--project", FIREBASE_PROJECT, "--non-interactive"])
        verified = {user["localId"]: user.get("email", "").casefold() for user in firebase_users(path)}
        if any(verified.get(user["localId"]) != user["email"].casefold() for user in users):
            raise SystemExit("Firebase verification failed. Some source identities are missing.")
        print(f"Verified {len(users)} Firebase identities. {sum('passwordHash' in user for user in users)} password hashes supplied.")


if __name__ == "__main__":
    main()
