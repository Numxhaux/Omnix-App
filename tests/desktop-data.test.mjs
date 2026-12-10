import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../src-tauri/src/desktop_data.js', import.meta.url), 'utf8');
const desktopData = vm.runInNewContext(source + '\ndesktopData');
const data = desktopData({}, { date: value => value ?? '' });

const state = sort => ({ sort, tab: 'All tasks', workspace: { name: 'Engineering' } });
const task = (id, title, updated_at) => ({ id, title, status: 'planned', updated_at, created_at: updated_at });
const ids = result => result.rows.map(row => row.item.id);

test('Name A–Z keeps tied records in a stable order when the input is reversed', () => {
  const items = [task('3', 'Alpha', '2026-12-01'), task('1', 'Alpha', '2026-12-01'), task('2', 'Alpha', '2026-12-01')];
  assert.deepEqual(ids(data.records('/tasks', items, state('Name A–Z'))), ['1', '2', '3']);
  assert.deepEqual(ids(data.records('/tasks', [...items].reverse(), state('Name A–Z'))), ['1', '2', '3']);
});

test('Status breaks ties by name, then by id, regardless of input order', () => {
  const items = [task('2', 'Beta', '2026-12-01'), task('1', 'Alpha', '2026-12-01'), task('3', 'Alpha', '2026-12-01')];
  assert.deepEqual(ids(data.records('/tasks', items, state('Status'))), ['1', '3', '2']);
  assert.deepEqual(ids(data.records('/tasks', [...items].reverse(), state('Status'))), ['1', '3', '2']);
});

test('Newest first breaks timestamp ties by name, then by id, regardless of input order', () => {
  const items = [task('2', 'Beta', '2026-12-01'), task('3', 'Alpha', '2026-12-01'), task('1', 'Alpha', '2026-12-01')];
  assert.deepEqual(ids(data.records('/tasks', items, state('Newest first'))), ['1', '3', '2']);
  assert.deepEqual(ids(data.records('/tasks', [...items].reverse(), state('Newest first'))), ['1', '3', '2']);
});
