function nativeEvidence({ doc, element, button, mobile, desktop }) {
  let trigger;
  let excerpt;
  let panel;
  let stage;
  let sheetHistory;

  function clear(restoreFocus = false) {
    const previous = trigger;
    const current = panel;
    excerpt?.removeAttribute('data-on-inspected');
    trigger = excerpt = panel = undefined;
    stage?.removeAttribute('data-on-evidence-open');
    stage = undefined;
    if (current?.open) current.close();
    current?.remove();
    if (restoreFocus && previous?.isConnected) previous.focus();
  }

  function close(rememberRoute = false) {
    const dismissHistory = sheetHistory && history.state?.onEvidence === sheetHistory;
    sheetHistory = undefined;
    if (trigger?.getAttribute('aria-expanded') === 'true') trigger.click();
    clear(true);
    if (dismissHistory && !rememberRoute) history.back();
  }

  // The hosted message owns selection and permission-gated evidence.
  doc.addEventListener('click', event => {
    const control = event.target.closest?.('section[aria-label="Answer sources"] button[aria-controls]');
    if (control) trigger = control;
  }, true);
  mobile.addEventListener('change', () => {
    if (trigger?.getAttribute('aria-expanded') === 'true') close();
  });
  doc.addEventListener('keydown', event => {
    if (event.key === 'Escape' && panel?.tagName === 'ASIDE') {
      event.preventDefault();
      close();
    }
  });
  window.addEventListener('popstate', () => {
    if (sheetHistory && history.state?.onEvidence !== sheetHistory) close(true);
  });

  return function sync(chat) {
    if (!chat || !trigger?.isConnected || !chat.contains(trigger) ||
      trigger.getAttribute('aria-expanded') !== 'true') {
      if (panel) clear();
      return;
    }
    const visible = doc.getElementById(trigger.getAttribute('aria-controls'));
    if (!visible || visible === excerpt) return;
    const selected = trigger;
    if (panel) clear();
    trigger = selected;
    excerpt = visible;
    const source = trigger.parentElement;
    const title = trigger.querySelector('strong')?.textContent?.trim() || 'Source';
    panel = element(mobile.matches ? 'dialog' : 'aside', 'on-evidence');
    panel.setAttribute('aria-labelledby', 'on-evidence-title');
    panel.dataset.omnixNative = '';
    const heading = element('h2', '', desktop ? 'Sources' : 'Source evidence');
    heading.id = 'on-evidence-title';
    const header = element('header');
    header.append(heading, button('Close', () => close()));
    const details = desktop ? element('div', 'on-evidence-card') : panel;
    panel.append(header);
    details.append(element('h3', '', title), element('p', '', excerpt.textContent));
    const originalLink = source?.querySelector('a[href]');
    if (originalLink) {
      const original = element('a', 'on-settings-action', 'Open source');
      original.href = originalLink.href;
      original.target = '_blank';
      original.rel = 'noopener noreferrer';
      details.append(original);
    }
    if (desktop) {
      const tabs = element('div', 'on-search-tabs');
      const items = element('div', 'on-evidence-list');
      tabs.setAttribute('role', 'group');
      tabs.setAttribute('aria-label', 'Source view');
      const summary = button('Evidence', () => select(false));
      const all = button('All sources', () => select(true));
      function select(showAll) {
        summary.setAttribute('aria-pressed', String(!showAll));
        all.setAttribute('aria-pressed', String(showAll));
        details.hidden = showAll;
        items.hidden = !showAll;
      }
      tabs.append(summary, all);
      const currentSources = selected.closest('[aria-label="Answer sources"]');
      for (const entry of currentSources?.querySelectorAll('button[aria-controls]') || []) {
        const label = entry.querySelector('strong')?.textContent.trim() || 'Source';
        const item = button(label, () => {
          if (entry === selected) select(false);
          else entry.click();
        });
        item.setAttribute('aria-current', entry === selected ? 'true' : 'false');
        items.append(item);
      }
      select(false);
      panel.append(tabs, details, items);
    }
    stage = chat;
    stage.dataset.onEvidenceOpen = '';
    excerpt.dataset.onInspected = '';
    stage.append(panel);
    if (mobile.matches) {
      sheetHistory = Date.now();
      history.pushState({ ...history.state, onEvidence: sheetHistory }, '');
      panel.addEventListener('cancel', event => {
        event.preventDefault();
        close();
      });
      panel.showModal();
    }
  };
}
