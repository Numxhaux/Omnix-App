#!/usr/bin/env python3
"""Verify Supabase password sign-in and its managed Firebase push function."""

import json
import secrets
import subprocess
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from uuid import uuid4

PROJECT_REF = "qsaaipuaxcreiljnwcgs"


def main():
    origin = f"https://{PROJECT_REF}.supabase.co"
    result = subprocess.run([
        "npx", "-y", "supabase@latest", "projects", "api-keys", f"--remote={PROJECT_REF}",
        "--reveal", "--output-format", "json",
    ], capture_output=True, text=True, check=False)
    if result.returncode:
        raise SystemExit("The Supabase CLI could not retrieve project credentials.")
    keys = {row["name"]: row["api_key"] for row in json.loads(result.stdout)["keys"] if row["type"] == "legacy"}
    public_key, service_key = keys.get("anon"), keys.get("service_role")
    if not public_key or not service_key:
        raise SystemExit("Supabase client and service credentials are required for isolated test account cleanup.")

    def request(method, path, *, key=public_key, token=None, value=None):
        headers = {"apikey": key, "Authorization": f"Bearer {token or key}", "Content-Type": "application/json"}
        data = None if value is None else json.dumps(value).encode()
        req = Request(origin + path, data=data, headers=headers, method=method)
        try:
            with urlopen(req, timeout=20) as response:
                data = response.read()
                return response.status, json.loads(data) if data else None
        except HTTPError as error:
            return error.code, None

    def expect(result, expected, context):
        status, value = result
        if status not in expected:
            raise RuntimeError(f"{context} returned HTTP {status}.")
        return value

    email = f"omnix-notification-check-{uuid4()}@example.test"
    password = secrets.token_urlsafe(32)
    notification_token = "omnix-managed-smoke-" + secrets.token_urlsafe(32)
    user = expect(request("POST", "/auth/v1/admin/users", key=service_key, value={
        "email": email, "password": password, "email_confirm": True,
    }), {200, 201}, "Disposable account creation")
    uid = user["id"]
    path = "/rest/v1/omux_push_registrations?" + urlencode({"owner_id": f"eq.{uid}", "select": "owner_id"})
    bearer = None
    try:
        session = expect(request("POST", "/auth/v1/token?grant_type=password", value={
            "email": email, "password": password,
        }), {200}, "Supabase password sign-in")
        bearer = session["access_token"]
        endpoint = "/functions/v1/omux-push"
        expect(request("POST", endpoint, value={"action": "register", "token": notification_token}), {401}, "Anonymous registration rejection")
        expect(request("POST", endpoint, token=bearer, value={
            "action": "register", "token": notification_token,
        }), {204}, "Managed push registration")
        persisted = expect(request("GET", path, key=service_key), {200}, "Registration lookup")
        if persisted != [{"owner_id": uid}]:
            raise RuntimeError("The managed function did not bind the registration to the test account.")
        expect(request("GET", path, token=bearer), {403}, "Direct registration access rejection")
        # A random, unpaired device causes the deployed function to request a Google
        # messaging token and then find zero delivery targets. No push is sent.
        expect(request("POST", endpoint, token=bearer, value={
            "action": "send", "device": str(uuid4()), "terminal": str(uuid4()),
            "event": str(uuid4()), "status": "done",
        }), {204}, "Managed Firebase messaging credential check")
        expect(request("POST", endpoint, token=bearer, value={
            "action": "unregister", "token": notification_token,
        }), {204}, "Managed push unregistration")
        if expect(request("GET", path, key=service_key), {200}, "Cleanup lookup"):
            raise RuntimeError("The test registration was not removed.")
        print("Verified Supabase email/password and Firebase messaging authorization through the managed function.")
    finally:
        expect(request("DELETE", f"/auth/v1/admin/users/{uid}", key=service_key), {200, 204}, "Disposable account cleanup")


if __name__ == "__main__":
    try:
        main()
    except (RuntimeError, OSError) as error:
        raise SystemExit(str(error)) from None
