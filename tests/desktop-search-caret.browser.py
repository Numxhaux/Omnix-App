"""Optional Search keyboard regression in Chromium, with no live backend.

Run from the repository with Python Playwright installed:
    python -m playwright install chromium
    python tests/desktop-search-caret.browser.py
Set TEST_CHROMIUM to use a local Chromium binary.
"""
import json
import os
from pathlib import Path
import sys

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1] / "src-tauri" / "src"
fixture = r"""
const account = {user: 'fixture-user', workspace: 'fixture-ws',
                 profile: {display_name: 'Synthetic reviewer'}};
const held = {};
window.fixture = {
  waiting: [], requests: [],
  send(key) {
    const fixtures = {
      history: [{id: 'synthetic-recent', workspace_id: account.workspace, title: 'Synthetic sidebar conversation'}],
      unread: {unread_count: 2},
    };
    held[key](fixtures[key]);
  },
};
function createSyntheticTransport() {
  return {
    context: () => account,
    async get(url) {
      window.fixture.requests.push(url);
      if (url === '/profile') return account.profile;
      if (url === '/workspaces/hierarchy') return [{id: account.workspace, name: 'Synthetic'}];
      if (url.startsWith('/workspaces/fixture-ws/search?')) return [];
      const key = {
        '/conversations': 'history',
        '/workspaces/fixture-ws/mentions/unread-count': 'unread',
      }[url];
      if (!key) throw new Error('Unexpected synthetic read: ' + url);
      return new Promise(resolve => {
        held[key] = resolve;
        window.fixture.waiting.push(key);
      });
    },
  };
}
"""

def html(renderer):
    files = ["desktop_icons.js", "desktop_views.js",
             "desktop_settings_view.js", "desktop_data.js"]
    asset_text = "\n".join((root / name).read_text() for name in files)
    ui = Path(renderer).read_text()
    css = json.dumps((root / "desktop_ui.css").read_text())
    return ('<!doctype html><html lang="en"><meta charset="utf-8"><body><script>'
            + asset_text + "\n" + ui + "\n" + fixture
            + "\ninstallOmnixDesktop(" + css + ", icons, desktopViews, desktopSettingsView,"
            + " desktopData, createSyntheticTransport, () => {}, '', 'linux', '', undefined,"
            + " '1.0.0');</script></body></html>")

def snap(page):
    return page.evaluate("""() => {
      const root = document.querySelector('#omnix-desktop').shadowRoot;
      const q = root.getElementById('search');
      const state = {value: q?.value ?? null, start: q?.selectionStart ?? null,
        end: q?.selectionEnd ?? null, direction: q?.selectionDirection ?? null,
        focused: q != null && root.activeElement === q, replaced: q !== window.searchBefore};
      return state;
    }""")

def run_case(browser, renderer, case, imagine=None):
    page = browser.new_page(viewport={"width": 1050, "height": 700})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    fixture_html = html(renderer)
    origin = "https://www.omni-x.co.in/search"
    def intercept(route):
        if route.request.url == origin and route.request.is_navigation_request():
            route.fulfill(status=200, content_type="text/html; charset=utf-8", body=fixture_html)
        else:
            route.abort()
    page.route("**/*", intercept)
    try:
        page.goto(origin, wait_until="domcontentloaded")
        page.wait_for_function("window.fixture?.waiting.length === 2")
        search = page.get_by_role("searchbox", name="Search workspace", exact=True)
        expect(search).to_be_visible()
        search.focus()
        page.keyboard.type("alpha beta gamma")
        page.keyboard.press("Home")
        for _ in range(6):
            page.keyboard.press("ArrowRight")
        page.keyboard.type("X")
        if case == "backward":
            page.keyboard.press("End")
            for _ in range(6):
                page.keyboard.press("ArrowLeft")
            for _ in range(3):
                page.keyboard.press("Shift+ArrowLeft")
        elif case == "forward":
            page.keyboard.press("ArrowRight")
            for _ in range(3):
                page.keyboard.press("Shift+ArrowRight")
        page.evaluate("window.searchBefore = document.querySelector('#omnix-desktop').shadowRoot.getElementById('search')")
        before = snap(page)
        assert before["value"] == "alpha Xbeta gamma" and before["focused"], before
        selected = case in ("forward", "backward")
        expected = (8, 11, case) if selected else (7, 7, before["direction"])
        assert (before["start"], before["end"], before["direction"]) == expected, before
        assert page.evaluate("window.searchBefore.isConnected")
        if case == "unfocused":
            search.blur()
        elif case == "route-away":
            page.get_by_role("button", name="Settings", exact=True).click()
            expect(search).to_have_count(0)
        if imagine and case in ("caret", "backward"):
            page.screenshot(path=f"{imagine}-{case}-prior.png")
        page.evaluate("window.fixture.send('history')")
        # Both reads gate the update; the history response alone must not redraw.
        assert page.get_by_text("Synthetic sidebar conversation", exact=True).count() == 0
        page.evaluate("window.fixture.send('unread')")
        expect(page.get_by_text("Synthetic sidebar conversation", exact=True)).to_be_visible()
        after = snap(page)
        assert after["replaced"], after
        if imagine and case in ("caret", "backward"):
            page.screenshot(path=f"{imagine}-{case}-refresh.png")
        if case == "route-away":
            assert after["value"] is None and not after["focused"], after
            next_value = None
            preserved = True
        elif case == "unfocused":
            assert after["value"] == before["value"] and not after["focused"], after
            next_value = None
            preserved = True
        else:
            assert after["focused"] and after["value"] == before["value"], after
            page.keyboard.type("Z")
            next_value = snap(page)["value"]
            next_expected = "alpha XbZ gamma" if selected else "alpha XZbeta gamma"
            preserved = ((after["start"], after["end"], after["direction"]) == expected
                         and next_value == next_expected)
        assert not errors, errors
        return {"case": case, "before": before, "after": after,
                "next": next_value, "preserved": preserved}
    finally:
        page.close()

if __name__ == "__main__":
    renderer, expected = (sys.argv[1:3] if len(sys.argv) >= 3
                          else (root / "desktop_ui.js", "patched"))
    label = sys.argv[3] if len(sys.argv) >= 4 else None
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("TEST_CHROMIUM"),
                                     args=["--disable-dev-shm-usage", "--disable-background-networking"])
        try:
            out = [run_case(browser, renderer, case, label)
                   for case in ("caret", "forward", "backward", "unfocused", "route-away")]
            print(json.dumps({"browser": browser.version, "cases": out}, indent=2))
            assert [c["preserved"] for c in out] == ([False]*3 + [True]*2 if expected == "baseline" else [True]*5)
        finally:
            browser.close()
