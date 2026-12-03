function installOmnixNativeUI(css, settings, evidence, createApi, createSearch, createTasks, phone, createDesktop) {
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
    ['Discussions', '/conversations'], ['Decisions', '/decisions'], ['Tasks', '/tasks'],
    ['Initiatives', '/initiatives'], ['Sources', '/sources'], ['Integrations', '/integrations'],
    ['Team', '/team'], ['Analytics', '/analytics'],
  ];
  const pageNames = Object.fromEntries(workspaceLinks.map(([label, href]) => [href, label]));
  Object.assign(pageNames, {
    '/dashboard': 'Home', '/chat': 'New conversation', '/history': 'Conversations',
    '/workspace': 'Workspaces', '/files': 'Sources', '/github': 'GitHub issues',
    '/notifications': 'Inbox', '/mentions': 'Inbox',
  });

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

  function workspaceTrigger() {
    return [...doc.querySelectorAll(selectors.workspace)].find(node => !node.closest('[data-omnix-native]'));
  }

  function workspaceName() {
    return workspaceTrigger()?.getAttribute('aria-label')?.split('Current workspace: ')[1] || 'Choose a workspace';
  }

  function requestWorkspace() {
    workspaceTrigger()?.click();
  }

  function requestSearch(query = '') {
    if (!api.context()?.workspace) {
      pendingSearch = query;
      window.dispatchEvent(new Event('omnix:open-command-palette'));
      queue();
      return;
    }
    nativeSearch.open(query);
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
      const work = element('div', 'on-nav-group');
      work.append(element('h2', '', 'Workspace'), ...workspaceLinks.map(([label, href]) => link(label, href)));
      nav.append(link('New chat', '/chat', 'on-primary'), link('Home', '/dashboard'), search,
        link('Inbox', '/notifications'), link('Conversations', '/history'), work);
      rail.append(element('strong', 'on-wordmark', 'Omnix'),
        button('', requestWorkspace, 'on-workspace'), nav, link('Workspaces', '/workspace'), link('Settings', '/settings', 'on-rail-settings'));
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
      const detail = new URLSearchParams(window.location.search).has('id');
      window.location.assign(current === '/chat' ? '/history' : detail ? current : '/dashboard');
    }
  }

  function addTopBar(container, page, title, scope) {
    let bar = container.querySelector(':scope > .on-top');
    if (!bar) {
      bar = element('div', 'on-top');
      bar.dataset.omnixNative = '';
      const menu = iconControl(button('', requestWorkspace), 'Switch workspace', ['M6 8h12l-3-3', 'M18 16H6l3 3']);
      menu.dataset.workspaceMenu = '';
      const back = iconControl(button('', backInApp), 'Back', ['M14 6l-6 6 6 6', 'M8 12h12']);
      back.dataset.back = '';
      bar.append(back, menu, element('span', 'on-top-scope'), element('strong', 'on-top-title'),
        iconControl(link('', '/chat'), 'New conversation', ['M12 5v14', 'M5 12h14']));
      container.prepend(bar);
    }
    bar.dataset.page = page;
    bar.toggleAttribute('data-top-level', ['/dashboard', '/notifications'].includes(window.location.pathname));
    text(bar.querySelector('.on-top-title'), title);
    text(bar.querySelector('.on-top-scope'), scope);
    return bar;
  }

  function workspaceSetup() {
    if (!phone || !api.context()) return null;
    const main = doc.querySelector('body > main');
    const title = main?.querySelector('h1')?.textContent.trim();
    return title === 'Set up Omnix' || title === 'Your workspace is ready' ? main : null;
  }

  function explainWorkspaceSetup(destination) {
    if (!setup) return false;
    const retry = [...setup.querySelectorAll('button')].find(node => node.textContent.trim() === 'Retry');
    let notice = setup.querySelector('.on-setup-navigation-status');
    if (!notice) {
      notice = element('p', 'on-setup-navigation-status');
      notice.setAttribute('role', 'status');
      (retry || setup.querySelector('h1')).after(notice);
    }
    notice.textContent = retry
      ? 'Retry loading your workspace to open ' + destination + '.'
      : 'Finish workspace setup to open ' + destination + '.';
    notice.scrollIntoView({ block: 'nearest' });
    return true;
  }

  function addPhoneNavigation(host, path) {
    let nav = phoneNavigation;
    if (!nav) {
      nav = element('nav', 'on-phone-tabs');
      phoneNavigation = nav;
      nav.dataset.omnixNative = '';
      nav.setAttribute('aria-label', 'Main destinations');
      const more = doc.createElement('dialog');
      more.className = 'on-phone-more';
      more.setAttribute('aria-labelledby', 'on-more-title');
      more.dataset.omnixNative = '';
      const heading = element('h2', '', 'More');
      heading.id = 'on-more-title';
      function closeMore() {
        more.close();
        if (moreHistory && moreHistory === window.history.state?.onMore) window.history.back();
      }
      const close = button('Done', closeMore);
      const header = element('header');
      header.append(heading, close);
      const items = element('div', 'on-more-items');
      const phoneLink = (label, href) => {
        const anchor = element('a', '', label);
        anchor.href = href;
        return anchor;
      };
      items.append(phoneLink('Conversations', '/history'), ...workspaceLinks.map(([label, href]) => phoneLink(label, href)),
        phoneLink('Workspaces', '/workspace'), phoneLink('Settings', '/settings'));
      if (phone) {
        items.append(phoneLink(phone.label, phone.url));
      }
      items.addEventListener('click', event => {
        const target = event.target.closest('a');
        if (!target || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (target.getAttribute('href') === phone?.url) {
          window.location.assign(target.href);
          return;
        }
        if (setup) {
          closeMore();
          explainWorkspaceSetup(target.textContent);
          return;
        }
        if (target.pathname === window.location.pathname && target.search === window.location.search) {
          closeMore();
          return;
        }
        more.close();
        window.location.assign(target.href);
      });
      more.append(header, items);
      more.addEventListener('cancel', event => {
        event.preventDefault();
        closeMore();
      });
      nav.append(
        phoneTab(link('', '/dashboard'), 'Home', ['M3 10l9-7 9 7', 'M5 9v11h14V9', 'M10 20v-6h4v6']),
        phoneTab(button('', () => {
          if (!explainWorkspaceSetup('Search')) requestSearch();
        }), 'Search', ['M16 16l4 4', 'M18 11a7 7 0 1 1-14 0 7 7 0 1 1 14 0']),
        phoneTab(link('', '/notifications'), 'Inbox', ['M3 5h18v14H3z', 'M3 13h5l2 3h4l2-3h5']),
        phoneTab(button('', () => {
          moreHistory = Date.now();
          window.history.pushState({ ...window.history.state, onMore: moreHistory }, '');
          more.showModal();
        }), 'More', ['M4 6h16', 'M4 12h16', 'M4 18h16']),
      );
      nav.addEventListener('click', event => {
        const target = event.target.closest('a');
        if (target && explainWorkspaceSetup(target.getAttribute('aria-label'))) {
          event.preventDefault();
          event.stopPropagation();
        }
      }, true);
      host.append(nav);
      doc.body.append(more);
      if (mobile.matches && window.history.state?.onMore) {
        moreHistory = window.history.state.onMore;
        more.showModal();
      }
    }
    if (nav.parentElement !== host) host.append(nav);
    const active = path === '/dashboard' || path === '/chat' ? 'Home' :
      ['/notifications', '/mentions'].includes(path) ? 'Inbox' : 'More';
    for (const control of nav.children) {
      if (control.textContent === active) control.setAttribute('aria-current', 'page');
      else control.removeAttribute('aria-current');
    }
  }

  function phoneTab(control, label, lines) {
    iconControl(control, label, lines);
    control.append(element('span', '', label));
    return control;
  }

  function addIntro(stage, composer, name) {
    let intro = stage.querySelector('.on-intro');
    const description = desktop ? 'Ask a question about ' + name + ' or attach a file to add context.' : 'Ask Omnix about this workspace.';
    if (intro) {
      text(intro.querySelector('p'), description);
      return;
    }
    intro = element('section', 'on-intro');
    intro.dataset.omnixNative = '';
    const starters = desktop && composer ? desktop.starters(composer) : element('div', 'on-starters');
    if (!starters.childElementCount) starters.append(button('Review release readiness', draftReleaseReview),
      button('Find a decision', () => requestSearch('decision')));
    intro.append(element('h1', '', 'What are you working on?'),
      element('p', '', description), starters);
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
    if (recent?.dataset.titles === titles.join('\n') && recent.source === sidebar) return;
    if (recent) recent.remove();
    if (!titles.length) return;
    recent = element('section', 'on-recent');
    recent.source = sidebar;
    recent.dataset.titles = titles.join('\n');
    recent.append(element('h2', '', desktop ? 'Recent chats' : 'Recent conversations'));
    for (const title of titles) {
      recent.append(button(title, () => [...sidebar.querySelectorAll('button')].find(item => titleFor(item) === title)?.click()));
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

  const api = createApi();
  const desktop = createDesktop?.({ doc, element, button, link, iconControl, workspaceTrigger, workspaceName, workspaceLinks, requestSearch, api, writeInput });
  const syncTasks = createTasks({ doc, element, button, link, api, desktop: !!desktop });
  const nativeSearch = createSearch({ doc, element, button, link, api, workspaceName, desktop: !!desktop });
  const syncEvidence = evidence({ doc, element, button, mobile, desktop: !!desktop });
  const syncSettings = settings({ doc, element, button, link, workspaceName, api });
  let setup;
  let phoneNavigation;
  let moreHistory;
  let scheduled = false;
  let pendingSearch = '';
  let lastLocation = window.location.href;
  let navigationCount = 0;
  window.addEventListener('popstate', () => {
    const more = doc.querySelector('.on-phone-more');
    if (more && mobile.matches && window.history.state?.onMore === moreHistory && moreHistory) {
      if (!more.open) more.showModal();
    } else if (more?.open) more.close();
    lastLocation = window.location.href;
    navigationCount = Math.max(0, navigationCount - 1);
    queue();
  });
  function sync() {
    scheduled = false;
    if (lastLocation !== window.location.href) {
      if (doc.querySelector('.on-phone-more[open]')) doc.querySelector('.on-phone-more').close();
      navigationCount += 1;
      lastLocation = window.location.href;
    }
    const shell = doc.querySelector(selectors.shell);
    const path = window.location.pathname;
    const nextSetup = shell ? null : workspaceSetup();
    if (setup !== nextSetup) {
      setup?.removeAttribute('data-on-workspace-setup');
      setup = nextSetup;
      setup?.setAttribute('data-on-workspace-setup', '');
    }
    nativeSearch.sync(shell);
    if (!shell) {
      if (desktop) {
        doc.documentElement.removeAttribute('data-omnix-app');
        desktop.syncAuth();
      }
      syncTasks(null, '');
      syncSettings(null, '');
      if (setup && mobile.matches) {
        doc.documentElement.dataset.omnixApp = 'true';
        addPhoneNavigation(doc.body, path);
      } else {
        const more = doc.querySelector('.on-phone-more');
        if (more?.open) more.close();
        more?.remove();
        phoneNavigation?.remove();
        phoneNavigation = undefined;
      }
      return;
    }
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
      window.innerHeight - viewport.height > 120 &&
      doc.activeElement?.matches('textarea, input:not([type=checkbox]):not([type=radio]), [contenteditable=true]');
    shell.toggleAttribute('data-on-keyboard', keyboard);
    if (keyboard) shell.style.setProperty('--on-keyboard-height', viewport.height + 'px');
    else shell.style.removeProperty('--on-keyboard-height');
    const main = shell.querySelector('#main-content');
    syncSettings(main, path);
    syncTasks(main, path);
    const legacy = shell.classList.contains('omnix-app-bg');
    // The legacy shell is a block. Its full-height content column owns the mobile layout.
    addPhoneNavigation(legacy && main?.parentElement ? main.parentElement : shell, path);
    shell.toggleAttribute('data-on-legacy', legacy);
    const chat = shell.querySelector(selectors.chat);
    syncEvidence(chat);
    const isThread = path === '/chat' && new URLSearchParams(window.location.search).has('conversation');
    const page = path === '/chat' ? (isThread ? 'thread' : 'new') : path === '/history' ? 'conversations' : 'record';
    shell.dataset.onPage = page;
    // The existing app owns the world state. Presentation follows its controls and page.
    const name = workspaceName();
    const fullTitle = isThread ? chat?.querySelector(selectors.threadTitle)?.textContent?.trim() : undefined;
    const searching = desktop && nativeSearch.isOpen();
    const title = searching ? 'Search' : fullTitle || (page === 'thread' ? 'Conversation' : page === 'new' && mobile.matches ? name : path === '/chat' && desktop ? 'New chat' : pageNames[path] || (path.startsWith('/settings') ? 'Settings' : ''));
    const bar = addTopBar((legacy || desktop) && main?.parentElement ? main.parentElement : shell, page, title, name);
    desktop?.syncTop(shell, bar, path, searching);
    const sidebar = shell.querySelector(selectors.sidebar);
    if (sidebar) {
      if (desktop) desktop.syncRail(sidebar, path, searching);
      else addRail(sidebar);
    }
    const composer = path === '/chat' ? main?.querySelector(selectors.composer) : null;
    const old = legacy && composer ? legacyChat(composer, page) : {};
    const stage = chat?.querySelector(selectors.stage) || old.stage;
    const idle = old.idle ?? (!!stage?.querySelector(selectors.intro) && !chat.querySelector('[aria-label="Stop generating"]'));
    if (stage) stage.toggleAttribute('data-on-idle', idle);
    if (stage && idle) addIntro(stage, composer, name);
    const placeholder = desktop ? 'Ask about ' + name + '…' : 'Ask about this workspace…';
    if (composer && idle && composer.placeholder !== placeholder) composer.placeholder = placeholder;
    if (desktop && idle) desktop.syncComposer(composer);
    if (desktop && path === '/dashboard') desktop.syncHome(main);
    if (old.sidebar && !desktop) renderRecents(sidebar?.querySelector('.on-rail'), old.sidebar);
    const history = path === '/history' ? shell.querySelector(selectors.history) || main?.querySelector('section:has(h1)') : null;
    if (history) history.setAttribute('data-on-history', '');
    addHistoryControls(history);
    text(history?.querySelector('.on-workspace'), name);
    if (path === '/workspace' && !desktop) {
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
    if (doc.getElementById('omnix-app-native-ui')) return;
    if (desktop) doc.documentElement.dataset.onDesktop = '';
    const style = element('style');
    style.id = 'omnix-app-native-ui';
    style.textContent = css;
    doc.head.append(style);
    new MutationObserver(queue).observe(doc.body, {
      childList: true, subtree: true, characterData: true,
      ...(desktop ? { attributes: true, attributeFilter: ['disabled'] } : {}),
    });
    mobile.addEventListener('change', queue);
    doc.addEventListener('omnix:native-search-changed', queue);
    if (desktop) matchMedia('(max-width: 1050px)').addEventListener('change', queue);
    window.visualViewport?.addEventListener('resize', queue);
    doc.addEventListener('focusin', queue);
    doc.addEventListener('focusout', queue);
    queue();
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
}
