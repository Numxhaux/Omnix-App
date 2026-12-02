const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const url = process.env.OMNIX_URL || 'http://127.0.0.1:4173';
const screenshotDir = process.env.OMNIX_SCREENSHOTS;
const promptText = 'Keep this release draft for later.';
const id = 'Release readiness';
const menu = page => page.getByRole('button', { name:'Menu', exact:true });
const back = page => page.getByRole('button', { name:'Back', exact:true }).click();
const button = (page, name) => page.getByRole('button', { name, exact:true });
const heading = (page, name) => page.getByRole('heading', { name, exact:true }).waitFor();
const row = (page, name) => page.getByRole('button', { name }).first();
const draft = page => page.getByRole('textbox', { name:'Message' });
const scenario = async (page, name) => {
  await button(page, 'Prototype scenarios').click();
  await row(page, name).click();
};
const workspace = async (page, trigger, name) => {
  await row(page, trigger).click();
  await row(page.getByRole('dialog'), name).click();
};

async function screenshot(page, name) {
  if (screenshotDir) await page.screenshot({ path: screenshotDir + '/' + name + '.png', animations:'disabled' });
}

async function ensureFocus(locator) {
  await locator.waitFor();
  assert.equal(await locator.evaluate(el => el === document.activeElement), true);
}

async function flow(browser, mobile) {
  const context = await browser.newContext({
    viewport: mobile ? { width:390, height:844 } : { width:1366, height:768 },
    isMobile: mobile, hasTouch: mobile, permissions:['clipboard-read', 'clipboard-write'],
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  const nav = name => button(mobile ? page.getByRole('navigation', { name:'Workspace navigation' }) : page.getByRole('complementary').first(), name);
  await page.goto(url);
  await heading(page, 'What are we working on?');
  assert.equal(await draft(page).inputValue(), '');
  assert.equal(await button(page, 'Send').isEnabled(), false);
  await page.evaluate(() => document.fonts.ready);
  await screenshot(page, mobile ? 'phone-home' : 'laptop-home');

  if (mobile) await menu(page).click();
  else await nav('Conversations').click();
  await heading(page, 'Conversations');
  await row(page.getByRole('main'), /^Release readiness/).click();
  await heading(page, id);
  await draft(page).fill(promptText);
  if (mobile) {
    await page.setViewportSize({ width:390, height:430 });
    await draft(page).focus();
    await draft(page).waitFor({ state:'visible' });
    await page.waitForFunction(() => document.querySelector('.send').getBoundingClientRect().bottom <= visualViewport.height);
    await page.setViewportSize({ width:390, height:844 });
  }
  const cite = button(page, 'Open decision');
  await cite.scrollIntoViewIfNeeded();
  const scroll = page.getByRole('region', { name:'Conversation transcript' });
  const previousScroll = await scroll.evaluate(el => el.scrollTop);
  assert.ok(previousScroll > 0);
  await cite.click();
  await heading(page, 'Require local approval');
  assert.equal(await draft(page).isVisible(), !mobile);
  await screenshot(page, mobile ? 'phone-decision' : 'laptop-inspector');
  await row(page, /^Review setup instructions/).click();
  await heading(page, 'Review setup instructions');
  await back(page);
  await heading(page, 'Require local approval');
  await ensureFocus(row(page, /^Review setup instructions/));
  await back(page);
  await heading(page, id);
  await ensureFocus(cite);
  assert.equal(await draft(page).inputValue(), promptText);
  assert.equal(await scroll.evaluate(el => el.scrollTop), previousScroll);
  await cite.click();
  await button(page, 'Open full record').click();
  await page.getByRole('heading', { name:'Rationale', exact:true }).waitFor();
  await back(page);
  await ensureFocus(button(page, 'Open full record'));
  if (mobile) await page.keyboard.press('Escape');
  else await button(page, 'Close inspector').click();
  await heading(page, id);
  await ensureFocus(cite);

  await button(page, 'Copy response').click();
  await page.getByText('Response copied', { exact:true }).waitFor();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /v0\.9\.4/);

  if (mobile) await back(page);
  await nav('New conversation').click();
  await row(page, /^Review release readiness/).click();
  assert.match(await draft(page).inputValue(), /v0\.9\.4/);
  await ensureFocus(draft(page));
  await draft(page).fill('Draft release assessment for staging');
  await button(page, 'Attach files').click();
  await page.keyboard.press('Escape');
  await ensureFocus(button(page, 'Attach files'));
  await button(page, 'Attach files').click();
  await button(page.getByRole('dialog'), 'Close').click();
  await ensureFocus(button(page, 'Attach files'));
  await button(page, 'Attach files').click();
  const chooserPromise = page.waitForEvent('filechooser');
  await row(page, /^Choose files/).click();
  await (await chooserPromise).setFiles({ name: 'review.txt', mimeType:'text/plain', buffer:Buffer.from('Fixture') });
  await page.getByRole('progressbar', { name:'Upload progress' }).waitFor();
  await button(page, 'Remove review.txt').click();
  await button(page, 'Attach files').click();
  await row(page, /^Add setup notes/).click();
  await page.getByText('Upload failed').waitFor();
  assert.equal(await button(page, 'Send').isEnabled(), false);
  await button(page, 'Retry upload').click();
  await page.getByRole('progressbar', { name:'Upload progress' }).waitFor({ state:'hidden' });
  assert.equal(await button(page, 'Send').isEnabled(), true);
  await button(page, 'Remove cli-setup-notes.pdf').click();
  await button(page, 'Attach files').click();
  await row(page, /^Add rollout checklist/).click();
  await page.getByRole('progressbar', { name:'Upload progress' }).waitFor({ state:'hidden' });

  await scenario(page, /^Offline/);
  await button(page, 'Send').click();
  await page.getByText('You’re offline. Reconnect and retry.').waitFor();
  assert.equal(await draft(page).inputValue(), 'Draft release assessment for staging');
  await scenario(page, /^Fail next send/);
  await button(page, 'Retry send').click();
  await page.getByText('Message couldn’t be sent. Your draft is still here.').waitFor();
  assert.equal(await draft(page).inputValue(), 'Draft release assessment for staging');
  await button(page, 'Retry send').click();
  await button(page, 'Stop').waitFor();
  await page.getByText(/^Staging is ready/).waitFor();
  const partial = await page.locator('.response').textContent();
  assert.ok(partial.length > 0);
  await button(page, 'Stop').click();
  await page.getByText('Response stopped').waitFor();
  assert.ok((await page.locator('.response').textContent()).startsWith(partial));
  await button(page, 'Retry response').click();
  await button(page, 'Stop').waitFor({ state:'hidden' });
  assert.equal(await page.locator('.prompt').count(), 1);
  assert.match(await page.locator('.prompt').textContent(), /Draft release assessment for staging/);
  await button(page, 'Open decision').waitFor();

  if (mobile) {
    await back(page);
    await back(page);
  }
  await nav('New conversation').click();
  await row(page, /^Find a decision/).click();
  await heading(page, 'Search');
  assert.equal(await button(page, 'Records').getAttribute('aria-pressed'), 'true');
  const query = page.getByRole('searchbox', { name:'Search workspace' });
  await query.fill('approval');
  await row(page, /^Require local approval/).click();
  await heading(page, 'Require local approval');
  await back(page);
  assert.equal(await query.inputValue(), 'approval');
  await ensureFocus(row(page, /^Require local approval/));
  for (const [filter, sample] of [['Sources', /^CLI approval setup/], ['Conversations', /^Release readiness/], ['All', /^Require local approval/]]) {
    await page.getByRole('group', { name:'Search filters' }).getByRole('button', { name:filter, exact:true }).click();
    await row(page, sample).waitFor();
  }
  await button(page, 'Sources').click();
  await row(page, /^CLI approval setup/).click();
  await heading(page, 'CLI approval setup');
  await back(page);
  assert.equal(await query.inputValue(), 'approval');
  await page.getByRole('group', { name:'Search filters' }).getByRole('button', { name:'Conversations' }).click();
  await row(page.getByRole('main'), /^Release readiness/).click();
  await heading(page, id);
  assert.equal(await draft(page).inputValue(), promptText);
  await back(page);
  await query.fill('unknown phrase xyzy');
  await heading(page, 'No matching results');
  await query.fill('approval');

  if (mobile) { await back(page); await back(page); }
  await nav('Inbox').click();
  await heading(page, 'Inbox');
  await button(page, 'Unread').click();
  await row(page, /^Maya Chen mentioned you/).click();
  await heading(page, 'Require local approval');
  await back(page);
  assert.equal(await row(page, /^Maya Chen mentioned you/).count(), 0);
  await button(page, 'Mentions').click();
  await row(page, /^Maya Chen mentioned you/).waitFor();
  await button(page, 'All').click();
  if (mobile) await back(page);

  await nav('Workspace').click();
  await heading(page, 'Atlas Studio');
  for (const [section, item] of [
    ['Tasks', 'Review setup instructions'], ['Initiatives', 'v0.9.4 release'], ['Sources', 'v0.9.4 rollout checklist'],
    ['Team', 'Maya Chen'], ['GitHub issues', 'Verify production approval prompt'],
  ]) {
    await row(page, new RegExp('^' + section)).click();
    await heading(page, section);
    await row(page, new RegExp('^' + item)).click();
    await heading(page, item);
    await back(page);
    await back(page);
    await heading(page, 'Atlas Studio');
  }
  await row(page, /^Decisions/).click();
  await heading(page, 'Decisions');
  await button(page, 'Accepted').click();
  await row(page, /^Require local approval/).waitFor();
  await button(page, 'Proposed').click();
  assert.equal(await row(page, /^Require local approval/).count(), 0);
  await button(page, 'Archived').click();
  await row(page, /^Manual index refresh/).waitFor();
  await button(page, 'New decision').click();
  await button(page, 'Cancel').click();
  await heading(page, 'Decisions');
  await button(page, 'New decision').click();
  await page.getByLabel('Title', { exact:true }).fill('Keep rollout on staging');
  await page.getByLabel('Summary', { exact:true }).fill('Production remains on hold until the approval walkthrough finishes.');
  await page.getByLabel('Status', { exact:true }).selectOption('Accepted');
  await button(page, 'Create decision').click();
  await heading(page, 'Keep rollout on staging');
  await back(page);
  assert.equal(await button(page, 'Accepted').getAttribute('aria-pressed'), 'true');
  await row(page, /^Keep rollout on staging/).waitFor();
  await back(page);

  await workspace(page, /^Switch workspace/, /^Harbor Labs/);
  await heading(page, 'Harbor Labs');
  await row(page, /^Decisions/).click();
  await row(page, /^Limit pilot to three partners/).waitFor();
  assert.equal(await row(page, /^Require local approval/).count(), 0);
  await back(page);
  if (mobile) await menu(page).click();
  await nav('New conversation').click();
  await heading(page, 'What are we working on?');
  await draft(page).fill('Harbor-only draft');
  if (mobile) {
    await back(page);
    await row(page.getByRole('main'), /^Pilot review/).waitFor();
    await workspace(page, /^Harbor Labs/, /^Atlas Studio/);
    await heading(page, 'Conversations');
    await row(page.getByRole('main'), /^Release readiness/).click();
    assert.equal(await draft(page).inputValue(), promptText);
    await back(page);
    await nav('Search').click();
    assert.equal(await query.inputValue(), 'approval');
  }
  if (!mobile) {
    await nav('Conversations').click();
    await row(page.getByRole('main'), /^Pilot review/).waitFor();
    await workspace(page, /^Harbor Labs/, /^Atlas Studio/);
    await row(page.getByRole('complementary').first(), /^Release readiness/).click();
    assert.equal(await draft(page).inputValue(), promptText);
    await nav('Search').click();
    assert.equal(await query.inputValue(), 'approval');
    assert.equal(await page.getByRole('group', { name:'Search filters' }).getByRole('button', { name:'Conversations' }).getAttribute('aria-pressed'), 'true');
  }
  await scenario(page, /^Lost workspace access/);
  await heading(page, 'Workspace access removed');
  assert.equal(await draft(page).count(), 0);
  await workspace(page, /^Switch workspace/, /^Atlas Studio/);
  await heading(page, 'What are we working on?');

  if (mobile) {
    // The switch creates a new root for this workspace, so use the mobile menu from that root.
    await menu(page).click();
  }
  await nav('Settings').click();
  await heading(page, 'Settings');
  for (const [setting, disabled] of [['Account', 'Edit profile'], ['Notifications', 'Enable push'], ['Security', 'Manage sessions'], ['CLI Devices','Link device']]) {
    await row(page, new RegExp('^' + setting)).click();
    await heading(page, setting);
    assert.equal(await button(page, disabled).isEnabled(), false);
    if (setting === 'Notifications') {
      await page.getByRole('switch', { name:/Mentions/ }).uncheck();
      await page.getByRole('switch', { name:/Workspace updates/ }).uncheck();
    }
    await back(page);
  }
  await row(page, /^Appearance/).click();
  await page.getByRole('combobox').selectOption('dark');
  await page.getByRole('switch', { name:/Larger text/ }).check();
  await page.getByRole('switch', { name:/Reduce Motion/ }).check();
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  assert.equal(await page.locator('html').getAttribute('data-large'), 'true');
  assert.equal(await page.locator('html').getAttribute('data-reduce'), 'true');
  assert.ok(await page.locator('#toast').evaluate(el => getComputedStyle(el).transitionDuration.split(',').every(value => parseFloat(value) === 0)));
  if (mobile) {
    await page.setViewportSize({ width:320, height:640 });
    const overlap = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > innerWidth,
      smallControls: [...document.querySelectorAll('button:not([disabled]), [role="switch"]')].filter(el => {
        const bounds = el.getBoundingClientRect();
        return bounds.width && (bounds.width < 44 || bounds.height < 44);
      }).map(el => el.getAttribute('aria-label') || el.textContent.trim()),
    }));
    assert.deepEqual(overlap, { overflow:false, smallControls:[] });
  }
  await scenario(page, /^Online/);
  await page.getByText('Online scenario enabled', { exact:true }).waitFor();
  await page.reload();
  await heading(page, 'What are we working on?');
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  assert.deepEqual(errors, []);
  await context.close();
  console.log((mobile ? 'Phone 390×844 + 320px reflow' : 'Laptop 1366×768') + ' passed');
}

(async () => {
  const browser = await chromium.launch({ headless:true, channel:'chrome' });
  try {
    for (const mobile of [false, true]) await flow(browser, mobile);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
