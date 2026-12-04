# Omnix App

Omnix brings your workspace to macOS, Windows, Android, and iOS. Ask questions about your team's sources, inspect the evidence behind answers, and keep track of decisions, tasks, and discussions across devices.

[Open Omnix on the web](https://www.omni-x.co.in/) · [Build the app](#build-from-source) · [Contribute](CONTRIBUTING.md) · [Report a security issue](SECURITY.md)

## Screenshots

![Omnix desktop home with the workspace sidebar, chat composer, recent work, and items that need attention](docs/screenshots/desktop-home.png)

**Desktop.** Start a conversation or pick up recent work.

<details>
<summary>Desktop chat and source inspector</summary>

![Omnix desktop chat with a workspace answer and its sources open in the right sidebar](docs/screenshots/desktop-chat.png)

</details>

| Android home | Android workspace switcher |
| :---: | :---: |
| <img src="docs/screenshots/android-home.png" width="290" alt="Omnix Android home with the Engineering workspace selector, profile avatar, recent work, and bottom navigation"> | <img src="docs/screenshots/android-workspaces.png" width="290" alt="Omnix Android workspace switcher with Engineering expanded to show its subspaces"> |

These captures show the implemented client UI with sample workspace data, rendered in a desktop browser and the Android emulator.

## What you can do

- **Ask and verify.** Chat about workspace sources and open the evidence behind a response.
- **Find and follow work.** Search across records, follow discussions and mentions, and manage tasks in a list or on a board.
- **Switch spaces on your phone.** Tap the workspace name to open the switcher and expand a parent workspace to see its subspaces. Android can resume recent work and open chat, search, or Control from launcher shortcuts.
- **Switch between Omnix and Omux on your phone.** Open the app mode menu at the top left and choose **Omux** to pair with a Mac, open a terminal, or check the Agent inbox. In a running terminal, choose **Options → Start Omnix CLI** to run `omnix` at the Mac’s shell prompt. Install Omnix CLI on the Mac first.

## Build from source

Install Node.js with npm, Rust **1.92 or newer**, and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for your platform. Run these commands from the repository root.

```sh
npm ci
npm test
```

| Target | Build command |
| --- | --- |
| macOS debug app | `npm run tauri -- build --debug --bundles app -- --locked` |
| Windows installer | `npm run tauri -- build --bundles nsis -- --locked` |
| Android ARM64 debug APK | `npm run tauri -- android build --debug --apk --target aarch64` |
| iOS | `npm run tauri -- ios build` |

For platform setup, output paths, install commands, and signing, see the [build guide](docs/build.md). You can build the client locally. Signing in and accessing live workspaces requires an Omnix account and an internet connection.

## Repository guide

| Path | Contents |
| --- | --- |
| [`shell/`](shell/) | Bundled sign-in handoff and offline pages |
| [`src-tauri/src/`](src-tauri/src/) | Tauri entry point, workspace UI, and API integration |
| [`src-tauri/gen/android/`](src-tauri/gen/android/) | Android project, launcher shortcuts, and Omnix Control |
| [`src-tauri/gen/apple/`](src-tauri/gen/apple/) | iOS project and the local OmuxSessions Swift package |
| [`docs/design-handoff/`](docs/design-handoff/README.md) | Design review examples and screen catalog |
| [`scripts/`](scripts/) | Maintainer tools for managed notifications and backend migration |

The app packages an Omnix workspace UI in a Tauri client and uses the hosted Omnix API for sign-in, chat, and collaboration. Supabase remains authoritative for accounts and workspace records. Firebase supports Android notifications and optional Firestore storage for selected Inbox data. See the [backend guide](docs/backend.md) for the service boundaries and maintainer procedures.

## Project policies

- [Contributing](CONTRIBUTING.md) describes how to report bugs, submit changes, and verify builds.
- [Code of Conduct](CODE_OF_CONDUCT.md) sets expectations for participation.
- [Security Policy](SECURITY.md) explains how to report vulnerabilities privately.
- [MIT License](LICENSE) covers Omnix App project code. Bundled assets and dependencies carry their own [third-party notices](THIRD_PARTY_NOTICES.md).
