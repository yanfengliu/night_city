// Runs even in a viewer-only checkout without Blender, the PNG masters or a Simu checkout.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url));
const day = JSON.parse(read('day.js').toString().trim().slice('const COURT = '.length, -1));
const frame = JSON.parse(read('snapshot.json'));
const active = ({ start, end }) => start <= day.shutter && day.shutter < end;

test('the offline map and the saved instant agree on people, tickets, stock and loads', () => {
  assert.equal(day.shutter, frame.at);
  const here = new Map();
  for (const { id, log } of day.actors) {
    for (const event of log) {
      const { action, start, end, points } = event;
      assert.equal(points.length, action === 'walk' ? end - start : 1);
      if (!active(event)) continue;
      assert.ok(!here.has(id));
      here.set(id, event);
    }
  }
  assert.equal(here.size, frame.actors.length);
  for (const actor of frame.actors) {
    const event = here.get(actor.id);
    for (const key of ['place', 'action', 'start', 'end']) assert.equal(event[key], actor[key]);
    const point = event.points[event.action === 'walk' ? frame.at - event.start : 0];
    assert.ok(point.every((x, i) => Math.abs(x - actor.xy[i]) <= 0.00051));
  }
  const { number, customer, cook } = day.orders.find(active);
  assert.deepEqual({ number, customer, cook }, frame.order);
  assert.equal(day.orders.filter((o) => o.end <= frame.at).at(-1).remaining, frame.stock);
  assert.deepEqual(day.cycles.filter(active), frame.loads);
});

test('the offline viewer ships five compact stills', () => {
  const html = read('../Supper.html').toString();
  assert.match(html, /src="sim\/day\.js"[\s\S]+src="sim\/view\.js"/);
  for (let i = 29; i <= 33; i++) {
    const still = read('../renders/supper/' + i + '.webp');
    assert.equal(still.toString('ascii', 0, 4), 'RIFF');
    assert.equal(still.toString('ascii', 8, 12), 'WEBP');
    assert.equal(still.readUInt32LE(4) + 8, still.length);
    assert.ok(still.length < 512 * 1024);
  }
});
