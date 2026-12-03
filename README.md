# Omnix App

Omnix App packages the existing authenticated Omnix client in a Tauri application. It starts at [Omnix Chat](https://www.omni-x.co.in/chat). The deployed application owns sign-in, workspaces, conversations, citations, records, and integrations. An internet connection and an Omnix account are required.

The installed app uses the deployed Omnix interface. Email and password sign-in use the existing Omnix account flow. On Android, **Continue with Google** opens a Chrome Auth Tab and returns to Omnix to establish the app session. The app keeps the PKCE verifier in the Omnix WebView and accepts a one-time authorization code from Chrome. This requires a Chrome version that supports Auth Tabs and the exact `in.co.omnix.workspace://auth/callback` redirect in the Omnix Supabase project's allowlist. On other platforms, use email to sign in from the embedded view.

The desktop **Workspace** menu opens the workspace, reloads the current page, and provides connection help. Remote pages receive no Tauri capabilities. The package contains no seed records, simulated writes, test identities, demo responses, or service credentials.

## Figma interface in 0.1.1

The native app applies a monochrome presentation layer to the authenticated Omnix client. It uses the signed-in shell, workspace selector, composer, search, and history already connected to the deployed service. The presentation script runs only on the Omnix web origin and does not read credentials or call the API.

The [desktop board](https://www.figma.com/design/mh98WzxBUZ03CpEckUQrlV/Omnix?node-id=28-3), [phone board](https://www.figma.com/design/mh98WzxBUZ03CpEckUQrlV/Omnix?node-id=28-139), and [interaction handoff](https://www.figma.com/design/mh98WzxBUZ03CpEckUQrlV/Omnix?node-id=28-439) guided the navigation, workspace hub, and composer layout. The native view supports the currently deployed authenticated shell and the newer web shell in the Omnix source tree.

Authenticated Chromium checks at 1366×768 and 390×844 covered opening a new conversation, editing the release-readiness starter, opening Search, opening Conversations, and reaching Workspace. The 0.1.1 macOS, Android, and Windows test packages were rebuilt. The iOS target remains unbuilt on this machine.

The dedicated search filters and desktop citation inspector from Figma remain pending. The current Search and decision destinations still use the hosted Omnix behavior.

## Build

Install [Tauri’s platform prerequisites](https://v2.tauri.app/start/prerequisites/) and Node.js, then run:

```sh
npm ci
npm test
```

| Target | Command |
| --- | --- |
| macOS app bundle | `npm run tauri -- build --bundles app -- --locked` |
| Windows installer on Windows | `npm run tauri -- build --bundles nsis -- --locked` |
| Android debug APK | `npm run tauri -- android init --ci`, then `npm run tauri -- android build --debug --apk` |
| iOS build on a Mac with Xcode | `npm run tauri -- ios init --ci`, then `npm run tauri -- ios build` with the Apple development team and signing environment configured |

The macOS bundle is under `src-tauri/target/release/bundle/macos` for a release build or `src-tauri/target/debug/bundle/macos` for a debug build. Android or iOS initialization is only needed once per checkout if the native project is absent. The debug Android build is for device testing. Public distribution requires platform signing, store configuration where applicable, and platform-specific validation.

## Local build artifacts

The local `artifacts/` directory contains an ad-hoc signed Apple Silicon macOS app ZIP, an ARM64 Android debug APK, and an unsigned x64 Windows test installer. macOS launch and bundle signature checks passed. The Android package signature and ABI checked out. The Windows installer was cross-built on macOS and requires execution testing on Windows. The iOS Xcode project was generated and requires full Xcode and a simulator runtime or signing identity to build.

## Verification on December 3, 2026

- Three native-shell navigation tests passed.
- Deployed desktop and mobile browser tests passed with a disposable authenticated account. Live API checks covered creating and reading a decision, linking a task, workspace search, and inbox reads. Test workspace records and the account were removed.
- The live AI stream returned `AI response is unavailable.` after returning sources. The deployed readiness endpoint also returned HTTP 503. Successful generation, Stop/Retry against a working stream, and AI-generated citation navigation remain unverified.
- Public test registration returned a confirmation-email error. The authenticated test account was provisioned separately, and password sign-in succeeded.

## Verify

- Start the installed app with a fresh profile and confirm it advances to Omnix sign-in. Use an authorized test account for a complete sign-in and workspace check.
- Review conversation send, stop, retry and citation navigation with real records. Verify search and inbox against the selected workspace, then switch workspaces and repeat.
- Check the packaged app on its target device, including window or safe-area behavior, keyboard navigation, file selection, clipboard, and session recovery.
