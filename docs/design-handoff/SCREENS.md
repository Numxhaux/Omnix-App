# Omnix screen handoff

Use these notes alongside the [desktop review](index.html) and [native mobile review](mobile.html). The screen selector opens a review directly.

Entries describe design intent. People, records, terminal output, and connection outcomes are sample data.

## Workspace

### Home

Start work, resume a recent item, or review something that needs attention.

**Controls** — Search opens workspace search. Starters open a sample thread or related records. Recent work and attention cards lead to their source records.

**Acceptance** — Keep the composer and both lists on the same content edge. Stack the lists when space runs out.

### New chat

Start a private AI conversation in the active workspace.

**Controls** — Attachment opens the file picker. Context selects allowed sources. Auto opens the model picker. Send keeps the draft until submission succeeds.

**Acceptance** — Disable Send for empty input. Preserve the draft after an attachment or send failure.

### Release readiness

Review an answer and its supporting evidence.

**Controls** — Sources and numbered references open the inspector. The overflow menu offers copying and conversation actions. Follow-up uses the existing thread context.

**Acceptance** — Keep the scroll position and draft when the inspector opens or closes.

### Citation inspector

Verify which source supports an answer.

**Controls** — Evidence shows cited excerpts. All sources shows the full set the response used. Select citations to update the excerpt. Open source goes to the authorized original.

**Acceptance** — Handle revoked or deleted sources inline. On mobile, present the inspector as a sheet.

### Search

Search records and source material in the active workspace.

**Controls** — Type and time filters update results. Result tabs narrow the resource type. Selecting a result opens the record and preserves the query for Back.

**Acceptance** — Debounce queries, discard stale responses, and show results for the selected workspace only.

### Quick switcher

Jump to a page with the keyboard.

**Controls** — Type to narrow actions. Arrow keys move the selection. Enter opens it. Escape dismisses and restores focus.

**Acceptance** — Use the platform shortcut. Keep focus in the palette while open.

## Records

### Decisions

Scan decisions and their status, owner, and recency.

**Controls** — Filter and sort affect the same decision list. Status tabs narrow the list. New decision opens a scoped form. Rows open details.

**Acceptance** — Keep sort stable across pagination and restore list context on Back.

### API retry policy

Read the decision, rationale, and linked implementation work.

**Controls** — Edit opens the same fields prefilled. Related records open their detail pages. Overflow offers Copy link and authorized archive actions.

**Acceptance** — Show the saved status and permission state. Preserve failed edit drafts.

### Tasks

Track tasks by assignee, priority, status, and due date.

**Controls** — Status tabs and filters refine the list. Sort changes order. List and Board share the same filters. Rows open task details.

**Acceptance** — Preserve the view and query when returning from a task.

### Task board

Scan tasks by status lane.

**Controls** — List returns to the table. Cards open details. Lane add preselects the status. A status picker provides a keyboard and touch alternative to moving cards.

**Acceptance** — Keep filters consistent with the list and restore the previous status if a save fails.

### Review rollback criteria

Read an individual task and change its properties.

**Controls** — Edit changes owner, date, or priority. Status updates the task and its board lane. Related records open separately.

**Acceptance** — Announce saved status changes and keep inline errors next to their fields.

### Initiatives

Find initiatives and their status.

**Controls** — Filter and sort apply to initiative properties. New initiative opens a form. Rows open details.

**Acceptance** — Use the same table rhythm as Decisions.

### API release

Read the initiative and linked tasks or decisions.

**Controls** — Edit updates the initiative. Select related work to open its record. Overflow copies the initiative link.

**Acceptance** — Resolve missing or inaccessible relationships explicitly.

### Discussions

Read workspace threads and reply in context.

**Controls** — All and Unread narrow the thread list. New discussion creates a thread. Reply sends to the selected thread. Attach opens a picker.

**Acceptance** — On phones, navigate from list to thread and retain the draft on Back.

### Inbox

Review mentions, invitations, and activity.

**Controls** — All, Unread, and Mentions narrow activity. Rows navigate to the item. Mark all read changes read state while preserving history.

**Acceptance** — Keep read history under All. Roll back the displayed state on failure.

### Conversations

Find prior AI threads and archived conversations.

**Controls** — Tabs switch active and archived threads. Filter and sort affect results. Rows resume threads. New chat opens a blank composer.

**Acceptance** — Restore the last query and scroll position on Back.

### Sources

Manage content that Omnix can cite.

**Controls** — Use Files and GitHub tabs to change source type. Filter by indexing state. Add source opens upload. Source rows expose details or retry when permitted.

**Acceptance** — Keep queued, indexing, indexed, and failed states visually distinct.

### Team

Review members, invitations, and roles.

**Controls** — Tabs switch between members and invitations. Invite opens a role selector and email field. Authorized row actions update roles or invitations.

**Acceptance** — Respect the selected workspace and protect existing owner access.

### GitHub issues

Read open and closed issues from connected repositories.

**Controls** — Tabs switch issue state. Filter changes repository or status. Open GitHub opens the original site. Rows expose the issue detail.

**Acceptance** — Show sync age and connection failures when stale.

### Analytics

Inspect activity over a selected period.

**Controls** — Date range updates displayed data and the chart. Chart values need a text equivalent. Date labels track the selected interval.

**Acceptance** — Charts use the selected workspace, expose zero values, and report unavailable data distinctly.

## Settings and management

### Workspaces

Review accessible workspaces and enter a different context.

**Controls** — Select a workspace to switch. Create workspace opens a form. The current workspace is explicitly marked.

**Acceptance** — Reset scoped search and resources after switching and retain account-level preferences.

### Switch workspace

Switch contexts without losing application navigation.

**Controls** — Select an accessible workspace or open Manage workspaces. Escape closes the menu and returns focus to its trigger.

**Acceptance** — Mark the current item and show pending feedback until the switch completes.

### Platform workspace

Confirm the active context after a workspace switch.

**Controls** — Composer and search use Platform. The switcher can return to Engineering.

**Acceptance** — Workspace selector, breadcrumb, title, and composer context update together.

### Integrations

Review integration status and resolve sync failures.

**Controls** — GitHub issues opens linked records. Connect initiates authorization. Retry sync requests a refresh and shows progress.

**Acceptance** — Keep permission and authorization errors distinguishable from sync errors.

### Settings

Review your Omnix identity in a profile card with focused editing.

**Controls** — Edit name inline. Edit photo opens the image picker. Copy the reserved username. The account email is masked. Use the web for recovery, credentials, and other settings.

**Acceptance** — Opening Settings lands on Personal info. Display the avatar and current name first. Keep identity values readable while editing a single field.

### Workspace settings

Show the current workspace and its organization.

**Controls** — Open workspace settings takes the user to the corresponding web settings.

**Acceptance** — Display the same authorized workspace on native and web. Native workspace settings are read-only.

### Appearance settings

Set how the native app feels on this device.

**Controls** — Toggle Compact chat history and Reduce motion. Apply each change immediately.

**Acceptance** — Persist these preferences on this device and honor the system reduced-motion preference.

### Themes

Choose the color treatment for the native app.

**Controls** — Choose System, Light, or Dark using visual theme previews.

**Acceptance** — Select one theme at a time. System follows OS appearance and explicit choices override it.

### Terms

Find the current product terms and policies.

**Controls** — Read on the web opens the Omnix Terms page.

**Acceptance** — Use the existing policy route and preserve the app’s return path.

## Desktop access

### Desktop sign in

Choose Google or email authentication.

**Controls** — Google opens the browser handoff. Email opens the sign-in form. Help opens connection or account recovery guidance.

**Acceptance** — Use the existing authentication routes. Keep app identity visible.

### Sign in with email

Authenticate with the account email and password.

**Controls** — Sign in validates fields and enters the workspace on success. Back returns to the method picker.

**Acceptance** — Keyboard submit matches the button. Never retain the password after navigation.

### Browser sign in

Explain the handoff while desktop waits.

**Controls** — Open browser again retries the browser step. Cancel exits the attempt.

**Acceptance** — Only actual auth callback success opens the workspace. Handle callback timeout.

### Sign-in error

Recover after the browser handoff fails.

**Controls** — Try again restarts browser handoff. Email offers the other sign-in method.

**Acceptance** — Keep error copy clear and omit tokens and internal IDs.

### Offline

Recover when the workspace cannot load.

**Controls** — Reload starts a new fetch. Connection help opens recovery guidance.

**Acceptance** — Distinguish network failure from expired identity.

### Session expired

Request fresh authentication after a session expires.

**Controls** — Back to sign in opens method selection, then app returns to an authorized destination.

**Acceptance** — Clear private views immediately and gate deferred navigation on authentication.

### Onboarding

Get a first workspace after authenticating.

**Controls** — Create workspace validates its name. Join opens invitation entry or acceptance.

**Acceptance** — Keep the form focused and preserve valid fields on error.

### Accept invitation

Verify the target workspace and role before joining.

**Controls** — Accept joins the displayed workspace. Back returns to sign-in. Invalid or expired invites show recovery.

**Acceptance** — Revalidate the invite server-side and do not reveal restricted workspace data first.

## Create and recover

### Generating response

Show that a response is being assembled.

**Controls** — Stop interrupts the response. Existing citations remain available when present.

**Acceptance** — Keep incoming output and the composer stable without stealing scroll.

### Chat interrupted

Recover a message after an incomplete answer.

**Controls** — Retry submits the saved request once. Source evidence already returned can still be reviewed.

**Acceptance** — Keep the user message and any partial response. Restore idle state if retry fails.

### No search results

Help users recover from an empty query.

**Controls** — Clear filters preserves the typed query. Editing the query searches again.

**Acceptance** — Explain the difference between an empty query, zero results, and a loading state.

### Sources empty

Get started with workspace evidence.

**Controls** — Add source opens the authorized upload flow.

**Acceptance** — Use permission-aware copy if users cannot add sources.

### Inbox empty

Confirm that the selected activity view is clear.

**Controls** — Switch to All activity to see read history.

**Acceptance** — Use this view for a genuinely empty result, including Unread after marking items read.

### Workspace access denied

Recover when workspace access was removed or never granted.

**Controls** — Switch workspace opens accessible options. Back can return to the last permitted surface.

**Acceptance** — Render no protected records in this state.

### Workspace loading

Show progress while changing into a workspace.

**Controls** — When ready, open the selected workspace. Failure opens recovery.

**Acceptance** — Hold the shell steady and expose loading status to assistive technology.

### New decision

Record a decision and its reason.

**Controls** — Create decision validates title, outcome, and rationale. Cancel or Close returns to the source list.

**Acceptance** — Check unsaved changes before leaving and return focus to the trigger.

### New task

Create a task with an assignee and due date.

**Controls** — Create task validates the title. Assignee, due date, and status use pickers. Cancel returns to the prior view.

**Acceptance** — Preselect lane status when opened from a board column.

### New initiative

Create an initiative owned by a team member.

**Controls** — Create initiative validates the name and saves entered fields. Cancel returns to the list.

**Acceptance** — Preserve edits if creation fails.

### New discussion

Start a discussion thread.

**Controls** — Post discussion validates subject and message. Cancel returns to discussions.

**Acceptance** — Successful submit opens the new thread and restores focus to its heading.

### Add source

Upload new source material.

**Controls** — File picker or drop zone selects a file. Upload submits. Remove clears the selected file.

**Acceptance** — Expose progress and validate type and size against the existing backend contract.

### Invite member

Invite someone to Engineering.

**Controls** — Choose role and enter email. Send invitation validates fields and shows pending feedback.

**Acceptance** — Show duplicate, permission, invalid email, and expired invitation states.

### Create workspace

Set up a workspace.

**Controls** — Create workspace validates the name. Cancel returns to workspace management.

**Acceptance** — On success, switch to the new authorized workspace.

### Source upload failed

Recover from a failed file submission.

**Controls** — Retry upload retries a transient error. Replace file reopens the picker. Cancel returns to Sources.

**Acceptance** — Keep the filename for recovery. Do not issue duplicate indexing jobs.

## Native mobile

### Mobile Home

Start or resume workspace work on a phone.

**Controls** — Tab bar opens Home, Search, Inbox, and More. Chat starters open a thread. Workspace selector opens a sheet.

**Acceptance** — Use safe areas and keep top-level tab selections stable per stack.

### Mobile New chat

Ask a workspace question with a phone keyboard.

**Controls** — Attach and context use sheets. Send starts the example thread. Back retains drafts.

**Acceptance** — Keep the composer above the keyboard and use accessible touch targets.

### Mobile Conversation

Read AI answers and inspect supporting claims.

**Controls** — Citation opens a source sheet. Follow-up stays in the thread. Back returns to the prior mobile destination.

**Acceptance** — Scroll the transcript independently from the sticky input.

### Mobile Search

Find scoped work across Omnix on a phone.

**Controls** — Search filters rows on input. Filter opens a sheet with type and time controls.

**Acceptance** — Dismiss the keyboard when opening a result and restore the query on Back.

### Mobile Inbox

Review workspace activity on a phone.

**Controls** — Segments select All, Unread, or Mentions. Open rows to review work. Mark read preserves history.

**Acceptance** — Ensure unread has an accessible label and a visible indicator.

### Mobile More

Reach workspace records, settings, and Omnix Control.

**Controls** — Rows push their destinations. Omnix Control is a native-only entry.

**Acceptance** — Use the native tab stack so Back returns to More.

### Mobile Records

Browse workspace tables as compact lists.

**Controls** — Filter and sort open bottom sheets. Rows push detail screens. Create opens a form sheet.

**Acceptance** — Keep title, status, owner, and date in reading order without horizontal tables.

### Mobile Settings

Review personal info and app preferences on a phone.

**Controls** — Only Personal info, Workspace, Appearance, Themes, and Terms appear as settings sections. Edit your name or photo, copy your username, and manage workspace or other settings on the web.

**Acceptance** — Present the avatar and summary first. Keep native workspace read-only and use native accessibility for theme choices and switches.

### Mobile Sign in

Sign into Omnix for mobile workspace access.

**Controls** — Google opens native browser auth. Email opens a form. Recovery tells the user when to retry.

**Acceptance** — Respect platform browser sessions and safe areas.

## Control

### Omnix Control

Access Omux devices and sessions inside the native Omnix app.

**Controls** — Select a discoverable Mac or add a device. Pull to refresh and Refresh update discovery. Open settings for terminal preferences.

**Acceptance** — Reuse the Omnix identity where supported. Show offline, access disabled, or unlinked account states distinctly.

### Add Device

Link a Mac through a QR code or pairing link.

**Controls** — Scan opens the platform camera sheet. Paste validates the pairing link. Connect initiates a single attempt. Cancel returns to devices.

**Acceptance** — Treat a pairing link as a credential. Never print it in diagnostics, recents, or analytics.

### Scan Pairing Code

Scan the pairing QR shown on the Mac.

**Controls** — Cancel closes the scanner. Permission denied offers manual entry or system settings. Valid scan starts connection.

**Acceptance** — Read only the intended pairing format. Clear the scanner after success or dismissal.

### Connecting

Show the selected Mac and progress.

**Controls** — Cancel stops the current attempt. Success opens the device session list.

**Acceptance** — A dismissed attempt must not navigate after a late callback.

### Device unavailable

Explain why this device cannot be reached.

**Controls** — Retry reconnects. Back chooses a different device. Help explains Mac wake, Mobile Access, and networking.

**Acceptance** — Keep status separate from sign-in and pairing failures.

### Terminals

Find running or exited sessions on the connected Mac.

**Controls** — Search matches names and paths. Rows open sessions. Devices returns to discovery. Options opens terminal preferences.

**Acceptance** — Exited sessions are identified before opening and cannot accept input.

### Terminal detail

Read terminal output and send input to the selected session.

**Controls** — Key strip sends the exact selected key. Send submits input once. Overflow exposes Copy output, Jump to latest, text size, and Follow new output.

**Acceptance** — Bind output and input to the same device and session. Never queue or replay terminal input on reconnect. Leave an unsent draft visible after failure.

### Terminal ended

Show the outcome when the selected shell exits.

**Controls** — Copy remains available if a snapshot exists. Back returns to the session list. Input stays disabled.

**Acceptance** — Mark cached output as historical. Do not imply a terminal can be restarted from this screen.

### Control preferences

Configure native terminal viewing and access.

**Controls** — Change text size or Follow new output. Forget device confirms then clears the saved pairing. Network help explains local network and Tailscale.

**Acceptance** — Storage belongs to the native app. Preserve the shared Omnix sign-in when forgetting a single device.
