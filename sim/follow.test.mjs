import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { readFileSync, statSync } from 'node:fs';
import { scene } from './scene.mjs';
import { obstacles } from './visibility.mjs';

const sc = await scene();
const { K, meshes } = sc;
const close = (a, b, tolerance = 1e-6) => assert.ok(Math.abs(a - b) < tolerance, a + ' vs ' + b);

test('the walking viewer and its model scripts work from a local checkout', () => {
  const html = readFileSync(new URL('../Follow.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /\b(?:src|href)="(?:https?:|\/\/|file:)/);
  const files = Array.from(html.matchAll(/(?:src|href)="(follow\/[^"]+)"/g), (m) => m[1]);
  assert.equal(files.length, new Set(files).size);
  for (const path of files) {
    const size = statSync(new URL('../' + path, import.meta.url)).size;
    assert.ok(size > 0 && size <= 524288, path);
  }
  assert.equal(K.all.length, K.byName.size);
  assert.ok(meshes.size >= 300);
  for (const [key, mesh] of meshes) {
    assert.equal(mesh.v.length % 13, 0, key);
    assert.ok(mesh.v.every(Number.isFinite), key);
    assert.ok(mesh.i.length > 0 && mesh.i.length % 3 === 0, key);
    const count = mesh.v.length / 13;
    assert.ok(
      mesh.i.every((i) => i >= 0 && i < count),
      key,
    );
  }
});

test('each resident goes from the right apartment to work and returns through the same front door', () => {
  const jobs = { Mei: ['Tide Books', 'register'], Ren: ['Onpa Records', 'mix'], Nao: ['Kome', 'serve'] };
  assert.deepEqual(
    K.leads.map((p) => p.id),
    Object.keys(jobs),
  );
  for (const p of K.leads) {
    const [zone, pose] = jobs[p.id];
    const home = 'Apartment ' + p.unit;
    const shift = p.log.findIndex((a) => a.zone === zone && a.pose === pose);
    assert.ok(shift > 0);
    const before = p.log.slice(0, shift),
      after = p.log.slice(shift);
    assert.equal(before[0].zone, home);
    assert.equal(after.at(-1).zone, home);
    assert.equal(before[0].z, p.home);
    assert.equal(after.at(-1).z, p.home);
    assert.ok(before.some((a) => a.place === 'lock' && a.pose === 'key'));
    assert.ok(after.some((a) => a.place === 'lock' && a.pose === 'key'));
    assert.ok(before.some((a) => a.to === 0));
    assert.ok(after.some((a) => a.to === p.home));
    assert.ok(p.end > 86400);
    assert.ok(p.chapters.some((c) => c.name === 'Return'));
    assert.equal(K.cameras[p.id].length, Math.ceil(p.duration * K.cameras.hz) + 1);
  }
});

test('bags, orders and bouquets follow their owners through the next walk', () => {
  for (const p of K.leads) {
    assert.equal(p.log[0].outfit, 'home');
    assert.equal(p.log.at(-1).outfit, 'home');
    assert.equal(new Set(p.chapters.map((c) => c.name)).size, p.chapters.length);
    for (const [i, a] of p.log.entries()) {
      if (a.title === 'Carrying the clean wash home') assert.equal(a.outfit, 'kit');
      if (a.action === 'load wash') {
        assert.equal(a.outfit, 'kit');
        assert.equal(p.log[i + 1].outfit, 'coat');
      }
      if (a.action === 'empty wash') assert.equal(a.outfit, 'kit');
      if (a.pose === 'carryOrder') assert.equal(p.log[i - 1].place, 'till');
    }
  }
  const jun = K.byName.get('Jun'),
    tao = K.byName.get('Tao');
  for (const [p, pose, prop] of [
    [jun, 'bouquet', 'Bouquet'],
    [tao, 'carryOrder', 'Order'],
  ]) {
    const a = p.log.find((a) => a.pose === pose);
    const t = (a.start + a.end) / 2;
    assert.ok(K.poseAt(K.sample(p, t), 0).props.some(([asset]) => asset === prop));
  }
  for (const p of K.all.slice(K.leads.length)) {
    assert.ok(!p.log.some((a) => a.title.includes('clean wash')), p.id);
  }
});

test('the wide desktop camera shows both people at handovers, requests and sales', () => {
  const pairs = [
    ['Mei', 'Yoshi', 40637],
    ['Mei', 'Yoshi', 55028],
    ['Ren', 'Mako', 74502],
    ['Ren', 'Mari', 75787],
    ['Ren', 'Kento', 82386],
    ['Nao', 'Tao', 85260],
    ['Nao', 'Ren', 85336],
    ['Mei', 'Kaede', 29355],
    ['Mei', 'Tomoe', 52581],
  ];
  for (const [id, guest, t] of pairs) {
    const frame = K.frameAt(K.byName.get(id), t);
    const m = K.mul(K.project(frame.fov, 16 / 9, 0.06, 445), K.view(frame.eye, frame.at));
    const ray = obstacles(sc, frame);
    for (const name of [id, guest]) {
      const q = frame.people.find((a) => a.person.id === name);
      const note = name + ' at ' + K.stamp(t);
      assert.ok(q, note);
      const body = K.poseAt(q, frame.stage);
      const head = K.transform(K.mul(body.root, body.head), [0, 0.04, 1.651]);
      const [x, y, z] = head;
      const w = x * m[3] + y * m[7] + z * m[11] + m[15];
      const [a, b] = K.transform(m, head);
      assert.ok(w > 0 && Math.abs(a / w) < 0.84 && Math.abs(b / w) < 0.72, note);
      assert.equal(ray(head, frame.eye).name, undefined, note);
    }
  }
});

test('activity boundaries preserve the clock, floors, path and actor orientation', () => {
  for (const p of K.all)
    for (const [i, a] of p.log.entries()) {
      assert.ok(a.path.length && a.end > a.start);
      if (i) {
        const prev = p.log[i - 1];
        assert.equal(prev.end, a.start, p.id + ' ' + i);
        assert.deepEqual(prev.path.at(-1), a.path[0], p.id + ' ' + i);
        assert.equal(prev.to ?? prev.z, a.z, p.id);
        if (!prev.offstage && !a.offstage) {
          const from = K.sample(p, a.start - 1e-6),
            to = K.sample(p, a.start);
          close(K.delta(from.yaw, to.yaw), 0, 0.0001);
        }
      }
      if (a.offstage) {
        assert.equal(K.sample(p, a.start), null);
        continue;
      }
      assert.equal(K.sample(p, a.start).i, i);
      for (const f of [0, 0.01, 0.38, 0.5, 0.91, 0.999999]) {
        const t = K.mix(a.start, a.end, f),
          sec = K.tourAt(p, t);
        close(K.timeAt(p, sec), t, 0.00001);
        const s = K.sample(p, t);
        assert.ok([s.x, s.y, s.z, s.yaw, s.walk, s.weight].every(Number.isFinite), p.id + ' ' + i);
      }
    }
});

test('all lift reservations keep the car under its passenger and open the doors in time', () => {
  for (const [i, r] of K.day.rides.entries()) {
    if (i) assert.ok(r.start > K.day.rides[i - 1].end + 16);
    const p = K.byName.get(r.id);
    for (let t = r.start - 6; t < r.end + 6; t += 0.05) {
      const s = K.sample(p, t),
        cab = K.liftAt(t);
      if (Math.abs(s.y - 106.46) < 0.31 && Math.abs(s.x + 109.5) < 0.74) {
        close(cab.open, 1);
        close(cab.level, s.z);
      }
      if (t >= r.start && t < r.end) {
        close(cab.open, 0);
        close(s.z, cab.level);
        close(s.x, K.lift[0]);
        close(s.y, K.lift[1]);
      }
    }
  }
});

test('only the occupied Onpa turntable spins through the guest set and handover', () => {
  const ren = K.byName.get('Ren');
  for (const [time, operator, place] of [
    ['19:00:00', 'Mako', 'deck'],
    ['20:41:42', undefined, undefined],
    ['20:42:00', 'Ren', 'deck'],
    ['21:04:00', 'Ren', 'studio'],
  ]) {
    const t = K.onDay(ren, time);
    const frame = K.frameAt(ren, t, { stage: 1 });
    assert.equal(frame.people.find((s) => s.pose === 'mix')?.person.id, operator, time);
    const spindles = frame.objects.filter((o) => o.name === 'Spindle');
    assert.equal(spindles.length, 2);
    const spinning = spindles.filter(({ model }) => Math.abs(model[1]) > 0.01);
    assert.equal(spinning.length, operator ? 1 : 0, time);
    if (place) close(spinning[0].model[13], K.stops[place][1], 0.1);
  }
});

test('Kome serves order 07 while the two numbered washers run, then changes customers', () => {
  const { shutter } = K.day;
  const scene = K.frameAt(K.byName.get('Nao'), shutter);
  assert.equal(scene.people.length, 10);
  assert.ok(scene.objects.some((a) => a.name === 'Ticket 7'));
  assert.equal(K.serviceAt(shutter).order.customer, 'Tao');
  assert.equal(K.serviceAt(shutter + 15).order.customer, 'Ren');
  assert.deepEqual(
    K.serviceAt(shutter).loads.map((a) => a.minutes),
    [19, 30],
  );
  assert.equal(K.serviceAt(26166).closed, true);
  assert.equal(K.serviceAt(shutter).closed, false);
  for (const cycle of K.day.cycles) {
    for (const t of [cycle.start - 20, cycle.end + 24]) assert.equal(K.machineAt(cycle, t).open, 1);
    assert.equal(K.machineAt(cycle, cycle.start).open, 0);
    assert.equal(K.machineAt(cycle, cycle.end - 1).minutes, 1);
    assert.equal(K.machineAt(cycle, cycle.end).minutes, 0);
    assert.equal(K.machineAt(cycle, cycle.end + 54).fill, 0);
  }
});

test('wall-clock jumps use the nearest shift boundary when the day wraps past midnight', () => {
  for (const p of K.leads) {
    const last = p.end - 86400;
    const middle = (last + p.start) / 2;
    for (const [seconds, expected] of [
      [0, 86400],
      [last - 1, p.end - 1],
      [last, p.end],
      [last + 1, p.end],
      [Math.ceil(middle) - 1, p.end],
      [Math.ceil(middle), p.start],
      [p.start - 1, p.start],
      [p.start, p.start],
      [p.start + 1, p.start + 1],
      [86399, 86399],
    ]) {
      for (const value of [seconds, String(seconds), K.stamp(seconds)])
        assert.equal(K.onDay(p, value), expected, p.id + ' ' + value);
    }
    assert.equal(K.onDay(p, middle), p.start);
    assert.equal(K.onDay(p, 86400.5), 86400.5);
    assert.equal(K.onDay(p, String(86400 + p.start)), p.end);
  }
});

test('playback, chapter jumps, midnight and replay work for all three days', () => {
  for (const p of K.leads) {
    const c = new K.Playback(p);
    c.toggle();
    c.advance(1);
    close(c.tour, 1);
    c.seek(p.start);
    c.skip(1, true);
    assert.equal(c.time, p.chapters[1].at);
    c.skip(-1, true);
    assert.equal(c.time, p.start);
    c.scrub(0.7);
    close(c.fraction, 0.7);
    c.rate = 'real';
    c.seek(86399);
    c.advance(2);
    assert.equal(c.time, 86401);
    assert.equal(K.onDay(p, '00:00:01'), 86401);
    c.rate = '600s';
    c.advance(45);
    assert.ok(c.ended && !c.playing);
    c.toggle();
    assert.equal(c.time, p.start);
    assert.ok(c.playing);
    c.rate = '4';
    c.advance(p.duration / 4 + 0.01);
    assert.ok(c.ended && !c.playing);
    c.choose(p, '23:41:00');
    assert.equal(c.time, K.day.shutter);
  }
});

test('rendered poses and visible objects survive every activity and a repeated seek', () => {
  for (const p of K.leads) {
    for (const a of p.log) {
      const t = (a.start + a.end) / 2;
      const frame = K.frameAt(p, t);
      assert.equal(frame.hero.a, a);
      assert.equal(frame.people.filter((s) => s.person === p).length, 1);
      assert.ok(frame.objects.some((o) => o.owner === p && o.name === p.id + '/portrait'));
      for (const o of frame.objects) {
        assert.ok(meshes.has(o.name), o.name);
        assert.ok(o.model.every(Number.isFinite), o.name);
      }
      for (const mode of ['follow', 'trail', 'above']) {
        const cam = K.camera(frame.hero, { mode });
        assert.ok([...cam.eye, ...cam.at, cam.fov].every(Number.isFinite));
        assert.ok(cam.eye[2] > frame.hero.z);
        assert.deepEqual(K.camera(K.sample(p, t), { mode }), cam);
      }
    }
  }
});
