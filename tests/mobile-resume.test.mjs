import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../src-tauri/src/mobile_resume.js', import.meta.url), 'utf8');
const mobileResume = vm.runInNewContext('(' + source.trim() + ')');

function memoryStorage() {
  const values = new Map();
  return {
    get length() { return values.size; },
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
    key: index => [...values.keys()][index],
  };
}

test('drafts are isolated by account, workspace and route', () => {
  const resume = mobileResume(memoryStorage());
  resume.saveDraft('alex', 'engineering', '/chat', 'Check the rollout');
  resume.saveDraft('alex', 'engineering', '/chat?conversation=42', 'Follow up');
  resume.saveDraft('sam', 'engineering', '/chat', 'Sam’s draft');
  assert.equal(resume.draft('alex', 'engineering', '/chat'), 'Check the rollout');
  assert.equal(resume.draft('alex', 'engineering', '/chat?conversation=42'), 'Follow up');
  assert.equal(resume.draft('alex', 'product', '/chat'), undefined);

  resume.saveDraft('alex', 'engineering', '/chat', '');
  assert.equal(resume.draft('alex', 'engineering', '/chat'), undefined);
  resume.clear('alex');
  assert.equal(resume.draft('alex', 'engineering', '/chat?conversation=42'), undefined);
  assert.equal(resume.draft('sam', 'engineering', '/chat'), 'Sam’s draft');
});

test('saved pages discard expired entries and cap the number of retained views', () => {
  const resume = mobileResume(memoryStorage());
  resume.savePage('alex', 'engineering', '/expired', { updated: 0 });
  for (let index = 0; index < 10; index++) {
    resume.savePage('alex', 'engineering', '/page-' + index, { updated: Date.now() });
  }
  const pages = resume.read('alex', 'engineering').pages;
  assert.deepEqual(Object.keys(pages), Array.from({ length: 8 }, (_, index) => '/page-' + (index + 2)));
  assert.equal(resume.fresh(pages['/page-9']), true);
});
