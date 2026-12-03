const catalog = [
  {
    "group": "Native mobile",
    "title": "Mobile Home",
    "purpose": "Start or resume workspace work on a phone.",
    "controls": "Tab bar opens Home, Search, Inbox, and More. Chat starters open a thread. Workspace selector opens a sheet.",
    "check": "Use safe areas and keep top-level tab selections stable per stack."
  },
  {
    "group": "Native mobile",
    "title": "Mobile New chat",
    "purpose": "Ask a workspace question with a phone keyboard.",
    "controls": "Attach and context use sheets. Send starts the example thread. Back retains drafts.",
    "check": "Keep the composer above the keyboard and use accessible touch targets."
  },
  {
    "group": "Native mobile",
    "title": "Mobile Conversation",
    "purpose": "Read AI answers and inspect supporting claims.",
    "controls": "Citation opens a source sheet. Follow-up stays in the thread. Back returns to the prior mobile destination.",
    "check": "Scroll the transcript independently from the sticky input."
  },
  {
    "group": "Native mobile",
    "title": "Mobile Search",
    "purpose": "Find scoped work across Omnix on a phone.",
    "controls": "Search filters rows on input. Filter opens a sheet with type and time controls.",
    "check": "Dismiss the keyboard when opening a result and restore the query on Back."
  },
  {
    "group": "Native mobile",
    "title": "Mobile Inbox",
    "purpose": "Review workspace activity on a phone.",
    "controls": "Segments select All, Unread, or Mentions. Open rows to review work. Mark read preserves history.",
    "check": "Ensure unread has an accessible label and a visible indicator."
  },
  {
    "group": "Native mobile",
    "title": "Mobile More",
    "purpose": "Reach workspace records, settings, and Omnix Control.",
    "controls": "Rows push their destinations. Omnix Control is a native-only entry.",
    "check": "Use the native tab stack so Back returns to More."
  },
  {
    "group": "Native mobile",
    "title": "Mobile Records",
    "purpose": "Browse workspace tables as compact lists.",
    "controls": "Filter and sort open bottom sheets. Rows push detail screens. Create opens a form sheet.",
    "check": "Keep title, status, owner, and date in reading order without horizontal tables."
  },
  {
    "group": "Native mobile",
    "title": "Mobile Settings",
    "purpose": "Review personal info and app preferences on a phone.",
    "controls": "Only Personal info, Workspace, Appearance, Themes, and Terms appear as settings sections. Edit your name or photo, copy your username, and manage workspace or other settings on the web.",
    "check": "Present the avatar and summary first. Keep native workspace read-only and use native accessibility for theme choices and switches."
  },
  {
    "group": "Native mobile",
    "title": "Mobile Sign in",
    "purpose": "Sign into Omnix for mobile workspace access.",
    "controls": "Google opens native browser auth. Email opens a form. Recovery tells the user when to retry.",
    "check": "Respect platform browser sessions and safe areas."
  },
  {
    "group": "Control",
    "title": "Omnix Control",
    "purpose": "Access Omux devices and sessions inside the native Omnix app.",
    "controls": "Select a discoverable Mac or add a device. Pull to refresh and Refresh update discovery. Open settings for terminal preferences.",
    "check": "Reuse the Omnix identity where supported. Show offline, access disabled, or unlinked account states distinctly."
  },
  {
    "group": "Control",
    "title": "Add Device",
    "purpose": "Link a Mac through a QR code or pairing link.",
    "controls": "Scan opens the platform camera sheet. Paste validates the pairing link. Connect initiates a single attempt. Cancel returns to devices.",
    "check": "Treat a pairing link as a credential. Never print it in diagnostics, recents, or analytics."
  },
  {
    "group": "Control",
    "title": "Scan Pairing Code",
    "purpose": "Scan the pairing QR shown on the Mac.",
    "controls": "Cancel closes the scanner. Permission denied offers manual entry or system settings. Valid scan starts connection.",
    "check": "Read only the intended pairing format. Clear the scanner after success or dismissal."
  },
  {
    "group": "Control",
    "title": "Connecting",
    "purpose": "Show the selected Mac and progress.",
    "controls": "Cancel stops the current attempt. Success opens the device session list.",
    "check": "A dismissed attempt must not navigate after a late callback."
  },
  {
    "group": "Control",
    "title": "Device unavailable",
    "purpose": "Explain why this device cannot be reached.",
    "controls": "Retry reconnects. Back chooses a different device. Help explains Mac wake, Mobile Access, and networking.",
    "check": "Keep status separate from sign-in and pairing failures."
  },
  {
    "group": "Control",
    "title": "Terminals",
    "purpose": "Find running or exited sessions on the connected Mac.",
    "controls": "Search matches names and paths. Rows open sessions. Devices returns to discovery. Options opens terminal preferences.",
    "check": "Exited sessions are identified before opening and cannot accept input."
  },
  {
    "group": "Control",
    "title": "Terminal detail",
    "purpose": "Read terminal output and send input to the selected session.",
    "controls": "Key strip sends the exact selected key. Send submits input once. Overflow exposes Copy output, Jump to latest, text size, and Follow new output.",
    "check": "Bind output and input to the same device and session. Never queue or replay terminal input on reconnect. Leave an unsent draft visible after failure."
  },
  {
    "group": "Control",
    "title": "Terminal ended",
    "purpose": "Show the outcome when the selected shell exits.",
    "controls": "Copy remains available if a snapshot exists. Back returns to the session list. Input stays disabled.",
    "check": "Mark cached output as historical. Do not imply a terminal can be restarted from this screen."
  },
  {
    "group": "Control",
    "title": "Control preferences",
    "purpose": "Configure native terminal viewing and access.",
    "controls": "Change text size or Follow new output. Forget device confirms then clears the saved pairing. Network help explains local network and Tailscale.",
    "check": "Storage belongs to the native app. Preserve the shared Omnix sign-in when forgetting a single device."
  }
];
