import { fixtures, releasePrompt } from './fixtures.js';
import { composerState, overlayContent, renderSearchResults, shell } from './views.js';

const app = document.querySelector('#app');
const dialog = document.querySelector('#overlay');
const toast = document.querySelector('#toast');
const picker = document.querySelector('#file-picker');
const compact = matchMedia('(max-width: 760px)');
const prefersDark = matchMedia('(prefers-color-scheme: dark)');
const storageKey = 'omnix-prototype-v1';

function load() {
  try { return JSON.parse(localStorage.getItem(storageKey)) || {}; }
  catch { return {}; }
}

const saved = load();
const workspaces = Object.fromEntries(Object.entries(structuredClone(fixtures)).map(([id, fixture]) => {
  const workspace = {
    ...fixture, drafts: {}, scroll: {}, query: '', searchFilter: 'All', inboxFilter: 'All', decisionFilter: 'All',
    ...saved.workspaces?.[id],
  };
  for (const draft of Object.values(workspace.drafts)) {
    for (const file of draft.files) if (file.status === 'uploading') file.status = 'failed';
  }
  for (const thread of workspace.threads) {
    for (const turn of thread.turns) if (turn.status === 'streaming') turn.status = 'stopped';
  }
  return [id, workspace];
}));
const prefs = { theme: 'light', large: false, reduce: false, mentions: true, updates: true, ...saved.prefs };
let offline = false;
let failNext = false;
let overlay = null;
let pickerTarget = null;
let toastTimer;
const streams = new Map();
const newRoute = id => ({ workspaceId: id, page: 'new' });
let trail = [newRoute('atlas')];
history.replaceState({ omnix: trail }, '', location.pathname + location.search);
history.scrollRestoration = 'manual';

function save() {
  try { localStorage.setItem(storageKey, JSON.stringify({ workspaces, prefs })); }
  catch { /* The current in-memory session is still usable if storage is unavailable. */ }
}

function current() { return trail.at(-1); }
function activeWorkspace() { return workspaces[current().workspaceId]; }
function draftFor(route) {
  return workspaces[route.workspaceId].drafts[route.page === 'thread' ? route.id : 'new'] ??= { text: '', files: [], error: '' };
}

function model() {
  const route = current();
  let threadRoute = route;
  if (route.preview) threadRoute = trail.at(-2);
  return {
    route, workspace: activeWorkspace(), workspaceId: route.workspaceId, prefs, offline, failNext,
    draft: draftFor(threadRoute), canBack: trail.length > 1,
    inspector: route.preview ? { thread: threadRoute } : null,
  };
}

function applyPreferences() {
  const root = document.documentElement;
  root.dataset.theme = prefs.theme === 'system' ? (prefersDark.matches ? 'dark' : 'light') : prefs.theme;
  root.dataset.large = String(prefs.large);
  root.dataset.reduce = String(prefs.reduce);
}

function activeFocus() {
  return document.activeElement?.dataset.focus;
}

function focusKey(key) {
  if (!key) return false;
  const item = [...app.querySelectorAll('[data-focus]')].find(element => element.dataset.focus === key && element.getClientRects().length && !element.disabled && !element.closest('[inert]'));
  if (!item) return false;
  item.focus({ preventScroll: true });
  return true;
}

function pageKey(route) {
  return [route.page, route.section, route.id].filter(Boolean).join(':');
}

function visibleScroll() {
  const route = current();
  return [...app.querySelectorAll('[data-scroll]')].filter(node => node.getClientRects().length).map(node =>
    [node, node.dataset.scroll === 'page' ? pageKey(route) : node.dataset.scroll]);
}

function captureScroll() {
  if (!app.dataset.ready) return;
  const workspace = workspaces[app.dataset.workspace];
  for (const node of app.querySelectorAll('[data-scroll]')) {
    if (node.getClientRects().length) workspace.scroll[node.dataset.scroll === 'page' ? app.dataset.page : node.dataset.scroll] = node.scrollTop;
  }
}

function syncLayout() {
  const main = app.querySelector('.main');
  const inspector = app.querySelector('.inspector');
  if (inspector) main.inert = compact.matches;
}

function render({ keepFocus = true, focus, motion = false } = {}) {
  const target = focus || (keepFocus && activeFocus());
  const field = document.activeElement;
  const selection = target && target === field?.dataset.focus && field instanceof HTMLTextAreaElement
    ? [field.selectionStart, field.selectionEnd] : null;
  const wasOpen = app.querySelector('.with-inspector');
  app.innerHTML = shell(model());
  const newInspector = app.querySelector('.inspector');
  app.dataset.ready = 'true';
  app.dataset.workspace = current().workspaceId;
  app.dataset.page = pageKey(current());
  if (motion && newInspector && !wasOpen) newInspector.classList.add('inspector-enter');
  if (motion && compact.matches) {
    const screen = newInspector ?? app.querySelector('.surface');
    screen.classList.add(motion === 'back' ? 'push-back' : 'push-enter');
  }
  syncLayout();
  const workspace = activeWorkspace();
  for (const [node, key] of visibleScroll()) node.scrollTop = workspace.scroll[key] ?? 0;
  if (!dialog.open && focusKey(target) && selection) document.activeElement.setSelectionRange(...selection);
}

function fallbackFocus() {
  const heading = app.querySelector(current().preview ? '.inspector h1' : '.surface h1');
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  } else {
    const surface = app.querySelector('.surface');
    surface.tabIndex = -1;
    surface.focus({ preventScroll: true });
  }
}

function go(route, trigger = activeFocus(), { replace = false, freshTrail = false, focus } = {}) {
  captureScroll();
  const next = { workspaceId: current().workspaceId, ...route };
  if (!replace && pageKey(next) === pageKey(current()) && next.workspaceId === current().workspaceId && next.preview === current().preview) return;
  if (trigger) current().returnFocus = trigger;
  history.replaceState({ omnix: trail }, '');
  if (replace) {
    trail = [...trail.slice(0, -1), next];
    history.replaceState({ omnix: trail }, '');
  } else {
    trail = freshTrail ? [next] : [...trail, next];
    history.pushState({ omnix: trail }, '');
  }
  const destination = focus || (next.preview ? 'inspector-title' : next.page === 'search' ? 'query' : next.page === 'create' ? 'decision-title' : '');
  render({ keepFocus: false, motion: true });
  if (!focusKey(destination)) fallbackFocus();
  save();
}

function back() {
  if (trail.length > 1) history.back();
}

addEventListener('popstate', event => {
  if (!event.state?.omnix) return;
  if (dialog.open) closeOverlay({ restore: false });
  captureScroll();
  const motion = event.state.omnix.length < trail.length ? 'back' : 'forward';
  trail = event.state.omnix;
  render({ keepFocus: false, motion: compact.matches && motion });
  if (!focusKey(current().returnFocus)) fallbackFocus();
  save();
});

function showOverlay(kind, trigger) {
  overlay = { kind, trigger };
  dialog.className = 'overlay ' + kind;
  dialog.setAttribute('aria-labelledby', 'dialog-title');
  dialog.innerHTML = overlayContent(kind, model());
  dialog.showModal();
  const selection = kind === 'switcher' ? dialog.querySelector('[data-value="' + current().workspaceId + '"]') : dialog.querySelector('.row');
  selection?.focus();
}

function closeOverlay({ restore = true } = {}) {
  const trigger = overlay?.trigger;
  overlay = null;
  if (dialog.open) dialog.close();
  if (restore) focusKey(trigger);
}

dialog.addEventListener('cancel', event => {
  event.preventDefault();
  closeOverlay();
});
dialog.addEventListener('click', event => {
  if (event.target === dialog) closeOverlay();
});
addEventListener('keydown', event => {
  if (event.key === 'Escape' && !dialog.open && current().preview) {
    event.preventDefault();
    back();
  }
});

function notify(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('visible');
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2500);
}

function switchWorkspace(id) {
  const trigger = overlay?.trigger;
  closeOverlay({ restore: false });
  if (current().workspaceId === id) {
    focusKey(trigger);
    return;
  }
  const { page, section } = current();
  const sharedPage = ['conversations', 'search', 'workspace', 'inbox', 'section'].includes(page);
  const next = sharedPage && !activeWorkspace().revoked && !workspaces[id].revoked
    ? { workspaceId: id, page, section }
    : newRoute(id);
  go(next, trigger, { freshTrail:true });
}

function openRecord(value, trigger) {
  const [section, id] = value.split('/');
  go({ page: 'record', section, id }, trigger);
}

function updateControls() {
  const route = current().preview ? trail.at(-2) : current();
  const thread = activeWorkspace().threads.find(item => item.id === route.id);
  const { valid, streaming } = composerState(draftFor(route), thread);
  const send = app.querySelector('.send');
  if (send) send.disabled = !valid && !streaming;
}

function addFiles(route, files) {
  if (!files.length) return;
  const draft = draftFor(route);
  for (const { name, fail } of files) {
    const file = { id: crypto.randomUUID(), name, status: 'uploading', progress: 0 };
    draft.files.push(file);
    upload(route, file, fail);
  }
  captureScroll();
  render({ focus: 'attachments' });
  save();
}

function showing(route) {
  const surface = current().preview ? trail.at(-2) : current();
  return surface.workspaceId === route.workspaceId && pageKey(surface) === pageKey(route);
}

function upload(route, file, fail) {
  file.status = 'uploading';
  file.progress = 0;
  const timer = setInterval(() => {
    if (!draftFor(route).files.includes(file)) {
      clearInterval(timer);
      return;
    }
    file.progress = Math.min(100, file.progress + 17);
    if (file.progress === 100) {
      clearInterval(timer);
      file.status = fail || offline ? 'failed' : 'ready';
      if (showing(route)) {
        captureScroll();
        render({ focus: activeFocus() === 'retry-' + file.id ? 'remove-' + file.id : undefined });
      }
      save();
      return;
    }
    const progress = showing(route) && app.querySelector('[data-progress="' + file.id + '"]');
    if (progress) progress.value = file.progress;
  }, 130);
}

function responseFor(route, turn) {
  if (route.workspaceId === 'atlas' && /release|approval|v0\.9\.4/i.test(turn.prompt)) {
    return workspaces.atlas.threads.find(thread => thread.id === 'release').turns[0].id === turn.id
      ? fixtures.atlas.threads[0].turns[0].response
      : 'Staging is ready for v0.9.4. The desktop and mobile navigation smoke checks passed.\n\nProduction remains on hold until the release owner verifies local CLI approval. Maya Chen owns the setup review, and Jordan Lee will record the result in the rollout checklist.';
  }
  if (route.workspaceId === 'harbor') return 'The partner pilot is scoped to three teams. The brief is indexed and the study goals are ready to review.\n\nRen Ito owns consent review. Recruiting can start after Ren confirms the final wording.';
  if (turn.files.length) return 'The attachment is available in this prototype conversation.\n\nFor the current release, use the rollout checklist to confirm staging sign-off, then review the local approval instructions with the release owner.';
  return 'Atlas Studio has two open release items. Maya Chen is reviewing the local approval instructions, and Jordan Lee is checking that closed GitHub issues retain decision links.\n\nThe rollout checklist in Sources records the current owners and handoff steps.';
}

function scrollToLatest() {
  const transcript = app.querySelector('.transcript');
  if (transcript) transcript.scrollTop = transcript.scrollHeight;
}

function runStream(route, turn) {
  const complete = responseFor(route, turn);
  const parts = complete.match(/\S+\s*/g) ?? [];
  const citation = route.workspaceId === 'atlas' && /release|approval|v0\.9\.4/i.test(turn.prompt);
  const streamKey = route.workspaceId + '/' + route.id;
  turn.response = '';
  turn.citation = false;
  turn.status = 'streaming';
  let cursor = 0;
  const timer = setInterval(() => {
    turn.response += parts.slice(cursor, cursor + 2).join('');
    cursor += 2;
    if (showing(route)) {
      const response = app.querySelector('[data-turn="' + turn.id + '"]');
      const transcript = app.querySelector('.transcript');
      const atBottom = transcript && transcript.scrollHeight - transcript.scrollTop - transcript.clientHeight < 80;
      if (response) response.textContent = turn.response;
      if (atBottom && !current().preview) scrollToLatest();
    }
    if (cursor >= parts.length) {
      clearInterval(timer);
      streams.delete(streamKey);
      turn.status = 'complete';
      turn.citation = citation;
      if (showing(route)) {
        captureScroll();
        render({ focus: activeFocus() === 'send' && !composerState(draftFor(route)).valid ? 'draft' : undefined });
      }
      save();
    }
  }, 85);
  streams.set(streamKey, { timer, turn });
}

function blockSend(draft) {
  if (!offline && !failNext) return false;
  draft.error = offline ? 'You’re offline. Reconnect and retry.' : 'Message couldn’t be sent. Your draft is still here.';
  failNext = false;
  captureScroll();
  render({ focus: 'send-retry' });
  save();
  return true;
}

function send() {
  let route = current().preview ? trail.at(-2) : current();
  const workspace = workspaces[route.workspaceId];
  const draft = draftFor(route);
  let thread = workspace.threads.find(item => item.id === route.id);
  const { streaming, valid } = composerState(draft, thread);
  if (workspace.revoked || !valid || streaming || blockSend(draft)) return;
  const prompt = draft.text.trim();
  const turn = { id: crypto.randomUUID(), prompt, files: draft.files.slice(), response: '', status:'streaming', citation:false };
  draft.text = '';
  draft.files = [];
  draft.error = '';
  const fresh = !thread;
  if (fresh) {
    const title = Array.from(prompt).slice(0, 52).join('');
    thread = { id: crypto.randomUUID(), title: title + (title.length < prompt.length ? '…' : '') || 'Attachment review', when: 'Today', turns: [] };
    workspace.threads.unshift(thread);
    route = { page:'thread', workspaceId:route.workspaceId, id:thread.id };
  }
  thread.turns.push(turn);
  runStream(route, turn);
  if (fresh) go(route, 'draft', { focus:'send' });
  else {
    captureScroll();
    render({ focus:'send' });
  }
  scrollToLatest();
  save();
}

function stop() {
  const route = current().preview ? trail.at(-2) : current();
  const streamKey = route.workspaceId + '/' + route.id;
  const stream = streams.get(streamKey);
  if (!stream) return;
  clearInterval(stream.timer);
  streams.delete(streamKey);
  stream.turn.status = 'stopped';
  captureScroll();
  render({ focus: 'retry-turn-' + stream.turn.id });
  save();
}

function retry(id) {
  const route = current().preview ? trail.at(-2) : current();
  const thread = activeWorkspace().threads.find(item => item.id === route.id);
  const turn = thread?.turns.find(item => item.id === id);
  if (!turn || activeWorkspace().revoked || streams.has(route.workspaceId + '/' + route.id)) return;
  if (offline || failNext) {
    notify(offline ? 'You’re offline. Reconnect to retry.' : 'Response failed. Try again.');
    failNext = false;
    return;
  }
  runStream(route, turn);
  captureScroll();
  render({ focus: 'send' });
  save();
}

async function copy(id, button) {
  const response = activeWorkspace().threads.flatMap(thread => thread.turns).find(turn => turn.id === id)?.response;
  if (!response) return;
  try {
    await navigator.clipboard.writeText(response);
    if (button.isConnected) {
      button.setAttribute('aria-label', 'Response copied');
      button.title = 'Response copied';
      setTimeout(() => {
        button.setAttribute('aria-label', 'Copy response');
        button.title = 'Copy response';
      }, 1600);
    }
    notify('Response copied');
  } catch {
    notify('Clipboard unavailable. Select the response to copy it.');
  }
}

function selectScenario(value) {
  offline = value === 'offline';
  failNext = value === 'fail';
  const trigger = overlay?.trigger;
  closeOverlay({ restore: false });
  captureScroll();
  render({ focus: trigger });
  notify(offline ? 'Offline scenario enabled' : failNext ? 'The next send will fail' : 'Online scenario enabled');
}

const handlers = {
  go: (value, key) => go({ page: value }, key),
  menu: (_, key) => go({ page: 'conversations' }, key),
  thread: (id, key) => go({ page: 'thread', id }, key),
  section: (section, key) => go({ page: 'section', section }, key),
  record: openRecord,
  preference: (id, key) => go({ page: 'preference', id }, key),
  back,
  cite: (_, key) => go({ page: 'record', section: 'decisions', id: 'DEC-014', preview: true }, key),
  'full-record': (_, key) => go({ page:'record', section:current().section, id:current().id, preview:false }, key),
  'close-inspector': back,
  starter: (value, key) => {
    if (value === 'decision') {
      activeWorkspace().searchFilter = 'Records';
      go({ page: 'search' }, key);
    } else {
      const draft = draftFor(current());
      if (!draft.text.trim()) draft.text = releasePrompt;
      else if (!draft.text.includes(releasePrompt)) draft.text += '\n\n' + releasePrompt;
      const input = app.querySelector('#draft');
      input.value = draft.text;
      input.focus();
      input.setSelectionRange(draft.text.length, draft.text.length);
      updateControls();
      save();
    }
  },
  'search-filter': value => {
    activeWorkspace().searchFilter = value;
    captureScroll();
    render();
    save();
  },
  'decision-filter': value => {
    activeWorkspace().decisionFilter = value;
    captureScroll();
    render();
    save();
  },
  'inbox-filter': value => {
    activeWorkspace().inboxFilter = value;
    captureScroll();
    render();
    save();
  },
  'inbox-item': (id, key) => {
    const item = activeWorkspace().inbox.find(entry => entry.id === id);
    item.read = true;
    openRecord(item.section + '/' + item.record, key);
  },
  switcher: (_, key) => showOverlay('switcher', key),
  scenarios: (_, key) => showOverlay('scenarios', key),
  attachments: (_, key) => showOverlay('attachments', key),
  dismiss: () => closeOverlay(),
  switch: switchWorkspace,
  scenario: selectScenario,
  'choose-file': () => {
    pickerTarget = current().preview ? trail.at(-2) : current();
    closeOverlay();
    picker.click();
  },
  'sample-file': value => {
    closeOverlay();
    const route = current().preview ? trail.at(-2) : current();
    addFiles(route, [value === 'fail' ? { name: 'cli-setup-notes.pdf', fail: true } : { name: 'rollout-checklist.pdf' }]);
  },
  'upload-remove': id => {
    const draft = model().draft;
    draft.files = draft.files.filter(file => file.id !== id);
    captureScroll();
    render({ focus:'attachments' });
    save();
  },
  'upload-retry': id => {
    const route = current().preview ? trail.at(-2) : current();
    const file = draftFor(route).files.find(item => item.id === id);
    upload(route, file, false);
    captureScroll();
    render({ focus:'remove-' + id });
    save();
  },
  'send-retry': send,
  stop,
  retry,
  copy: (id, _, button) => copy(id, button),
};

document.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (button && !button.disabled) handlers[button.dataset.action]?.(button.dataset.value, button.dataset.focus, button);
});

document.addEventListener('input', event => {
  const target = event.target;
  if (target.id === 'draft') {
    const draft = model().draft;
    draft.text = target.value;
    updateControls();
    save();
  }
  if (target.form?.dataset.form === 'decision') {
    const workspace = activeWorkspace();
    (workspace.decisionDraft ??= {})[target.name] = target.value;
    save();
  }
  if (target.id === 'query') {
    const workspace = activeWorkspace();
    workspace.query = target.value;
    renderSearchResults(workspace);
    save();
  }
});

document.addEventListener('change', event => {
  const field = event.target;
  if (field.dataset.pref) {
    prefs[field.dataset.pref] = field.type === 'checkbox' ? field.checked : field.value;
    applyPreferences();
    save();
    notify('Preference saved');
  }
  if (field === picker && pickerTarget) {
    addFiles(pickerTarget, [...picker.files].map(file => ({ name: file.name })));
    picker.value = '';
    pickerTarget = null;
  }
});

document.addEventListener('submit', event => {
  const form = event.target;
  if (form.dataset.form === 'composer') {
    event.preventDefault();
    send();
  }
  if (form.dataset.form === 'decision') {
    event.preventDefault();
    const values = new FormData(form);
    const title = values.get('title').trim();
    const summary = values.get('summary').trim();
    if (!title || !summary) {
      form.querySelector('.form-error').hidden = false;
      form.elements[title ? 'summary' : 'title'].focus();
      return;
    }
    const workspace = activeWorkspace();
    delete workspace.decisionDraft;
    const id = 'DEC-' + (100 + workspace.records.decisions.filter(item => item.id.startsWith('DEC-1')).length);
    workspace.records.decisions.unshift({ id, title, summary, status:values.get('status'), owner:'Alex Rivera', detail:summary, links:[] });
    if (workspace.decisionFilter !== 'All') workspace.decisionFilter = values.get('status');
    go({ page:'record', section:'decisions', id }, undefined, { replace:true });
    notify('Decision created');
  }
});

document.addEventListener('keydown', event => {
  if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && event.target.id === 'draft' && !event.isComposing) {
    event.preventDefault();
    send();
  }
});

const viewport = window.visualViewport;
function sizeViewport() {
  const height = viewport?.height ?? innerHeight;
  document.documentElement.style.setProperty('--app-height', height + 'px');
  document.documentElement.dataset.keyboard = String(height < 560 || innerHeight - height > 120);
}
viewport?.addEventListener('resize', sizeViewport);
addEventListener('resize', sizeViewport);
compact.addEventListener('change', syncLayout);
prefersDark.addEventListener('change', applyPreferences);
addEventListener('pagehide', () => {
  captureScroll();
  save();
});
applyPreferences();
sizeViewport();
render();
