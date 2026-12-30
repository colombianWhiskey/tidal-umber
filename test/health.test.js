import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { isParked, loadHealth, recordBoard, saveHealth } from '../sweep/health.js';

const DAY = 24 * 3600 * 1000;

test('the second miss in a row parks: not_found 7 days, empty 3, and parking expires', () => {
  const h = {};
  for (const now of [0, DAY]) {
    assert.equal(isParked(h, 'a', now), false);
    assert.equal(isParked(h, 'b', now), false);
    recordBoard(h, 'a', 'not_found', now);
    recordBoard(h, 'b', 'empty', now);
  }
  assert.equal(h.a, 8 * DAY);
  assert.equal(h.b, 4 * DAY);
  assert.equal(isParked(h, 'a', 8 * DAY - 1), true);
  assert.equal(isParked(h, 'a', 8 * DAY), false);
  assert.equal(isParked(h, 'zzz', 0), false);
});

test('one miss between good nights never parks; a dead board parks again at once', () => {
  const h = {};
  for (const [night, outcome] of ['not_found', 'ok', 'empty', 'ok', 'not_found'].entries()) {
    recordBoard(h, 'live', outcome, night * DAY);
    assert.equal(isParked(h, 'live', (night + 1) * DAY), false);
  }
  h.dead = 7 * DAY;
  recordBoard(h, 'dead', 'not_found', 7 * DAY);
  assert.equal(isParked(h, 'dead', 8 * DAY), true);
});

test('ok clears; failures leave the entry alone', () => {
  const h = { a: 5 };
  for (const o of ['rate_limited', 'server', 'timeout', 'network', 'parse', 'http']) {
    recordBoard(h, 'a', o, 100);
    recordBoard(h, 'new', o, 100);
  }
  assert.deepEqual(h, { a: 5 });
  recordBoard(h, 'a', 'ok', 100);
  assert.deepEqual(h, {});
});

test('missing or corrupt file gives {}; save/load round trips', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'health-'));
  const file = path.join(dir, 'sub', 'health.json');
  assert.deepEqual(loadHealth(file), {});
  saveHealth(file, { 'lever:x': 9 });
  assert.deepEqual(loadHealth(file), { 'lever:x': 9 });
  fs.writeFileSync(file, '{oops');
  assert.deepEqual(loadHealth(file), {});
});
