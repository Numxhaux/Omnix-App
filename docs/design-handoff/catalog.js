const catalog = [
  {
    "group": "Workspace",
    "title": "Home",
    "purpose": "Start work, resume a recent item, or review something that needs attention.",
    "controls": "Search opens workspace search. Starters open a sample thread or related records. Recent work and attention cards lead to their source records.",
    "check": "Keep the composer and both lists on the same content edge. Stack the lists when space runs out."
  },
  {
    "group": "Workspace",
    "title": "New chat",
    "purpose": "Start a private AI conversation in the active workspace.",
    "controls": "Attachment opens the file picker. Context selects allowed sources. Auto opens the model picker. Send keeps the draft until submission succeeds.",
    "check": "Disable Send for empty input. Preserve the draft after an attachment or send failure."
  },
  {
    "group": "Workspace",
    "title": "Release readiness",
    "purpose": "Review an answer and its supporting evidence.",
    "controls": "Sources and numbered references open the inspector. The overflow menu offers copying and conversation actions. Follow-up uses the existing thread context.",
    "check": "Keep the scroll position and draft when the inspector opens or closes."
  },
  {
    "group": "Workspace",
    "title": "Citation inspector",
    "purpose": "Verify which source supports an answer.",
    "controls": "Evidence shows cited excerpts. All sources shows the full set the response used. Select citations to update the excerpt. Open source goes to the authorized original.",
    "check": "Handle revoked or deleted sources inline. On mobile, present the inspector as a sheet."
  },
  {
    "group": "Workspace",
    "title": "Search",
    "purpose": "Search records and source material in the active workspace.",
    "controls": "Type and time filters update results. Result tabs narrow the resource type. Selecting a result opens the record and preserves the query for Back.",
    "check": "Debounce queries, discard stale responses, and show results for the selected workspace only."
  },
  {
    "group": "Workspace",
    "title": "Quick switcher",
    "purpose": "Jump to a page with the keyboard.",
    "controls": "Type to narrow actions. Arrow keys move the selection. Enter opens it. Escape dismisses and restores focus.",
    "check": "Use the platform shortcut. Keep focus in the palette while open."
  },
  {
    "group": "Records",
    "title": "Decisions",
    "purpose": "Scan decisions and their status, owner, and recency.",
    "controls": "Filter and sort affect the same decision list. Status tabs narrow the list. New decision opens a scoped form. Rows open details.",
    "check": "Keep sort stable across pagination and restore list context on Back."
  },
  {
    "group": "Records",
    "title": "API retry policy",
    "purpose": "Read the decision, rationale, and linked implementation work.",
    "controls": "Edit opens the same fields prefilled. Related records open their detail pages. Overflow offers Copy link and authorized archive actions.",
    "check": "Show the saved status and permission state. Preserve failed edit drafts."
  },
  {
    "group": "Records",
    "title": "Tasks",
    "purpose": "Track tasks by assignee, priority, status, and due date.",
    "controls": "Status tabs and filters refine the list. Sort changes order. List and Board share the same filters. Rows open task details.",
    "check": "Preserve the view and query when returning from a task."
  },
  {
    "group": "Records",
    "title": "Task board",
    "purpose": "Scan tasks by status lane.",
    "controls": "List returns to the table. Cards open details. Lane add preselects the status. A status picker provides a keyboard and touch alternative to moving cards.",
    "check": "Keep filters consistent with the list and restore the previous status if a save fails."
  },
  {
    "group": "Records",
    "title": "Review rollback criteria",
    "purpose": "Read an individual task and change its properties.",
    "controls": "Edit changes owner, date, or priority. Status updates the task and its board lane. Related records open separately.",
    "check": "Announce saved status changes and keep inline errors next to their fields."
  },
  {
    "group": "Records",
    "title": "Initiatives",
    "purpose": "Find initiatives and their status.",
    "controls": "Filter and sort apply to initiative properties. New initiative opens a form. Rows open details.",
    "check": "Use the same table rhythm as Decisions."
  },
  {
    "group": "Records",
    "title": "API release",
    "purpose": "Read the initiative and linked tasks or decisions.",
    "controls": "Edit updates the initiative. Select related work to open its record. Overflow copies the initiative link.",
    "check": "Resolve missing or inaccessible relationships explicitly."
  },
  {
    "group": "Records",
    "title": "Discussions",
    "purpose": "Read workspace threads and reply in context.",
    "controls": "All and Unread narrow the thread list. New discussion creates a thread. Reply sends to the selected thread. Attach opens a picker.",
    "check": "On phones, navigate from list to thread and retain the draft on Back."
  },
  {
    "group": "Records",
    "title": "Inbox",
    "purpose": "Review mentions, invitations, and activity.",
    "controls": "All, Unread, and Mentions narrow activity. Rows navigate to the item. Mark all read changes read state while preserving history.",
    "check": "Keep read history under All. Roll back the displayed state on failure."
  },
  {
    "group": "Records",
    "title": "Conversations",
    "purpose": "Find prior AI threads and archived conversations.",
    "controls": "Tabs switch active and archived threads. Filter and sort affect results. Rows resume threads. New chat opens a blank composer.",
    "check": "Restore the last query and scroll position on Back."
  },
  {
    "group": "Records",
    "title": "Sources",
    "purpose": "Manage content that Omnix can cite.",
    "controls": "Use Files and GitHub tabs to change source type. Filter by indexing state. Add source opens upload. Source rows expose details or retry when permitted.",
    "check": "Keep queued, indexing, indexed, and failed states visually distinct."
  },
  {
    "group": "Records",
    "title": "Team",
    "purpose": "Review members, invitations, and roles.",
    "controls": "Tabs switch between members and invitations. Invite opens a role selector and email field. Authorized row actions update roles or invitations.",
    "check": "Respect the selected workspace and protect existing owner access."
  },
  {
    "group": "Records",
    "title": "GitHub issues",
    "purpose": "Read open and closed issues from connected repositories.",
    "controls": "Tabs switch issue state. Filter changes repository or status. Open GitHub opens the original site. Rows expose the issue detail.",
    "check": "Show sync age and connection failures when stale."
  },
  {
    "group": "Records",
    "title": "Analytics",
    "purpose": "Inspect activity over a selected period.",
    "controls": "Date range updates displayed data and the chart. Chart values need a text equivalent. Date labels track the selected interval.",
    "check": "Charts use the selected workspace, expose zero values, and report unavailable data distinctly."
  },
  {
    "group": "Settings and management",
    "title": "Workspaces",
    "purpose": "Review accessible workspaces and enter a different context.",
    "controls": "Select a workspace to switch. Create workspace opens a form. The current workspace is explicitly marked.",
    "check": "Reset scoped search and resources after switching and retain account-level preferences."
  },
  {
    "group": "Settings and management",
    "title": "Switch workspace",
    "purpose": "Switch contexts without losing application navigation.",
    "controls": "Select an accessible workspace or open Manage workspaces. Escape closes the menu and returns focus to its trigger.",
    "check": "Mark the current item and show pending feedback until the switch completes."
  },
  {
    "group": "Settings and management",
    "title": "Platform workspace",
    "purpose": "Confirm the active context after a workspace switch.",
    "controls": "Composer and search use Platform. The switcher can return to Engineering.",
    "check": "Workspace selector, breadcrumb, title, and composer context update together."
  },
  {
    "group": "Settings and management",
    "title": "Integrations",
    "purpose": "Review integration status and resolve sync failures.",
    "controls": "GitHub issues opens linked records. Connect initiates authorization. Retry sync requests a refresh and shows progress.",
    "check": "Keep permission and authorization errors distinguishable from sync errors."
  },
  {
    "group": "Settings and management",
    "title": "Settings",
    "purpose": "Review your Omnix identity in a profile card with focused editing.",
    "controls": "Edit name inline. Edit photo opens the image picker. Copy the reserved username. The account email is masked. Use the web for recovery, credentials, and other settings.",
    "check": "Opening Settings lands on Personal info. Display the avatar and current name first. Keep identity values readable while editing a single field."
  },
  {
    "group": "Settings and management",
    "title": "Workspace settings",
    "purpose": "Show the current workspace and its organization.",
    "controls": "Open workspace settings takes the user to the corresponding web settings.",
    "check": "Display the same authorized workspace on native and web. Native workspace settings are read-only."
  },
  {
    "group": "Settings and management",
    "title": "Appearance settings",
    "purpose": "Set how the native app feels on this device.",
    "controls": "Toggle Compact chat history and Reduce motion. Apply each change immediately.",
    "check": "Persist these preferences on this device and honor the system reduced-motion preference."
  },
  {
    "group": "Settings and management",
    "title": "Themes",
    "purpose": "Choose the color treatment for the native app.",
    "controls": "Choose System, Light, or Dark using visual theme previews.",
    "check": "Select one theme at a time. System follows OS appearance and explicit choices override it."
  },
  {
    "group": "Settings and management",
    "title": "Terms",
    "purpose": "Find the current product terms and policies.",
    "controls": "Read on the web opens the Omnix Terms page.",
    "check": "Use the existing policy route and preserve the app’s return path."
  },
  {
    "group": "Desktop access",
    "title": "Desktop sign in",
    "purpose": "Choose Google or email authentication.",
    "controls": "Google opens the browser handoff. Email opens the sign-in form. Help opens connection or account recovery guidance.",
    "check": "Use the existing authentication routes. Keep app identity visible."
  },
  {
    "group": "Desktop access",
    "title": "Sign in with email",
    "purpose": "Authenticate with the account email and password.",
    "controls": "Sign in validates fields and enters the workspace on success. Back returns to the method picker.",
    "check": "Keyboard submit matches the button. Never retain the password after navigation."
  },
  {
    "group": "Desktop access",
    "title": "Browser sign in",
    "purpose": "Explain the handoff while desktop waits.",
    "controls": "Open browser again retries the browser step. Cancel exits the attempt.",
    "check": "Only actual auth callback success opens the workspace. Handle callback timeout."
  },
  {
    "group": "Desktop access",
    "title": "Sign-in error",
    "purpose": "Recover after the browser handoff fails.",
    "controls": "Try again restarts browser handoff. Email offers the other sign-in method.",
    "check": "Keep error copy clear and omit tokens and internal IDs."
  },
  {
    "group": "Desktop access",
    "title": "Offline",
    "purpose": "Recover when the workspace cannot load.",
    "controls": "Reload starts a new fetch. Connection help opens recovery guidance.",
    "check": "Distinguish network failure from expired identity."
  },
  {
    "group": "Desktop access",
    "title": "Session expired",
    "purpose": "Request fresh authentication after a session expires.",
    "controls": "Back to sign in opens method selection, then app returns to an authorized destination.",
    "check": "Clear private views immediately and gate deferred navigation on authentication."
  },
  {
    "group": "Desktop access",
    "title": "Onboarding",
    "purpose": "Get a first workspace after authenticating.",
    "controls": "Create workspace validates its name. Join opens invitation entry or acceptance.",
    "check": "Keep the form focused and preserve valid fields on error."
  },
  {
    "group": "Desktop access",
    "title": "Accept invitation",
    "purpose": "Verify the target workspace and role before joining.",
    "controls": "Accept joins the displayed workspace. Back returns to sign-in. Invalid or expired invites show recovery.",
    "check": "Revalidate the invite server-side and do not reveal restricted workspace data first."
  },
  {
    "group": "Create and recover",
    "title": "Generating response",
    "purpose": "Show that a response is being assembled.",
    "controls": "Stop interrupts the response. Existing citations remain available when present.",
    "check": "Keep incoming output and the composer stable without stealing scroll."
  },
  {
    "group": "Create and recover",
    "title": "Chat interrupted",
    "purpose": "Recover a message after an incomplete answer.",
    "controls": "Retry submits the saved request once. Source evidence already returned can still be reviewed.",
    "check": "Keep the user message and any partial response. Restore idle state if retry fails."
  },
  {
    "group": "Create and recover",
    "title": "No search results",
    "purpose": "Help users recover from an empty query.",
    "controls": "Clear filters preserves the typed query. Editing the query searches again.",
    "check": "Explain the difference between an empty query, zero results, and a loading state."
  },
  {
    "group": "Create and recover",
    "title": "Sources empty",
    "purpose": "Get started with workspace evidence.",
    "controls": "Add source opens the authorized upload flow.",
    "check": "Use permission-aware copy if users cannot add sources."
  },
  {
    "group": "Create and recover",
    "title": "Inbox empty",
    "purpose": "Confirm that the selected activity view is clear.",
    "controls": "Switch to All activity to see read history.",
    "check": "Use this view for a genuinely empty result, including Unread after marking items read."
  },
  {
    "group": "Create and recover",
    "title": "Workspace access denied",
    "purpose": "Recover when workspace access was removed or never granted.",
    "controls": "Switch workspace opens accessible options. Back can return to the last permitted surface.",
    "check": "Render no protected records in this state."
  },
  {
    "group": "Create and recover",
    "title": "Workspace loading",
    "purpose": "Show progress while changing into a workspace.",
    "controls": "When ready, open the selected workspace. Failure opens recovery.",
    "check": "Hold the shell steady and expose loading status to assistive technology."
  },
  {
    "group": "Create and recover",
    "title": "New decision",
    "purpose": "Record a decision and its reason.",
    "controls": "Create decision validates title, outcome, and rationale. Cancel or Close returns to the source list.",
    "check": "Check unsaved changes before leaving and return focus to the trigger."
  },
  {
    "group": "Create and recover",
    "title": "New task",
    "purpose": "Create a task with an assignee and due date.",
    "controls": "Create task validates the title. Assignee, due date, and status use pickers. Cancel returns to the prior view.",
    "check": "Preselect lane status when opened from a board column."
  },
  {
    "group": "Create and recover",
    "title": "New initiative",
    "purpose": "Create an initiative owned by a team member.",
    "controls": "Create initiative validates the name and saves entered fields. Cancel returns to the list.",
    "check": "Preserve edits if creation fails."
  },
  {
    "group": "Create and recover",
    "title": "New discussion",
    "purpose": "Start a discussion thread.",
    "controls": "Post discussion validates subject and message. Cancel returns to discussions.",
    "check": "Successful submit opens the new thread and restores focus to its heading."
  },
  {
    "group": "Create and recover",
    "title": "Add source",
    "purpose": "Upload new source material.",
    "controls": "File picker or drop zone selects a file. Upload submits. Remove clears the selected file.",
    "check": "Expose progress and validate type and size against the existing backend contract."
  },
  {
    "group": "Create and recover",
    "title": "Invite member",
    "purpose": "Invite someone to Engineering.",
    "controls": "Choose role and enter email. Send invitation validates fields and shows pending feedback.",
    "check": "Show duplicate, permission, invalid email, and expired invitation states."
  },
  {
    "group": "Create and recover",
    "title": "Create workspace",
    "purpose": "Set up a workspace.",
    "controls": "Create workspace validates the name. Cancel returns to workspace management.",
    "check": "On success, switch to the new authorized workspace."
  },
  {
    "group": "Create and recover",
    "title": "Source upload failed",
    "purpose": "Recover from a failed file submission.",
    "controls": "Retry upload retries a transient error. Replace file reopens the picker. Cancel returns to Sources.",
    "check": "Keep the filename for recovery. Do not issue duplicate indexing jobs."
  }
];
