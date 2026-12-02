export const sections = {
  decisions: ['Decisions', 'book', 'Rationale, outcomes, and linked work.'],
  tasks: ['Tasks', 'checkSquare', 'What needs doing and who owns it.'],
  initiatives: ['Initiatives', 'flag', 'Projects and their milestones.'],
  sources: ['Sources', 'folder', 'Documents and connected knowledge.'],
  team: ['Team', 'users', 'People with workspace access.'],
  github: ['GitHub issues', 'github', 'Work tracked in linked repositories.'],
};

export const settings = {
  account: ['Account', 'user', 'Profile and signed-in identity'],
  appearance: ['Appearance', 'sun', 'Theme, text size, and motion'],
  notifications: ['Notifications', 'bell', 'Mentions and workspace updates'],
  security: ['Security', 'shield', 'Authentication and active sessions'],
  devices: ['CLI Devices', 'terminal', 'Devices linked to Omnix CLI'],
};

export const releasePrompt = 'Review release readiness for v0.9.4. Summarize what is ready, what is blocked, and who owns the next steps.';

const record = (id, title, status, owner, summary, detail, links = []) => (
  { id, title, status, owner, summary, detail, links }
);
const link = (label, section, id) => ({ label, section, id });
const thread = (id, title, when, prompt, response, citation = false) => (
  { id, title, when, turns: [{ id: id + '-seed', prompt, response, status: 'complete', files: [], citation }] }
);

export const fixtures = {
  atlas: {
    name: 'Atlas Studio', initials: 'AS', role: 'Product workspace',
    threads: [
      thread('release', 'Release readiness', 'Today', releasePrompt,
        'The v0.9.4 release can continue through staging. Production stays on hold until local approval is verified.\n\nReady for staging\nThe desktop and mobile staging builds passed the signed-in navigation smoke checks. Source indexing and inbox routing are also ready for review.\n\nOpen risk\nThe release CLI needs a local approval before it can update production. The release owner must validate the prompt and confirm that a declined request leaves the deployment untouched.\n\nNext steps\nMaya Chen will review the setup instructions with the release owner. Jordan Lee will record the approval outcome in the rollout checklist and update the issue once staging is signed off.', true),
      thread('onboarding', 'Onboarding handoff', 'Yesterday', 'What still needs review in onboarding?',
        'The workspace invitation copy is ready. Check the expired-invite path and confirm the handoff with Priya before the Friday walkthrough.'),
      thread('sync', 'GitHub sync follow-up', 'Mon', 'What happened with the GitHub issue sync?',
        'The staging repository is connected. The remaining task is to confirm that closed issues retain their linked decisions.'),
    ],
    records: {
      decisions: [
        record('DEC-014', 'Require local approval', 'Accepted', 'Maya Chen', 'Require a local confirmation before the Omnix CLI performs a production write.',
          'A production write must be approved on the device that initiated it. The confirmation shows the workspace and requested operation. If the owner declines or the request expires, the CLI leaves production unchanged.',
          [link('Review setup instructions', 'tasks', 'TASK-087')]),
        record('DEC-018', 'Retain source attribution in exports', 'Proposed', 'Priya Rao', 'Keep links to original sources in exported workspace summaries.', 'A summary can refer to a decision or a source snapshot. The export should include enough metadata to locate the originating record.'),
        record('DEC-006', 'Manual index refresh', 'Archived', 'Jordan Lee', 'Previous workflow for refreshing connected documents.', 'The scheduled source sync replaced this manual procedure.'),
      ],
      tasks: [
        record('TASK-087', 'Review setup instructions', 'In progress', 'Maya Chen', 'Verify the local approval instructions before the release walkthrough.', 'Due December 4. Use the staging workspace, confirm the prompt names the right operation, then decline it and verify that production remains unchanged. Save the result in the rollout checklist.'),
        record('TASK-091', 'Confirm closed-issue sync', 'Open', 'Jordan Lee', 'Verify linked decisions stay visible after closure.', 'Close the staging issue and check the record link from the workspace hub.'),
      ],
      initiatives: [record('INIT-008', 'v0.9.4 release', 'In progress', 'Jordan Lee', 'Stage the desktop and mobile builds for release review.', 'Staging sign-off is complete. Production sign-off is waiting on a CLI approval walkthrough.', [link('Open release approval decision', 'decisions', 'DEC-014')])],
      sources: [
        record('SRC-021', 'v0.9.4 rollout checklist', 'Indexed', 'Jordan Lee', 'Release checklist · Markdown', 'Staging smoke checks: complete. Production approval walkthrough: pending. Rollback owner: Jordan Lee.', [link('Open approval setup task', 'tasks', 'TASK-087')]),
        record('SRC-009', 'CLI approval setup', 'Indexed', 'Maya Chen', 'Engineering handbook · PDF', 'Before the rollout, check the local prompt against the release decision and record the result.', [link('Open approval decision', 'decisions', 'DEC-014')]),
      ],
      team: [
        record('MAYA', 'Maya Chen', 'Admin', 'Engineering', 'maya@atlas.example', 'Owns CLI safeguards and production approval documentation.'),
        record('JORDAN', 'Jordan Lee', 'Member', 'Release engineering', 'jordan@atlas.example', 'Coordinates staging sign-off and the rollout checklist.'),
        record('PRIYA', 'Priya Rao', 'Member', 'Design', 'priya@atlas.example', 'Owns signed-in navigation and onboarding review.'),
      ],
      github: [record('GH-214', 'Verify production approval prompt', 'Open', 'Maya Chen', 'atlas/omnix · #214', 'Confirm the release CLI names the production workspace and records declined approvals.', [link('Open linked task', 'tasks', 'TASK-087')])],
    },
    inbox: [
      { id: 'mention', title: 'Maya Chen mentioned you', summary: 'Can you review the local approval rationale before sign-off?', when: '12 min ago', type: 'Mention', section: 'decisions', record: 'DEC-014' },
      { id: 'task', title: 'Setup instructions are ready for review', summary: 'Jordan Lee updated the release checklist.', when: '1 hour ago', type: 'Update', section: 'tasks', record: 'TASK-087' },
      { id: 'sync', title: 'Rollout checklist indexed', summary: 'The latest checklist is available in Sources.', when: 'Yesterday', type: 'Update', section: 'sources', record: 'SRC-021', read: true },
    ],
  },
  harbor: {
    name: 'Harbor Labs', initials: 'HL', role: 'Research workspace',
    threads: [thread('pilot', 'Pilot review', 'Today', 'What is ready for the partner pilot?', 'The pilot brief and three interviews are ready. Ren will confirm the consent language before recruiting begins.')],
    records: {
      decisions: [record('DEC-032', 'Limit pilot to three partners', 'Accepted', 'Ren Ito', 'Keep the trial small enough for weekly interviews.', 'Invite three partners with different support workflows to make the findings comparable.')],
      tasks: [record('TASK-142', 'Review participant consent', 'Open', 'Ren Ito', 'Check the study consent language before recruiting.', 'Review the final brief with the research team and record comments by Thursday.')],
      initiatives: [record('INIT-013', 'Partner pilot', 'In progress', 'Ren Ito', 'Interview partners in three different support roles.', 'Scheduling opens after consent language is approved.')],
      sources: [record('SRC-044', 'Partner pilot brief', 'Indexed', 'Ren Ito', 'Research brief · Markdown', 'Study goals, participant criteria, and notes from the research kickoff.')],
      team: [record('REN', 'Ren Ito', 'Admin', 'Research', 'ren@harbor.example', 'Owns the pilot and participant research.')],
      github: [],
    },
    inbox: [{ id: 'pilot', title: 'Ren Ito shared the pilot brief', summary: 'Review the study goals before the research kickoff.', when: 'Today', type: 'Update', section: 'sources', record: 'SRC-044' }],
  },
  fieldnote: {
    name: 'Fieldnote', initials: 'FN', role: 'Access removed',
    revoked: true, threads: [], records: {}, inbox: [],
  },
};
