# Contributing to Omnix App

Bug reports, documentation fixes, and code changes are welcome. Please follow the [Code of Conduct](CODE_OF_CONDUCT.md). For a potential vulnerability, use the [private reporting process](SECURITY.md).

## Report a bug or propose a change

Search existing issues first. A bug report should include the Omnix version or commit, OS and device, the shortest steps to reproduce the problem, and what you expected to happen. For UI issues, include a screenshot with sample data or with private information removed. For a feature request, describe the task you want to complete and where the current workflow falls short.

## Make a change

1. Create a branch and follow the [build guide](docs/build.md) for your target platform.
2. Keep the change focused. Reuse the existing workspace UI and API patterns, and keep targets that share the code in mind.
3. Run `npm test`. Build and exercise the affected platform when changing device-specific behavior. Use an authorized test workspace for changes that read or write workspace data.
4. Open a pull request with the reason for the change, what you verified, and any affected platforms you couldn't test. Include before and after screenshots for visible changes.

## Verify the affected flow

| Area | Checks |
| --- | --- |
| Sign-in | Complete sign-in, cancel the browser handoff, and check sign-out. Keep loopback available when running the desktop auth tests. |
| Workspace UI | Switch spaces, verify search and Inbox show the active workspace, and open a task and return. Check source links and theme persistence when those surfaces change. |
| Mobile | Try Android Back, the keyboard, safe areas, and a narrow screen. For resume changes, reopen the app and check the last workspace or draft. |
| Omnix Control | Pair with a test Mac, verify reconnect and cancellation, and check that a failed send preserves the draft. |

Keep signing keys, service credentials, auth tokens, pairing links, and real workspace records out of commits, issues, and screenshots. Backend migration and notification verification scripts target managed services and belong in a maintainer workflow. [Backend guide](docs/backend.md)
