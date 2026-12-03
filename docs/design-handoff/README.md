# Omnix desktop and native mobile design handoff

- [Desktop interactive review](index.html) opens the revised workspace. Use **Screen** to select any of the 52 desktop screens and states. Select **Screen note** to read its handoff without leaving the preview.
- [Native mobile interactive review](mobile.html) opens the phone design. Use **Platform** to compare iOS and Android navigation treatments and **Screen** to select a mobile mockup.
- [All 70 screen notes](SCREENS.md) cover the desktop screens and 18 mobile screens, with an acceptance note for each.
- [Controls and implementation notes](CONTROLS.md) cover interaction states, layouts, and the boundary for Omnix Control.
- [Native Settings reference board in Figma](https://www.figma.com/design/bPkvrjKSb8FiHTK23EUDPO/Omnix-Desktop-Redesign?node-id=22-4915) shows the five revised desktop and mobile settings sections. The interactive revision is available in the local review. The original editable prototype still has the previous settings frames.

Open either HTML file from this folder, or serve the folder locally with `python3 -m http.server 8764 --bind 127.0.0.1 --directory docs/design-handoff`. The review uses static sample data and requires no account, server API, device, or terminal connection.

## What changed

Desktop settings follow the current local Omnix app. The **Settings** heading sits above five horizontal sections. The active tab uses the action color. Personal info uses an avatar summary and individual row actions. Workspace is a read-only summary with a link to web management. Other account controls are available on the web. The global workspace navigation stays available.

The desktop layout uses shared content gutters, toolbar alignment, consistent controls, and stable heading and table spacing. The phone design uses stacked records, a native tab model, and sheets for filters and source details. Omnix Control is reached through **More** in the native mobile design.

## Local references

- Omnix web settings shell at `~/bibek_code/Omnix/frontend/components/settings/SettingsShell.tsx` supplies the horizontal tab order and layout hierarchy.
- Omnix desktop wrapper at `~/bibek_code/Omnix-App/src-tauri` and `shell` supplies the desktop browser sign-in handoff and recovery context.
- Omux iOS at `~/bibek_code/Omux/Mobile/OmuxMobile` and Android at `~/bibek_code/Omux/Android/app/src/main/java/app/omux/android` supply device discovery, pairing, and terminal session controls.

## Review checks

All 52 desktop and 18 mobile entries rendered in Chromium. The browser checks exercised profile edit, appearance, theme, task filtering and sorting, the List-to-Board transition, lane defaults, device discovery, failed connection and cancellation, camera-denied fallback, and simulated terminal input. The native review was checked at 402 CSS pixels. Production authentication, real pairing, and access to a live shell require native app integration and device testing.
