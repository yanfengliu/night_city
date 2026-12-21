// Rebuild tests require the sibling Simu library. The standalone tests are
// in follow.test.mjs and only read the models and scripts shipped to the viewer.
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { readFileSync, existsSync } from 'node:fs';
import { position } from '../../Simu/src/index.ts';
import { build, encode } from './commute.mjs';
import { legs, conflict } from './clearance.mjs';
import { sales } from './neighbours.mjs';
import { capture, clips } from './trace.mjs';

const model = build(),
  K = globalThis.Kasumi;

test('the checked in journeys match a fresh Simu day', () => {
  const output = readFileSync(new URL('../follow/day.js', import.meta.url), 'utf8');
  assert.equal(encode(model), output.replaceAll('\r\n', '\n'));
  assert.equal(model.leads.length, 3);
  assert.equal(model.leads.length + model.cast.length, 38);
  assert.deepEqual(K.day.orders, model.day.orders);
  assert.deepEqual(K.day.cycles, model.day.cycles);
  assert.deepEqual(K.day.rides, model.rides);
});

test('someone takes the till and the deck during breaks and at the change of shift', () => {
  const at = (name, t) => K.sample(K.byName.get(name), t);
  for (const [a, b, t] of [
    ['Mei', 'Yoshi', 40637],
    ['Mei', 'Yoshi', 55028],
    ['Ren', 'Mako', 74502],
  ]) {
    const p = at(a, t),
      q = at(b, t);
    assert.equal(p.pose, 'greet');
    assert.equal(q.pose, 'greet');
    const dx = q.x - p.x,
      dy = q.y - p.y;
    assert.ok(Math.hypot(dx, dy) < 2.6);
    assert.ok(-dx * Math.sin(p.yaw) + dy * Math.cos(p.yaw) > 0);
    assert.ok(-dx * Math.sin(q.yaw) + dy * Math.cos(q.yaw) < 0);
  }
  for (const t of [40652, 41720, 42435, 55039]) {
    assert.equal(at('Yoshi', t).pose, 'register');
    assert.notEqual(at('Mei', t).pose, 'register');
  }
  assert.equal(at('Mako', 69000).pose, 'mix');
  assert.equal(at('Ren', 69000).a.place, 'break');
  for (const name of ['Yuka', 'Kento', 'Mari']) {
    const a = K.byName.get('Ren').log.find((a) => a.title.includes(name));
    assert.equal(at(name, a.start + 3)?.pose, 'listen');
  }
});

test('positions agree with Simu by distance, including corners and subsecond times', () => {
  for (const source of [...model.leads, ...model.cast]) {
    const p = K.byName.get(source.id);
    for (const a of source.activities) {
      if (a.offstage) continue;
      for (const f of [0, 0.031, 0.25, 0.49, 0.69, 0.977]) {
        const t = a.start + (a.end - a.start) * f;
        const {
          xy: [x, y],
        } = position(a, t);
        const s = K.sample(p, t);
        assert.ok(Math.hypot(x - s.x, y - s.y) < 0.001, p.id + ' at ' + t);
      }
    }
  }
});

test('no two scheduled bodies share pavement at any instant', () => {
  const occupied = [];
  for (const p of K.all) {
    const path = legs({ id: p.id, activities: p.log });
    assert.equal(conflict(occupied, path, 0.55), null, p.id);
    occupied.push(...path);
  }
});

test('the pass check catches a crossing even when both frames at its ends are clear', () => {
  function pass(id, a, b) {
    return legs({ id, activities: [{ place: 'road', start: 0, end: 1, path: [a, b] }] });
  }
  const across = pass('a', [-1, 0], [1, 0]),
    through = pass('b', [0, -1], [0, 1]);
  assert.equal(conflict(across, through, 0.1).at, 0.5);
  assert.equal(conflict(across, through, 0.1, 0.6), null);
  assert.equal(conflict(across, pass('c', [-1, 0.6], [1, 0.6]), 0.55), null);
});

test('each sale has a customer at the counter and a bookseller on the other side', () => {
  for (const { at, id } of sales) {
    for (const t of [at, at + 18, at + 36.99]) {
      const a = K.sample(K.byName.get('Mei'), t),
        b = K.sample(K.byName.get(id), t);
      assert.equal(a.pose, 'register');
      assert.equal(b.pose, 'pay');
      assert.ok(a.y < 78.61 && b.y > 79.29 && Math.abs(a.x - b.x) < 0.5);
      assert.ok(Math.cos(a.yaw) > 0.9 && Math.cos(b.yaw) < -0.5);
    }
  }
});

const inspector = new URL('../../Simu/viewer/trace.mjs', import.meta.url);
test(
  'the optional Simu inspector accepts all four recordings and both counter turns',
  { skip: !existsSync(inspector) && 'Install the trace inspector in the sibling Simu checkout' },
  async () => {
    const api = await import(inspector);
    for (const clip of clips) {
      const run = capture(api, clip);
      const frame = api.inspect(run, api.timeOf(run.initial, run.hz));
      assert.ok(frame.actors.length > 0);
      assert.equal(frame.index, run.initial);
      if (clip.id !== 'supper') continue;
      assert.deepEqual(frame.stations[0], { name: 'Kome', queue: ['Ren'], busy: ['Tao'] });
      assert.deepEqual(frame.stations[1].busy, ['Mei', 'Ren']);
      const after = api.inspect(run, api.timeOf(run.initial + 17 * run.hz, run.hz));
      assert.deepEqual(after.stations[0].busy, ['Ren']);
    }
  },
);
