function installOmnixNativeUI(css, browserAction) {
  'use strict';
  if (window.location.origin !== 'https://www.omni-x.co.in' || window !== window.top) return;

  const doc = document;
  const mobile = window.matchMedia('(max-width: 820px)');
  const selectors = {
    shell: '.omnix-auth-shell',
    sidebar: '#workspace-sidebar, .omnix-auth-shell > aside',
    workspace: '[data-workspace-selector-trigger], button[aria-label^="Switch workspace"]',
    chat: 'section[aria-label="AI conversation"]',
    stage: '[class*="Conversation_chatStage"]',
    intro: '[class*="Conversation_newIntro"]',
    composer: 'textarea[class*="Conversation_composerText"], textarea[aria-label="Message composer"]',
    history: 'section[aria-label="Conversation history"]',
    threadTitle: '[class*="Conversation_mobileChatTitle"]',
    search: 'input[aria-label="Search Omnix commands and workspace results"], input[placeholder^="Type a task, decision"]',
  };
  const workspaceLinks = [
    ['Decisions', '/decisions'], ['Tasks', '/tasks'], ['Initiatives', '/initiatives'],
    ['Sources', '/sources'], ['Team', '/team'], ['GitHub issues', '/github'],
  ];
  const pageNames = {
    '/chat': 'New conversation', '/history': 'Conversations', '/workspace': 'Workspace',
    '/decisions': 'Decisions', '/tasks': 'Tasks', '/initiatives': 'Initiatives',
    '/sources': 'Sources', '/files': 'Sources', '/team': 'Team', '/github': 'GitHub issues',
    '/notifications': 'Inbox', '/mentions': 'Inbox', '/settings': 'Settings',
  };

  function element(tag, className, text) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function text(node, value) {
    if (node && node.textContent !== value) node.textContent = value;
  }

  function link(label, href, className) {
    const node = element('a', className, label);
    node.href = href;
    node.addEventListener('click', event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      const existing = [...doc.querySelectorAll('a[href]')].find(anchor =>
        anchor !== node && !anchor.closest('[data-omnix-native]') && anchor.getAttribute('href') === href
      );
      if (existing) {
        event.preventDefault();
        existing.click();
      }
    });
    return node;
  }

  function button(label, handler, className) {
    const node = element('button', className, label);
    node.type = 'button';
    node.addEventListener('click', handler);
    return node;
  }

  function iconControl(node, label, lines) {
    node.classList.add('on-icon');
    node.setAttribute('aria-label', label);
    const ns = 'http://www.w3.org/2000/svg';
    const svg = doc.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.7');
    svg.setAttribute('stroke-linecap', 'round');
    for (const line of lines) {
      const path = doc.createElementNS(ns, 'path');
      path.setAttribute('d', line);
      svg.append(path);
    }
    node.append(svg);
    return node;
  }

  function workspaceName() {
    const trigger = doc.querySelector(selectors.workspace);
    return trigger?.getAttribute('aria-label')?.split('Current workspace: ')[1] || 'Choose a workspace';
  }

  function requestWorkspace() {
    doc.querySelector(selectors.workspace)?.click();
  }

  function requestSearch(query = '') {
    pendingSearch = query;
    window.dispatchEvent(new Event('omnix:open-command-palette'));
    queue();
  }

  function writeInput(input, value) {
    const prototype = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, 'value')?.set?.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus();
  }

  function draftReleaseReview() {
    const input = doc.querySelector(selectors.composer);
    if (!input || input.disabled) return;
    const prompt = 'Review release readiness. Summarize what is ready, open blockers, and the next steps for this workspace.';
    const draft = input.value.trim();
    if (!draft.includes(prompt)) writeInput(input, draft ? draft + '\n\n' + prompt : prompt);
    else input.focus();
  }

  function addRail(sidebar) {
    let rail = sidebar.querySelector('.on-rail');
    if (!rail) {
      rail = element('div', 'on-rail');
      rail.dataset.omnixNative = '';
      const nav = element('nav', 'on-nav');
      nav.setAttribute('aria-label', 'Omnix App navigation');
      const search = button('Search', () => requestSearch());
      nav.append(link('New conversation', '/chat', 'on-primary'), search, link('Conversations', '/history'),
        link('Workspace', '/workspace'), link('Inbox', '/notifications'));
      rail.append(element('strong', 'on-wordmark', 'Omnix'),
        button('', requestWorkspace, 'on-workspace'), nav, link('Settings', '/settings', 'on-rail-settings'));
      sidebar.prepend(rail);
    }
    text(rail.querySelector('.on-workspace'), workspaceName());
    for (const node of rail.querySelectorAll('a')) {
      const active = window.location.pathname === node.pathname &&
        (node.pathname !== '/chat' || !window.location.search);
      if (active) node.setAttribute('aria-current', 'page');
      else node.removeAttribute('aria-current');
    }
  }

  function backInApp() {
    const current = window.location.pathname;
    const lastOrigin = doc.referrer ? new URL(doc.referrer).origin : '';
    if (navigationCount > 0 || lastOrigin === window.location.origin) {
      window.history.back();
    } else {
      window.location.assign(current === '/history' ? '/chat' : '/history');
    }
  }

  function addTopBar(container, page, title, scope) {
    let bar = container.querySelector('.on-top');
    if (!bar) {
      bar = element('div', 'on-top');
      bar.dataset.omnixNative = '';
      const menu = iconControl(link('', '/history'), 'Conversations', ['M5 9h14', 'M5 15h10']);
      const back = iconControl(button('', backInApp), 'Back', ['M14 6l-6 6 6 6', 'M8 12h12']);
      back.dataset.back = '';
      bar.append(menu, back, element('span', 'on-top-scope'), element('strong', 'on-top-title'),
        iconControl(link('', '/chat'), 'New conversation', ['M12 5v14', 'M5 12h14']));
      container.prepend(bar);
    }
    bar.dataset.page = page;
    text(bar.querySelector('.on-top-title'), title);
    text(bar.querySelector('.on-top-scope'), scope);
  }

  function addIntro(stage) {
    let intro = stage.querySelector('.on-intro');
    if (intro) return;
    intro = element('section', 'on-intro');
    intro.dataset.omnixNative = '';
    const starters = element('div', 'on-starters');
    starters.append(button('Review release readiness', draftReleaseReview),
      button('Find a decision', () => requestSearch('decision')));
    intro.append(element('h1', '', 'What are you working on?'),
      element('p', '', 'Ask Omnix about this workspace.'), starters);
    stage.prepend(intro);
  }

  function legacyChat(composer, page) {
    if (!composer) return {};
    const chat = composer.closest('section');
    const empty = [...chat.querySelectorAll('h2')].find(node =>
      node.textContent.trim() === 'Ask Omnix anything your workspace should know');
    const originalIntro = empty?.closest('.omnix-scrollbar');
    const label = composer.closest('label');
    const card = label?.parentElement || composer.parentElement;
    const placement = card.parentElement?.parentElement;
    const stage = originalIntro?.parentElement || placement?.parentElement;
    originalIntro?.setAttribute('data-on-old-intro', '');
    card.setAttribute('data-on-old-composer', '');
    card.parentElement?.setAttribute('data-on-old-composer-wrap', '');
    (label || composer).nextElementSibling?.setAttribute('data-on-old-footer', '');
    placement?.setAttribute('data-on-old-placement', '');
    chat.setAttribute('data-on-old-chat', '');
    stage?.setAttribute('data-on-old-stage', '');
    if (stage?.parentElement) {
      for (const node of stage.parentElement.children) {
        if (node !== stage && !node.querySelector('[role="alert"]')) node.setAttribute('data-on-old-chat-chrome', '');
      }
    }
    const sidebar = chat.querySelector('aside');
    const backdrop = sidebar?.previousElementSibling;
    if (backdrop?.classList.contains('fixed') && backdrop.classList.contains('inset-0')) {
      backdrop.setAttribute('data-on-old-history-backdrop', '');
    }
    return { stage, idle: page === 'new' && !!originalIntro && !composer.disabled, sidebar };
  }

  function renderRecents(rail, sidebar) {
    if (!rail || !sidebar) return;
    const titleFor = item => item.querySelector(':scope > div > span:first-child')?.textContent?.trim();
    const recentGroup = [...sidebar.querySelectorAll('div')].find(node => node.textContent.trim() === 'Recent')?.parentElement;
    const buttons = [...(recentGroup?.querySelectorAll('button') || [])].filter(item => titleFor(item));
    const titles = buttons.slice(0, 5).map(titleFor);
    let recent = rail.querySelector('.on-recent');
    if (recent?.dataset.titles === titles.join('\n')) return;
    if (recent) recent.remove();
    if (!titles.length) return;
    recent = element('section', 'on-recent');
    recent.dataset.titles = titles.join('\n');
    recent.append(element('h2', '', 'Recent conversations'));
    for (const title of titles) {
      recent.append(button(title, () => buttons.find(item => titleFor(item) === title)?.click()));
    }
    rail.lastElementChild.before(recent);
  }

  function addHistoryControls(history) {
    if (!history || history.querySelector('.on-history-tools')) return;
    const group = element('div', 'on-history-tools');
    group.dataset.omnixNative = '';
    group.append(button(workspaceName(), requestWorkspace, 'on-workspace'),
      button('Search workspace', () => requestSearch()),
      link('Open workspace', '/workspace'), link('Inbox', '/notifications'), link('Settings', '/settings'));
    const title = history.querySelector('h1');
    const oldHeader = title?.closest('.omnix-page-hero');
    oldHeader?.setAttribute('data-on-old-history-header', '');
    (oldHeader || title)?.after(group);
  }

  function addWorkspaceHub(main) {
    if (!main || main.querySelector('.on-hub')) return;
    const hub = element('section', 'on-hub');
    hub.dataset.omnixNative = '';
    const controls = element('div', 'on-hub-tools');
    const management = button('Manage workspaces', () => {
      const opened = main.toggleAttribute('data-on-manage');
      management.setAttribute('aria-expanded', String(opened));
      if (opened) main.querySelector('.on-hub + *')?.scrollIntoView({ block: 'start' });
    }, 'on-workspace');
    management.setAttribute('aria-expanded', 'false');
    controls.append(button('Switch workspace', requestWorkspace, 'on-workspace'), management);
    hub.append(element('h1', '', workspaceName()), ...workspaceLinks.map(([label, href]) => link(label, href)), controls);
    main.prepend(hub);
  }

  let scheduled = false;
  let pendingSearch = '';
  let lastLocation = window.location.href;
  let navigationCount = 0;
  window.addEventListener('popstate', () => {
    lastLocation = window.location.href;
    navigationCount = Math.max(0, navigationCount - 1);
    queue();
  });
  function sync() {
    scheduled = false;
    if (lastLocation !== window.location.href) {
      navigationCount += 1;
      lastLocation = window.location.href;
    }
    if (browserAction && ['/login', '/register'].includes(window.location.pathname)) {
      const form = doc.querySelector('form:has(input[type="email"])');
      if (form && !form.nextElementSibling?.matches('.on-browser-sign-in')) {
        const action = element('a', 'on-browser-sign-in', 'Continue in Chrome');
        action.href = browserAction;
        form.after(action);
      }
    }
    const shell = doc.querySelector(selectors.shell);
    if (!shell) return;
    if (pendingSearch) {
      const input = doc.querySelector(selectors.search);
      if (input?.getClientRects().length) {
        const query = pendingSearch;
        pendingSearch = '';
        writeInput(input, query);
      }
    }
    const root = doc.documentElement;
    root.dataset.omnixApp = 'true';
    const viewport = window.visualViewport;
    const keyboard = mobile.matches && viewport?.scale === 1 &&
      window.innerHeight - viewport.height > 120 && doc.activeElement instanceof HTMLTextAreaElement;
    shell.toggleAttribute('data-on-keyboard', keyboard);
    if (keyboard) shell.style.setProperty('--on-keyboard-height', viewport.height + 'px');
    else shell.style.removeProperty('--on-keyboard-height');
    const path = window.location.pathname;
    const main = shell.querySelector('#main-content');
    const legacy = shell.classList.contains('omnix-app-bg');
    shell.toggleAttribute('data-on-legacy', legacy);
    const chat = shell.querySelector(selectors.chat);
    const isThread = path === '/chat' && new URLSearchParams(window.location.search).has('conversation');
    const page = path === '/chat' ? (isThread ? 'thread' : 'new') : path === '/history' ? 'conversations' : 'record';
    shell.dataset.onPage = page;
    // The existing app owns the world state. Presentation follows its controls and page.
    const name = workspaceName();
    const fullTitle = isThread ? chat?.querySelector(selectors.threadTitle)?.textContent?.trim() : undefined;
    addTopBar(legacy && main?.parentElement ? main.parentElement : shell, page, fullTitle || (page === 'thread' ? 'Conversation' : page === 'new' && mobile.matches ? name : pageNames[path] || 'Settings'), name);
    const sidebar = shell.querySelector(selectors.sidebar);
    if (sidebar) addRail(sidebar);
    const composer = path === '/chat' ? main?.querySelector(selectors.composer) : null;
    const old = legacy && composer ? legacyChat(composer, page) : {};
    const stage = chat?.querySelector(selectors.stage) || old.stage;
    const idle = old.idle ?? (!!stage?.querySelector(selectors.intro) && !chat.querySelector('[aria-label="Stop generating"]'));
    if (stage) stage.toggleAttribute('data-on-idle', idle);
    if (stage && idle) addIntro(stage);
    if (composer && idle && composer.placeholder !== 'Ask about this workspace…') composer.placeholder = 'Ask about this workspace…';
    if (old.sidebar) renderRecents(sidebar?.querySelector('.on-rail'), old.sidebar);
    const history = path === '/history' ? shell.querySelector(selectors.history) || main?.querySelector('section:has(h1)') : null;
    if (history) history.setAttribute('data-on-history', '');
    addHistoryControls(history);
    text(history?.querySelector('.on-workspace'), name);
    if (path === '/workspace') {
      addWorkspaceHub(main);
      text(main?.querySelector('.on-hub h1'), name);
    } else {
      shell.querySelector('.on-hub')?.remove();
      main?.removeAttribute('data-on-manage');
    }
  }

  function queue() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(sync);
  }

  function start() {
    const style = element('style');
    style.id = 'omnix-app-native-ui';
    style.textContent = css;
    doc.head.append(style);
    new MutationObserver(queue).observe(doc.body, { childList: true, subtree: true, characterData: true });
    mobile.addEventListener('change', queue);
    window.visualViewport?.addEventListener('resize', queue);
    doc.addEventListener('focusin', queue);
    doc.addEventListener('focusout', queue);
    queue();
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
}
