import { icon } from './icons.js';
import { fixtures, sections, settings } from './fixtures.js';

export const escape = value => String(value ?? '').replace(/[&<>"']/g, character => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]
));
const mark = (size = '') => `<img class="mark ${size}" src="assets/omnix.svg" alt="">`;
const pill = text => `<span class="pill">${escape(text)}</span>`;
const titleOf = (section, singular = false) => (
  singular ? { decisions: 'Decision', tasks: 'Task', initiatives: 'Initiative', sources: 'Source', team: 'Team member', github: 'GitHub issue' }[section] : sections[section][0]
);

export function action(label, type, options = {}) {
  const { glyph, className = '', key = type, value = '', disabled = false, iconOnly = false, attrs = '' } = options;
  return `<button type="button" class="${className} ${iconOnly ? 'icon-button' : ''}" data-action="${type}" data-value="${escape(value)}" data-focus="${escape(key)}" ${disabled ? 'disabled' : ''} ${attrs} ${iconOnly ? `aria-label="${escape(label)}" title="${escape(label)}"` : ''}>${glyph ? icon(glyph) : ''}${iconOnly ? '' : `<span>${escape(label)}</span>`}</button>`;
}

function row(title, subtitle, glyph, type, value, tail = '', key = value) {
  return `<button type="button" class="row" data-focus="${escape(key)}" data-action="${type}" data-value="${escape(value)}">
    <span class="row-icon">${icon(glyph)}</span><span class="row-body"><strong>${escape(title)}</strong>${subtitle ? `<small>${escape(subtitle)}</small>` : ''}</span>
    ${tail}<span class="row-end">${icon('right')}</span></button>`;
}

function filters(options, selection, actionName, label) {
  return `<div class="filters" role="group" aria-label="${label}">${options.map(option => action(option, actionName, {
    value: option, key: actionName + option, attrs: `aria-pressed="${selection === option}"`,
  })).join('')}</div>`;
}

function empty(glyph, title, detail) {
  return `<div class="empty"><span class="tile">${icon(glyph)}</span><h2>${title}</h2><p>${detail}</p></div>`;
}

const navigation = [
  ['new', 'New conversation', 'compose'], ['search', 'Search', 'search'], ['conversations', 'Conversations', 'chat'],
  ['workspace', 'Workspace', 'workspace'], ['inbox', 'Inbox', 'inbox'],
];

function workspaceButton(workspace, key) {
  return `<button class="workspace-button" type="button" data-action="switcher" data-focus="${key}" aria-haspopup="dialog">
    <span class="workspace-avatar" aria-hidden="true">${escape(workspace.initials)}</span><span class="workspace-label"><strong>${escape(workspace.name)}</strong><small>${escape(workspace.role)}</small></span>${icon('chevrons')}
  </button>`;
}

function navButton([route, label, glyph], model, mobile = false) {
  const page = model.route.preview ? 'thread' : model.route.page;
  const active = page === route
    || (route === 'conversations' && page === 'thread')
    || (route === 'workspace' && ['section', 'create'].includes(page))
    || (route === 'settings' && page === 'preference');
  const inboxCount = model.workspace.inbox.filter(item => !item.read).length;
  return `<button type="button" class="nav-button ${route === 'new' ? 'nav-new' : ''}" data-action="go" data-value="${route}" data-focus="${mobile ? 'mobile-' : 'nav-'}${route}" ${active ? 'aria-current="page"' : ''} ${route === 'inbox' && inboxCount ? `aria-description="${inboxCount} unread"` : ''}>
    ${icon(glyph)}<span>${label}</span>${route === 'inbox' && inboxCount ? `<small class="unread-count" aria-hidden="true">${inboxCount}</small>` : ''}
  </button>`;
}

function sidebar(model) {
  return `<aside class="sidebar">
    <div class="brand">${mark()}<span>Omnix</span></div>
    ${workspaceButton(model.workspace, 'desktop-switcher')}
    <nav class="nav-list" aria-label="Main">${navigation.map(item => navButton(item, model)).join('')}</nav>
    <section class="sidebar-recents" aria-label="Recent conversations">
      <h2>Recent conversations</h2>
      ${model.workspace.threads.length ? model.workspace.threads.map(thread => 
        action(thread.title, 'thread', { glyph: 'chat', value: thread.id, key: 'recent-' + thread.id, className: 'recent-button', attrs: model.route.id === thread.id && model.route.page === 'thread' ? 'aria-current="page"' : '' })
      ).join('') : '<p>No recent conversations</p>'}
    </section>
    <div class="sidebar-bottom">${navButton(['settings', 'Settings', 'settings'], model)}
      <div class="profile"><span class="profile-avatar">AR</span><span><strong>Alex Rivera</strong><small>Prototype workspace</small></span></div>
    </div>
  </aside>`;
}

function routeLabel(route, workspace) {
  switch (route.page) {
    case 'new': return 'New conversation';
    case 'thread': return workspace.threads.find(thread => thread.id === route.id)?.title ?? 'Conversation';
    case 'section': return titleOf(route.section);
    case 'record': return titleOf(route.section, true);
    case 'preference': return settings[route.id][0];
    case 'create': return 'New decision';
    default: return route.page[0].toUpperCase() + route.page.slice(1);
  }
}

function header(model) {
  const { route, workspace, canBack } = model;
  return `<header class="topbar">
    <div class="top-left">
      ${canBack ? action('Back', 'back', { glyph:'back', iconOnly:true, className:'back-button' }) : ''}
      ${route.page === 'conversations' ? '' : action('Menu', 'menu', { glyph:'menu', iconOnly:true, className:`mobile-menu ${canBack ? 'mobile-menu-hidden' : ''}` })}
      <div class="top-title"><span>${escape(routeLabel(route, workspace))}</span></div>
    </div>
    <div class="top-right">
      <span class="top-workspace">${icon('workspace')}<span>${escape(workspace.name)}</span></span>
      ${action('Prototype scenarios', 'scenarios', { glyph:'info', iconOnly:true, attrs:'aria-haspopup="dialog"' })}
    </div>
  </header>`;
}

function conversationList(model) {
  const { workspace } = model;
  return `<div class="page-wrap">
    <div class="page-heading"><div><h1>Conversations</h1><p>Pick up where you left off in ${escape(workspace.name)}.</p></div>${action('New conversation', 'go', { value:'new', glyph:'compose', className:'primary desktop-only', key:'list-new' })}</div>
    <div class="mobile-only mobile-nav">${workspaceButton(workspace, 'mobile-switcher')}
    <nav aria-label="Workspace navigation">${[navigation[0], navigation[1], navigation[3], navigation[4], ['settings', 'Settings', 'settings']].map(item => navButton(item, model, true)).join('')}</nav></div>
    <h2 class="section-heading">Recent conversations</h2>
    <div class="rows">${workspace.threads.map(thread => row(thread.title, thread.when, 'chat', 'thread', thread.id, '', 'thread-' + thread.id)).join('') || empty('chat', 'No conversations yet', 'Start a conversation to see it here.')}</div>
  </div>`;
}

export function composerState(draft, thread) {
  const streaming = thread?.turns.some(turn => turn.status === 'streaming');
  const valid = (draft.text.trim() || draft.files.length) && draft.files.every(file => file.status === 'ready');
  return { streaming, valid: Boolean(valid) };
}

function composer(model, thread) {
  const { draft } = model;
  const { streaming, valid } = composerState(draft, thread);
  return `<form class="composer" aria-label="Conversation composer" data-form="composer">
    <textarea id="draft" data-focus="draft" aria-label="Message" rows="2" placeholder="Ask Omnix anything…">${escape(draft.text)}</textarea>
    ${draft.files.length ? `<ul class="attachments">${draft.files.map(file => `<li>
      ${icon('file')}<span class="file-name">${escape(file.name)}</span>
      <span class="file-state">${file.status === 'uploading' ? `<progress data-progress="${file.id}" value="${file.progress}" max="100" aria-label="Upload progress"></progress>` : file.status === 'failed' ? 'Upload failed' : '<span class="sr-only">Ready</span>'}</span>
      ${file.status === 'failed' ? action('Retry upload', 'upload-retry', { glyph:'retry', iconOnly:true, key:'retry-' + file.id, value:file.id }) : ''}
      ${action('Remove ' + file.name, 'upload-remove', { glyph:'close', iconOnly:true, key:'remove-' + file.id, value:file.id })}
      </li>`).join('')}</ul>` : ''}
    <div class="composer-tools">
      ${action('Attach files', 'attachments', { glyph:'plus', iconOnly:true, attrs:'aria-haspopup="dialog"' })}
      <span class="composer-scope">${icon('workspace')}${escape(model.workspace.name)}</span>
      <button type="${streaming ? 'button' : 'submit'}" class="send icon-button" ${streaming ? 'data-action="stop"' : ''} data-focus="send" aria-label="${streaming ? 'Stop' : 'Send'}" title="${streaming ? 'Stop' : 'Send'}" ${!streaming && !valid ? 'disabled' : ''}>${icon(streaming ? 'stop' : 'send')}</button>
    </div>
    ${draft.error ? `<div class="composer-error" role="alert">${icon('info')}<span>${escape(draft.error)}</span>${action('Retry send', 'send-retry', { className:'text-button' })}</div>` : ''}
  </form>`;
}

function start(model) {
  return `<div class="start">
    <div class="start-body">
      <div class="start-intro"><span class="hero-mark">${mark()}</span><h1>What are we working on?</h1><p>Ask a question, trace a decision, or pick up where your team left off.</p></div>
      ${composer(model)}
      <div class="starters" aria-label="Conversation starters">
        ${row('Review release readiness', 'Draft a release review prompt', 'checkSquare', 'starter', 'release', icon('external', 'starter-arrow'))}
        ${row('Find a decision', 'Search your workspace records', 'book', 'starter', 'decision', icon('external', 'starter-arrow'))}
      </div>
    </div>
    <div class="start-foot">${icon('lock')}<span>Working in ${escape(model.workspace.name)}</span></div>
  </div>`;
}

function citation(id) {
  return `<div class="citation">
    <div class="citation-top"><span class="row-icon">${icon('book')}</span><div><span class="citation-meta">Decision · DEC-014</span><strong>Require local approval</strong></div></div>
    <p>Production writes from the CLI require approval on the initiating device.</p>
    ${action('Open decision', 'cite', { glyph:'external', className:'secondary', key:'cite-' + id })}
  </div>`;
}

function conversation(model, route) {
  const thread = model.workspace.threads.find(item => item.id === route.id);
  if (!thread) return empty('chat', 'Conversation unavailable', 'Open a recent conversation from this workspace.');
  return `<div class="chat-layout">
    <section class="transcript scroll" aria-label="Conversation transcript" data-scroll="thread:${escape(thread.id)}" tabindex="0">
      <div class="chat-inner">
        <div class="thread-heading"><h1>${escape(thread.title)}</h1><p>${escape(model.workspace.name)} <span>·</span> ${escape(thread.when)}</p></div>
        ${thread.turns.map(turn => `<article class="turn">
          <div class="prompt"><span class="sr-only">You</span><p>${escape(turn.prompt || 'Review the attached files.')}</p>${turn.files.length ? `<ul>${turn.files.map(file => `<li>${icon('file')} ${escape(file.name)}</li>`).join('')}</ul>` : ''}</div>
          <div class="answer"><div class="speaker">${mark()}<strong>Omnix</strong></div>
            <div class="response" data-turn="${escape(turn.id)}">${escape(turn.response || (turn.status === 'streaming' ? 'Preparing response…' : ''))}</div>
            ${turn.citation ? citation(turn.id) : ''}
            ${turn.status === 'streaming' ? '<div class="response-status" role="status"><span class="live-dot"></span>Responding…</div>' : `<div class="response-actions">
              ${turn.status === 'stopped' ? '<span class="response-status">Response stopped</span>' : ''}
              ${action('Copy response', 'copy', { value:turn.id, key:'copy-' + turn.id, glyph:'copy', iconOnly:true, disabled:!turn.response })}
              ${action('Retry response', 'retry', { value:turn.id, key:'retry-turn-' + turn.id, glyph:'retry', iconOnly:true, disabled:thread.turns.some(item => item.status === 'streaming') })}
            </div>`}
          </div>
        </article>`).join('')}
      </div>
    </section>
    <div class="chat-dock">${composer(model, thread)}</div>
  </div>`;
}

function workspaceHub(model) {
  return `<div class="page-wrap">
    <div class="page-heading"><div><h1>${escape(model.workspace.name)}</h1><p>Decisions, work, and the sources behind them.</p></div>${action('Switch workspace', 'switcher', { glyph:'chevrons', className:'secondary', key:'hub-switcher', attrs:'aria-haspopup="dialog"' })}</div>
    <h2 class="section-heading">Workspace</h2>
    <div class="rows">${Object.entries(sections).map(([key, [label, glyph, description]]) => row(label, description, glyph, 'section', key,
      `<span class="row-count">${model.workspace.records[key].length}</span>`)).join('')}</div>
  </div>`;
}

function recordList(model) {
  const { route, workspace } = model;
  const [label, glyph, description] = sections[route.section];
  const records = workspace.records[route.section].filter(record => route.section !== 'decisions' || workspace.decisionFilter === 'All' || record.status === workspace.decisionFilter);
  return `<div class="page-wrap">
    <div class="page-heading"><div><h1>${label}</h1><p>${description}</p></div>${route.section === 'decisions' ? action('New decision', 'go', { value:'create', glyph:'plus', className:'primary', key:'new-decision' }) : ''}</div>
    ${route.section === 'decisions' ? filters(['All', 'Accepted', 'Proposed', 'Archived'], workspace.decisionFilter, 'decision-filter', 'Decision status') : ''}
    <div class="rows">${records.map(record => row(record.title, record.id + ' · ' + record.summary, glyph, 'record', route.section + '/' + record.id, pill(record.status))).join('') ||
      empty(glyph, 'No ' + label.toLowerCase() + ' found', route.section === 'decisions' ? 'Choose a different status or create a decision.' : 'There are no entries in this workspace yet.')}</div>
  </div>`;
}

function recordBody(model, route, preview) {
  const item = model.workspace.records[route.section]?.find(record => record.id === route.id);
  if (!item) return empty('file', 'Record unavailable', 'Return to the previous screen to choose another record.');
  const title = titleOf(route.section, true);
  return `<div class="${preview ? 'record-preview' : 'page-wrap record-full'}">
    <div class="page-heading"><div><div class="record-icon tile">${icon(sections[route.section][1])}</div><h1 ${preview ? 'id="inspector-title" data-focus="inspector-title" tabindex="-1"' : ''}>${escape(item.title)}</h1><p>${title} · ${escape(item.id)}</p></div></div>
    <div class="metadata"><div><span>Status</span>${pill(item.status)}</div><div><span>${route.section === 'team' ? 'Team' : 'Owner'}</span><strong>${escape(item.owner)}</strong></div></div>
    <section class="record-section"><h2>Summary</h2><p>${escape(item.summary)}</p></section>
    ${preview ? action('Open full record', 'full-record', { glyph:'external', className:'primary' }) : `<section class="record-section"><h2>${route.section === 'decisions' ? 'Rationale' : 'Details'}</h2><p>${escape(item.detail)}</p></section>`}
    ${item.links.length ? `<section class="record-section"><h2>Linked work</h2><div class="rows">${item.links.map(link => row(link.label, link.id, sections[link.section][1], 'record', link.section + '/' + link.id)).join('')}</div></section>` : ''}
  </div>`;
}

function searchResults(workspace) {
  const { query, searchFilter } = workspace;
  const terms = query.toLowerCase().trim().split(/\s+/);
  const results = [
    ...workspace.threads.map(item => ({
      title: item.title, text: item.turns.map(turn => turn.prompt + ' ' + turn.response).join(' '), type:'Conversations',
      subtitle:'Conversation · ' + item.when, glyph:'chat', action:'thread', value:item.id,
    })),
    ...Object.entries(workspace.records).flatMap(([section, records]) => records.map(item => ({
      title:item.title, text:[item.id, item.summary, item.detail, item.owner, item.status].join(' '),
      type:section === 'sources' ? 'Sources' : 'Records', subtitle:titleOf(section, true) + ' · ' + item.id,
      glyph:sections[section][1], action:'record', value:section + '/' + item.id,
    }))),
  ].filter(item => (searchFilter === 'All' || item.type === searchFilter) && terms.every(term => (item.title + ' ' + item.text).toLowerCase().includes(term)));
  return `<div class="result-meta" role="status">${results.length} ${results.length === 1 ? 'result' : 'results'}</div><div class="rows">${results.map(item =>
    row(item.title, item.subtitle, item.glyph, item.action, item.value, '', 'search-' + item.value)
  ).join('') || empty('search', 'No matching results', 'Try another term or choose a different filter.')}</div>`;
}

function search(model) {
  const { workspace } = model;
  return `<div class="page-wrap">
    <div class="page-heading"><div><h1>Search</h1><p>Search conversations, records, and sources in ${escape(workspace.name)}.</p></div></div>
    <label class="search-box">${icon('search')}<input type="search" id="query" data-focus="query" aria-label="Search workspace" placeholder="Search ${escape(workspace.name)}" value="${escape(workspace.query)}"></label>
    ${filters(['All', 'Conversations', 'Records', 'Sources'], workspace.searchFilter, 'search-filter', 'Search filters')}
    <div id="result-list">${searchResults(workspace)}</div>
  </div>`;
}

export function renderSearchResults(workspace) {
  const results = document.getElementById('result-list');
  if (results) results.innerHTML = searchResults(workspace);
}

function inbox(model) {
  const { workspace } = model;
  const list = workspace.inbox.filter(item => workspace.inboxFilter === 'All' || (workspace.inboxFilter === 'Unread' ? !item.read : item.type === 'Mention'));
  return `<div class="page-wrap">
    <div class="page-heading"><div><h1>Inbox</h1><p>Mentions and updates in ${escape(workspace.name)}.</p></div></div>
    ${filters(['All', 'Unread', 'Mentions'], workspace.inboxFilter, 'inbox-filter', 'Inbox filters')}
    <div class="rows">${list.map(item => row(item.title, item.summary + ' · ' + item.when, item.type === 'Mention' ? 'chat' : 'bell', 'inbox-item', item.id,
      item.read ? '' : '<span class="unread-dot" aria-label="Unread"></span>')).join('') || empty('inbox', 'You’re all caught up', 'There are no updates in this view.')}</div>
  </div>`;
}

function createDecision(model) {
  const form = model.workspace.decisionDraft ?? {};
  return `<div class="page-wrap">
    <div class="page-heading"><div><h1>New decision</h1><p>Add a decision to ${escape(model.workspace.name)}.</p></div></div>
    <form data-form="decision" class="record-form">
      <label>Title<input name="title" data-focus="decision-title" required maxlength="100" value="${escape(form.title)}" placeholder="e.g. Keep the pilot to three partners"></label>
      <label>Summary<textarea name="summary" required maxlength="1000" rows="4" placeholder="Describe the decision and its rationale.">${escape(form.summary)}</textarea></label>
      <label><span id="decision-status-label">Status</span><select name="status" aria-labelledby="decision-status-label"><option>Proposed</option><option ${form.status === "Accepted" ? "selected" : ""}>Accepted</option></select></label>
      <p class="form-error" role="alert" hidden>Enter a title and a summary.</p>
      <div class="form-actions">${action('Cancel', 'back', { className:'secondary', key:'cancel-decision' })}<button class="primary" type="submit">Create decision</button></div>
    </form>
  </div>`;
}

function unavailable(label, reason) {
  return `<div class="setting-line"><div><strong>${label}</strong><p>${reason}</p></div><button type="button" class="secondary" disabled>${label}</button></div>`;
}

function preferenceToggle(label, description, key, enabled) {
  return `<label class="setting-line"><span><strong>${label}</strong><small>${description}</small></span><input type="checkbox" class="switch" role="switch" data-pref="${key}" data-focus="${key}" ${enabled ? 'checked' : ''}></label>`;
}

function preference(model) {
  const [label, glyph, description] = settings[model.route.id];
  const { prefs } = model;
  const content = {
    account: '<div class="setting-line"><div><strong>Alex Rivera</strong><p>alex@atlas.example</p></div><span class="profile-avatar">AR</span></div>' + unavailable('Edit profile', 'Profile changes require a connected account.'),
    appearance: `<label class="setting-line"><span><strong>Theme</strong><small>Set the color scheme for this device.</small></span><select data-pref="theme" data-focus="theme"><option value="light" ${prefs.theme === 'light' ? 'selected' : ''}>Light</option><option value="dark" ${prefs.theme === 'dark' ? 'selected' : ''}>Dark</option><option value="system" ${prefs.theme === 'system' ? 'selected' : ''}>System</option></select></label>
      ${preferenceToggle('Larger text', 'Increase text size throughout Omnix.', 'large', prefs.large)}
      ${preferenceToggle('Reduce Motion', 'Remove screen and inspector animations.', 'reduce', prefs.reduce)}`,
    notifications: preferenceToggle('Mentions', 'Show in-app alerts when someone mentions you.', 'mentions', prefs.mentions) +
      preferenceToggle('Workspace updates', 'Show in-app alerts about records and sources.', 'updates', prefs.updates) +
      unavailable('Enable push', 'Delivery requires a native app and notification service.'),
    security: '<div class="setting-line"><div><strong>Current session</strong><p>Local prototype session · This browser</p></div>' + pill('Active') + '</div>' +
      unavailable('Manage sessions', 'Session management requires a connected account.'),
    devices: '<div class="setting-line"><div><strong>Atlas MacBook Pro</strong><p>CLI 0.9.4 · Last seen December 1</p></div>' + pill('Sample device') + '</div>' +
      unavailable('Link device', 'Device pairing requires the Omnix CLI service.'),
  }[model.route.id];
  return `<div class="page-wrap"><div class="page-heading"><div><span class="tile record-icon">${icon(glyph)}</span><h1>${label}</h1><p>${description}</p></div></div><div class="settings-list">${content}</div></div>`;
}

function settingsHome() {
  return `<div class="page-wrap"><div class="page-heading"><div><h1>Settings</h1><p>Manage your Omnix preferences.</p></div></div>
    <div class="rows">${Object.entries(settings).map(([key, [title, glyph, summary]]) => row(title, summary, glyph, 'preference', key)).join('')}</div></div>`;
}

function locked(workspace) {
  return `<div class="page-wrap locked">${empty('lock', 'Workspace access removed', 'You no longer have access to ' + escape(workspace.name) + '. Switch workspaces to continue.')}${action('Switch workspace', 'switcher', { glyph:'chevrons', className:'primary', key:'locked-switcher', attrs:'aria-haspopup="dialog"' })}</div>`;
}

function surface(model) {
  if (model.workspace.revoked && !['settings', 'preference', 'conversations'].includes(model.route.page)) return locked(model.workspace);
  switch (model.route.page) {
    case 'new': return start(model);
    case 'thread': return conversation(model, model.route);
    case 'conversations': return conversationList(model);
    case 'workspace': return workspaceHub(model);
    case 'section': return recordList(model);
    case 'record': return recordBody(model, model.route, false);
    case 'search': return search(model);
    case 'inbox': return inbox(model);
    case 'create': return createDecision(model);
    case 'settings': return settingsHome();
    case 'preference': return preference(model);
  }
}

export function shell(model) {
  const { route, workspace, inspector, offline } = model;
  const main = inspector ? { ...model, route: inspector.thread, canBack: false } : model;
  return `<div class="shell ${inspector ? 'with-inspector' : ''}">
    ${sidebar(model)}
    <main class="main" aria-label="Omnix workspace">
      ${header(main)}
      ${offline && !workspace.revoked ? '<div class="connection" role="status">' + icon('offline') + '<span>Offline scenario. Your drafts are available.</span></div>' : ''}
      <div class="surface ${main.route.page === 'thread' ? 'thread-surface' : 'scroll'}" ${main.route.page === 'thread' ? '' : 'data-scroll="page"'}>${surface(main)}</div>
    </main>
    ${inspector ? `<aside class="inspector" aria-labelledby="inspector-title">
      <header class="inspector-top"><div>${action('Back', 'back', { glyph:'back', iconOnly:true, className:'inspector-back', key:'inspector-back' })}<span>Decision</span></div>${action('Close inspector', 'close-inspector', { glyph:'close', iconOnly:true, key:'inspector-close' })}</header>
      <div class="scroll inspector-scroll" data-scroll="inspector:${route.id}">${recordBody(model, route, true)}</div>
    </aside>` : ''}
  </div>`;
}

export function overlayContent(type, model) {
  const heading = text => `<div class="dialog-heading"><h2 id="dialog-title">${text}</h2>${action('Close', 'dismiss', { glyph:'close', iconOnly:true })}</div>`;
  switch (type) {
    case 'switcher':
      return `${heading('Switch workspace')}<div class="rows">${Object.entries(fixtures).map(([id, workspace]) => row(
        workspace.name, workspace.role, workspace.revoked ? 'lock' : 'workspace', 'switch', id,
        model.workspaceId === id ? icon('check') : '', 'switch-' + id,
      )).join('')}</div>`;
    case 'scenarios':
      return `${heading('Prototype scenarios')}<p class="dialog-description">Choose a fixture state. Your draft stays in its workspace.</p><div class="rows">
        ${row('Online', 'Normal send and attachment behavior', 'check', 'scenario', 'online', !model.offline && !model.failNext ? icon('check') : '')}
        ${row('Offline', 'Show connection loss and keep unsent input', 'offline', 'scenario', 'offline', model.offline ? icon('check') : '')}
        ${row('Fail next send', 'The next send fails once, then Retry can recover', 'retry', 'scenario', 'fail', model.failNext ? icon('check') : '')}
        ${row('Lost workspace access', 'Open Fieldnote, a workspace with revoked access', 'lock', 'switch', 'fieldnote')}
      </div>`;
    case 'attachments':
      return `${heading('Attach files')}<div class="rows">
        ${row('Choose files', 'Select a file on this device', 'clip', 'choose-file', 'local')}
        ${row('Add rollout checklist', 'Sample attachment · PDF', 'file', 'sample-file', 'checklist')}
        ${row('Add setup notes', 'Sample attachment · First upload fails', 'file', 'sample-file', 'fail')}
      </div>`;
  }
}
