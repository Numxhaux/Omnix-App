# Omnix controls and implementation handoff

## Alignment and responsive rules

| Region | Desktop | Native phone |
| --- | --- | --- |
| Main shell | 46 px window title bar, 55 px context toolbar, 224 px expanded navigation and 62 px icon rail. | Use system status and keyboard insets. Root navigation includes Home, Search, Inbox, and More. |
| Content | 30 px content inset and 22 px between sections at 1280 px. Align toolbars, lists, and panel headings to the content edge. | 17–20 pt or dp content gutter. Use vertically stacked rows and 44 pt iOS or 48 dp Android touch targets. |
| Settings | Heading, one horizontal strip with Personal info, Workspace, Appearance, Themes, and Terms, and a centered column up to 836 px. Profile uses a summary card and aligned read rows. Workspace management opens on the web. Keep the selected tab visible if the strip scrolls. | Use horizontally scrolling section controls, a single form column, and native pickers and switches. Scroll the selected section into view without moving the document vertically. |
| Records | Align table headers and data cells. Keep numeric values readable and date formats consistent. Board maintains the List query and sort. | Replace tables with stacked rows. Show name first, status second, then owner or date. Use sheets for changes to the result set. |
| Conversation | Keep the composer anchored within the main column. The evidence inspector uses a separate scroll area. Compact widths move evidence below the transcript in the review. | Push conversations into the stack. Present evidence in a sheet and keep the composer visible above the keyboard. |
| Overlays | Anchor menus to the trigger where practical. Forms and confirmations use a dialog. Restore focus to the trigger or the updated content on dismiss. | Prefer native bottom sheets, menu controls, and dialogs. Support system Back. |

The prototype uses light styling, a macOS desktop title bar, and representative iOS and Android phone chrome. The iOS and Android versions should use their platform typography, selection patterns, focus semantics, and navigation transitions.

## Button and control states

| Control | Default and active states | Working behavior | Failure and recovery |
| --- | --- | --- | --- |
| Primary action | One filled action per task surface. Disabled while required fields are empty or a request is pending. | Submit on click or keyboard form submission. Show pending text or spinner within the existing button size. | Preserve editable data. Focus the first field error or announce a form error. |
| Secondary and icon actions | Outline or quiet style. Icon actions have a real accessible name and visible keyboard focus. | Overflow, Close, Back, collapse navigation, upload, refresh, and citation controls retain stable targets. | Present a specific inline reason when blocked. Use a tooltip for an unfamiliar icon. |
| Filter | Unselected button at rest. Show the number of applied groups or the active choice. | Open the contextual panel. For desktop records use the fields in the table header. Use type and date for search. Apply updates results. Cancel retains the last applied values. | Keep the draft panel open after a fetch error. Keep the visible filters if no rows match. Clear resets the relevant filters. |
| Sort | Show the selected order with a check or active treatment. | Use one option at a time. Offer name ascending and descending, recency where a date exists, and status for record lists. Apply immediately with a stable tie-breaker and preserve filter state. | If a sort fails, retain the previous order and offer retry. |
| Date range | Show the effective interval in the trigger. | Commit the chosen interval when selected. Keep source data, counts, and chart dates on the same range and timezone. | Keep the interval when no data is available and distinguish empty results from connection failure. |
| Tabs and segments | One current route or pressed selection. Use text and selection state rather than relying on color alone. | Settings uses route links. Record segments narrow the same list. Tasks List and Board share filters. Inbox All includes read history. | Preserve selection after failures. Ask before discarding unsaved settings when changing route. |
| Settings save and cancel | The profile starts in read mode. Edit name opens an inline field with Save and Cancel. | Save commits the name. Cancel leaves the name unchanged. The handle can be copied and the masked account email is read-only. Appearance switches and theme choices apply immediately. | Keep the draft on failure. Show an authorization message with a read-only form if edits are forbidden. |
| Destructive action | Explicit label inside a confirmation dialog. Keep Cancel distinct. | Sign out, revoke, archive, disconnect, and forget each confirm the affected item. | Keep the original session or record visible until the action succeeds. |
| Composer | Send is disabled without a valid draft. Attach, context, and model have separate controls. | Attach opens a file picker. Context and model choices affect the next send. Keep chat and discussion reply controls distinct. Stop interrupts the current response. Retry reuses the saved request. | Keep draft and partial output. Show rejected file, failed send, or disconnected state separately. |
| Source citation | Inline reference uses a compact numbered button. Selected reference is perceivable with text. | Select the matching excerpt. Closing the inspector restores focus and keeps conversation scroll. | If the original is deleted or unauthorized, keep the supporting excerpt only where access permits and explain the missing link. |
| Upload and file change | Show selected filename and an explicit Remove or Replace action. | Enforce file limits from the actual upload contract. Show pending, indexing, indexed, and failed states. | Retry recoverable transport failures. Offer replacement for invalid files. Preserve other form inputs. |
| Workspace switch | Show workspace name and current selection. | Confirm context before replacing resource views. Refresh scoped search and inbox. Update breadcrumb, sidebar, and composer together. | Keep last authorized workspace and disclose denial. Avoid stale results from the previous workspace. |
| Quick switcher | Input receives focus when opened. A visible highlight follows keyboard selection. | Use the platform shortcut, arrow navigation, Enter to open, Escape to close. | Show no matches without hiding the input or active workspace. |
| Copy and open outside app | Use an explicit Copy or Open label with contextual destination. | Show confirmation after clipboard write and invite users to open authorized links in the system browser. | Provide selectable text when copy is unavailable. Do not imply a link opened when the OS declined it. |

## Omnix Control

**Entry** — Native mobile **More → Omnix Control**. Keep its routes, terminal UI, pairing callbacks, camera permission handling, and native networking out of desktop and export builds. The phone preview is a design artifact. It does not create or modify an export target.

**Identity and discovery** — Start from the signed-in Omnix identity, then resolve the existing Omux device directory entitlement. The standalone iOS app currently owns its account flow in `PhoneAccount.swift` and Android in `OmnixAccount.java`. Validate a shared mobile session contract before removing either standalone authentication path. Show signed in, needs verification, no available Macs, checking, and discovery failure distinctly.

**Pairing** — Reuse the existing Mac Omux **Mobile Access** workflow. Support system camera permissions, the existing QR pairing format, secure manual entry, cancel, and retry. On dismissal invalidate the specific attempt so a delayed result cannot navigate. Prefer the discovered or remembered Mac only where the user has authorized access.

**Connection** — Show the device name during Connecting. Cancel returns to devices. A failed connection offers Retry and Connection help. Distinguish an offline device from missing permissions or an invalid pairing link. Keep the Mac Omux host awake and connected. Follow the existing local-network and Tailscale behavior.

**Terminal session** — List title, directory, running or exited state. Scope each stream to its selected device and session. Keep input visible above the keyboard, and show vertical scroll with optional horizontal terminal output scrolling. Keep text size and Follow new output as native preferences. Existing Omux keys include Return, Ctrl-C, Esc, Up, Down, Tab, Left, Right, and Ctrl-L. Key taps and typed Send are separate actions. Use one in-flight send per session and never replay input after reconnect. On input failure keep the unsent draft. An exited session is read-only.

**Verification before shipping** — Test shared identity, QR scanning and denied permission, connectivity on Wi‑Fi and Tailscale, concurrent connect and cancel, switching accounts or devices, abrupt disconnect, input error, host sleep, exited shells, hardware keyboard behavior, rotation, and accessibility on iOS and Android. Add a build check that the Control entry, routes, and native capabilities are absent from desktop and export app artifacts.
