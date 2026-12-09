from collections import Counter
import subprocess
import unittest
from unittest.mock import patch

from update_contributors import contributor_counts, list_items, render


def account(login, kind="User"):
    return {"login": login, "type": kind}


class ContributorCreditsTests(unittest.TestCase):
    def test_counts_commit_authors_and_merged_pull_authors_once(self):
        authors = [account("Alice"), account("Casey"), account("automation", "Bot")]
        pulls = [
            {"number": 1, "user": account("alice"), "merged_at": "2026-12-05"},
            {"number": 1, "user": account("Alice"), "merged_at": "2026-12-05"},
            {"number": 2, "user": account("Bob"), "merged_at": "2026-12-05"},
            {"number": 3, "user": account("Closed"), "merged_at": None},
            {"number": 4, "user": None, "merged_at": "2026-12-05"},
            {"number": 5, "user": account("automation", "Bot"), "merged_at": "2026-12-05"},
        ]
        self.assertEqual(contributor_counts(authors, pulls), Counter(alice=1, bob=1, casey=0))

    def test_ignores_invalid_handles_and_renders_a_stable_list(self):
        self.assertFalse(contributor_counts([account("bad](url)")], []))
        output = render(Counter(zebra=0, bob=2, alice=2))
        self.assertLess(output.index("github.com/alice"), output.index("github.com/bob"))
        self.assertLess(output.index("github.com/bob"), output.index("github.com/zebra"))
        self.assertIn("Contributors will appear here", render(Counter()))

    @patch("update_contributors.subprocess.run")
    def test_consumes_all_paginated_results(self, run):
        run.return_value.stdout = '[[{"number": 1}], [{"number": 2}]]'
        self.assertEqual(list(list_items("repos/org/app/pulls")), [{"number": 1}, {"number": 2}])
        self.assertIn("--paginate", run.call_args.args[0])
        self.assertTrue(run.call_args.kwargs["check"])

    @patch("update_contributors.subprocess.run")
    def test_api_failure_propagates(self, run):
        run.side_effect = subprocess.CalledProcessError(1, "gh")
        with self.assertRaises(subprocess.CalledProcessError):
            list(list_items("repos/org/app/pulls"))


if __name__ == "__main__":
    unittest.main()
