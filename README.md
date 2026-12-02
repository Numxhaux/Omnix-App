# Omnix App Prototype

Review the signed-in Omnix experience at laptop and phone widths. The prototype is a responsive browser app with bundled fixtures, fonts, and icons. It opens in Atlas Studio with a blank draft on first launch. All interactions run locally.

## Run

From this directory, start a static server and open [the prototype](http://127.0.0.1:4173).

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Drafts, uploaded file names, decisions, inbox read states, filters, scroll positions, and preferences are stored in this browser. Clear this origin’s site data or use a private window to start fresh. Attachment selection keeps names only.

## Review checklist

| Flow | What to try |
| --- | --- |
| Citation trail | Open **Conversations → Release readiness**, type a draft, scroll to **Open decision**, open **Review setup instructions**, then go back twice. Check that the draft, scroll position, and focus return. Desktop keeps the thread beside the decision preview. Mobile opens a single decision screen. Try **Open full record** and **Copy response** as well. |
| Composer | Use **Review release readiness**, edit the prompt, then send. Stop partway through and retry. The partial output stays visible after Stop, and Retry reuses the original prompt. Use **Attach files** to select a file, remove it, or test progress and retry with **Add setup notes**. |
| Workspace scope | Switch between **Atlas Studio** and **Harbor Labs**. Each workspace has distinct threads and records, and retains its own drafts, filters, and thread scroll positions. The workspace hub links to Decisions, Tasks, Initiatives, Sources, Team, and GitHub issues. Filter decisions by status or create a locally saved decision. |
| Search and inbox | **Find a decision** presets the Records filter. Try all four filters, then open and return from a result. In Inbox, open Maya Chen’s mention from **Unread** and check that it leaves the unread view. |
| Settings | Open Account, Appearance, Notifications, Security, and CLI Devices. Appearance applies theme, text size, and Reduce Motion locally. Service-backed actions display a disabled state and a reason. |
| Failure states | Open **Prototype scenarios** in the title bar. **Offline** and **Fail next send** keep the composer draft available for retry. **Lost workspace access** opens Fieldnote, which has restricted records and a way to switch back. |

## Browser checks

`verify.cjs` exercises the main flows with Playwright in Chrome. Start the server first. If Playwright is already installed elsewhere, set `PLAYWRIGHT_MODULE` to its module directory. Set `OMNIX_SCREENSHOTS` to a directory to capture the home and citation screens.

```sh
node verify.cjs
```

The phone checks use browser viewport and touch emulation. Native keyboard, safe-area behavior on hardware, and pixel matching against the Figma boards still need review. This prototype uses the written interaction brief and Omnix’s repository assets and route inventory because the supplied Figma boards were inaccessible in the build environment.
