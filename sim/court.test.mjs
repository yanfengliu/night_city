import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { clock, floor, simulate, snapshot, shutter, replay } from './court.mjs';
import { DAY, sample } from '../../Simu/src/index.ts';

const day = simulate();
test('repeatable day and current Blender input', () => {
  assert.deepEqual(simulate(), day);
  assert.equal(
    replay(day),
    readFileSync(new URL('./day.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n'),
  );
  const frame = snapshot(day);
  assert.deepEqual(frame, JSON.parse(readFileSync(new URL('./snapshot.json', import.meta.url), 'utf8')));
  assert.equal(frame.at, clock(23, 41));
  assert.equal(frame.actors.length, 10);
  assert.deepEqual(frame.order, { number: 7, customer: 'Tao', cook: 'Nao' });
  assert.equal(frame.actors.find((a) => a.id === 'Ren').action, 'queue');
  assert.equal(frame.stock, 8);
  assert.deepEqual(
    frame.loads.map((l) => [l.owner, Math.ceil((l.end - shutter) / 60)]),
    [
      ['Mei', 19],
      ['Ren', 30],
    ],
  );
});

test('activity boundaries match, every walk is on the street or inside an open room', () => {
  const grid = floor();
  for (const j of day.people) {
    const log = j.activities;
    for (const [i, a] of log.entries()) {
      assert.ok(a.end > a.start);
      if (i) {
        assert.equal(a.start, log[i - 1].end);
        assert.deepEqual(a.path[0], log[i - 1].path.at(-1));
      }
      for (const [k, v] of a.path.entries()) {
        assert.ok(grid.cellAt(...v) >= 0);
        if (k) assert.ok(grid.alongFloor(...a.path[k - 1], ...v), j.id);
      }
    }
  }
  assert.equal(day.people.length, 16);
  assert.ok(day.people.every((j) => j.activities[0].start >= clock(7) && j.now <= clock(25, 20)));
  assert.ok(day.people.some((j) => j.now > DAY));
  assert.equal(sample(day.people, clock(26)).actors.length, 0);
});

test('no two people occupy the same spot over the day, sampled at 4 Hz', () => {
  for (let t = clock(6); t < clock(26); t += 0.25) {
    const { actors } = sample(day.people, t);
    for (const [i, a] of actors.entries())
      for (const b of actors.slice(i + 1)) {
        const gap = Math.hypot(a.xy[0] - b.xy[0], a.xy[1] - b.xy[1]);
        assert.ok(gap >= 0.55, [a.id, b.id, t, gap].join(' '));
      }
  }
});

test('each order has one cook, the queue survives handover, a sale consumes one box', () => {
  const { orders, shifts } = day;
  assert.equal(orders.length, 9);
  for (const [i, o] of orders.entries()) {
    if (i) assert.ok(orders[i - 1].end <= o.called);
    assert.ok(
      shifts.some((a) => a.id === o.cook && a.start <= o.called && o.called < a.lastCall && o.end <= a.end),
    );
    assert.ok(o.called < o.start && o.start < o.end);
    assert.equal(o.remaining, 13 - i);
    const guest = day.people.find((p) => p.id === o.customer);
    assert.ok(guest.activities.some((a) => a.place === 'till' && a.start === o.start && a.end === o.end));
  }
  assert.equal(orders[3].cook, 'Nao');
  assert.ok(orders[3].waited > 0);
  assert.equal(orders[7].called, orders[6].end);
  assert.equal(orders[7].waited, 28);
});

test('staff and customers coordinate across the day', () => {
  const find = (id, what) => day.people.find((p) => p.id === id).activities.find((a) => a.action === what);
  const call = find('Jun', 'call Hana Flowers'),
    reply = find('Yui', 'take Jun’s order');
  assert.deepEqual([call.start, call.end], [reply.start, reply.end]);
  assert.ok(find('Yui', 'reserve stems for Jun').end <= find('Yui', 'meal break').start);
  const sale = find('Jun', 'collect bouquet');
  assert.ok(
    day.people
      .find((p) => p.id === 'Yui')
      .activities.some((a) => a.action === 'staff Hana' && a.start <= sale.start && a.end >= sale.end),
  );
  assert.ok(find('Riku', 'check platform').end === clock(23, 44));
  assert.ok(find('Tao', 'pack delivery').start > day.orders[6].end);
  assert.ok(find('Nao', 'handover').start < day.shifts[0].end);
  assert.ok(find('Nao', 'wash pans').start >= day.shifts[1].end);
});

test('each active wash belongs to the person who loads and unloads it', () => {
  assert.equal(new Set(day.cycles.map((c) => c.drum)).size, 2);
  for (const c of day.cycles) {
    const person = day.people.find((p) => p.id === c.owner);
    assert.ok(
      person.activities.some((a) => a.place === c.drum && a.action === 'load wash' && a.end === c.start),
    );
    assert.ok(
      person.activities.some((a) => a.place === c.drum && a.action === 'empty wash' && a.start === c.end),
    );
    assert.ok(!snapshot(day, c.end).loads.includes(c));
  }
});
