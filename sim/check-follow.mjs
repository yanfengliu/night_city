// Slow, offline acceptance checks for the exact geometry sent to WebGL.
// Run node sim/check-follow.mjs from a portable checkout.
import { scene } from './scene.mjs';
import { obstacles, bounds } from './visibility.mjs';
import { strict as assert } from 'node:assert';
const sc = await scene();
const { K, meshes } = sc;

// Project mesh triangles inside an upright body slab onto the floor. Walk
// distance (rather than frame time) bounds the gap between adjacent probes.
const radius = 0.17,
  step = 0.045;
const doors = ['Book door', 'Flat door', 'Lift leaf', 'Cab panel', 'Washer door'];
const panels = new Map(doors.map((name) => [name, bounds(meshes.get(name))]));
const thresholds = [
  [-61.68, 81.88],
  [-111.7, 103.75],
  [-109.5, 106.45],
  [-115.17, 95.3],
];
function checkDoors(p, t, x, y, contacts) {
  if (!thresholds.some(([a, b]) => Math.abs(x - a) < 1.75 && Math.abs(y - b) < 1.75)) return;
  const { objects, hero } = K.frameAt(p, t);
  for (const { name, model: m } of objects) {
    const panel = panels.get(name);
    if (!panel) continue;
    const { lo, hi } = panel;
    if (hi[2] + m[14] < hero.z + 0.096 || lo[2] + m[14] > hero.z + 1.797) continue;
    // The only door transforms are translations and rotations about Z.
    // Measure the resident's clearance in the moving panel's own frame.
    const gap = (axis) => {
      const k = 4 * axis;
      const v = (x - m[12]) * m[k] + (y - m[13]) * m[k + 1];
      return Math.max(0, lo[axis] - v, v - hi[axis]);
    };
    if (Math.hypot(gap(0), gap(1)) < radius) contacts.add([p.id, hero.i, hero.a.place, name].join(' '));
  }
}
function near(x, y, p, q) {
  const dx = q[0] - p[0],
    dy = q[1] - p[1];
  const u = K.clamp(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(x - p[0] - u * dx, y - p[1] - u * dy);
}
function trim(points, z, sign) {
  const out = [];
  let p = points.at(-1);
  for (const q of points) {
    const a = (p[2] - z) * sign,
      b = (q[2] - z) * sign;
    if (a > 0 !== b > 0) out.push(K.between(p, q, a / (a - b)));
    if (b > 0) out.push(q);
    p = q;
  }
  return out;
}
function addTo(grid, mesh, model, level) {
  const { v, i, name } = mesh;
  let vertices = [];
  for (let q = 0; q < v.length; q += 13) {
    const [x, y, z] = K.transform(model, [v[q], v[q + 1], v[q + 2]]);
    vertices.push([x, y, z - level]);
  }
  for (let q = 0; q < i.length; q += 3) {
    const a = vertices[i[q]],
      b = vertices[i[q + 1]],
      c = vertices[i[q + 2]];
    if (Math.max(a[2], b[2], c[2]) < 0.096 || Math.min(a[2], b[2], c[2]) > 1.797) continue;
    if (
      Math.max(a[0], b[0], c[0]) < -215 ||
      Math.min(a[0], b[0], c[0]) > -44 ||
      Math.max(a[1], b[1], c[1]) < 73 ||
      Math.min(a[1], b[1], c[1]) > 153
    )
      continue;
    const p = trim(trim([a, b, c], 0.096, 1), 1.797, -1);
    if (p.length < 2) continue;
    const range = (j) => p.map((pt) => pt[j]);
    const z = Math.min(...range(2));
    const tri = { name, p, z };
    const bound = (j) => [Math.floor(Math.min(...range(j)) - 0.3), Math.ceil(Math.max(...range(j)) + 0.3)];
    const [l, r] = bound(0),
      [u, d] = bound(1);
    for (let x = l; x < r; x++)
      for (let y = u; y < d; y++) {
        const key = x * 1000 + y;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(tri);
      }
  }
}

function distance(x, y, points) {
  let d = Infinity,
    inside = false;
  for (let idx = 0; idx < points.length; idx++) {
    const a = points[idx],
      b = points[(idx + 1) % points.length];
    if (a[1] > y !== b[1] > y && x < a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])) inside = !inside;
    d = Math.min(d, near(x, y, a, b));
  }
  return inside ? 0 : d;
}
// Sitting deliberately brings the body over a seat. Limit the exception
// to furniture below the seat back during the corresponding pose.
const seats = new Set([
  'Apartment',
  'Tide floor',
  'Decor 503',
  'Nami   /   Wash and dry',
  'Kome   /   Supper counter',
  'Onpa   /   Listening barback',
]);
function checkFloor(level) {
  const grid = new Map(),
    seen = new Set();
  for (const p of K.leads) {
    if (level && p.home !== level) continue;
    for (const a of p.log.filter((a) => a.z === level)) {
      const frame = K.frameAt(p, (a.start + a.end) / 2);
      for (const { name, model, actor } of frame.objects) {
        // Sliding, swinging and moving parts are checked separately in motion.
        if (
          actor ||
          /^(Floor |Cab panel|Lift leaf|Flat door|Book door|Washer door|Streamer|Spindle|M07 |Nagi |Ticket |Wash |Minutes )/.test(
            name,
          )
        )
          continue;
        if (
          [
            'Cab',
            'Lift landing',
            'Entry',
            'Window',
            'Gallery',
            'West wall',
            'East wall',
            'Apartment ceiling',
          ].includes(name) &&
          Math.abs(model[14] - level) > 0.01
        )
          continue;
        const key = name + ' ' + model.join(',');
        if (seen.has(key)) continue;
        seen.add(key);
        addTo(grid, meshes.get(name), model, level);
      }
    }
  }
  let count = 0;
  const contacts = new Set();
  for (const p of K.all)
    for (const [j, a] of p.log.entries()) {
      if (a.z !== level || a.to !== undefined || a.offstage) continue;
      const steps = Math.max(1, Math.ceil(a.length / step));
      const seated = /^(sit|rise)|Low$|^(bowl|teaSeat|listen|write|readSeat)$/.test(a.pose);
      for (let k = 0; k <= steps; k++) {
        const [x, y] = K.onPath(a, (a.length * k) / steps);
        const time = a.start + ((a.end - a.start) * k) / steps;
        checkDoors(p, Math.min(time, a.end - 1e-6), x, y, contacts);
        const candidates = grid.get(Math.floor(x) * 1000 + Math.floor(y)) || [];
        count++;
        for (const tri of candidates) {
          if (tri.name === 'Kome shutter' && !K.serviceAt(time).closed) continue;
          if (seated && tri.z < 0.88 && seats.has(tri.name)) continue;
          if (distance(x, y, tri.p) < radius)
            contacts.add([level, p.id, j, a.place, a.pose, tri.name].join(' '));
        }
      }
    }
  console.log('Floor at', level, 'm,', count, 'position samples,', contacts.size, 'unexpected contacts');
  return [...contacts];
}

function checkSight(p, mode) {
  const hz = 30;
  let total = 0;
  const blocked = new Set();
  for (let k = 0; k <= p.duration * hz; k++) {
    const stage = k / hz,
      frame = K.frameAt(p, K.timeAt(p, stage), { mode });
    const body = K.poseAt(frame.hero, stage);
    const head = K.transform(K.mul(body.root, body.head), [0, 0.04, 1.651]);
    const hit = obstacles(sc, frame)(head, frame.eye);
    total++;
    if (hit.name) blocked.add([p.id, mode, frame.hero.i, frame.hero.a.title, hit.name].join(' '));
  }
  console.log(p.id, mode, total, 'camera samples,', blocked.size, 'obstructions');
  return [...blocked];
}
const contacts = [0, ...new Set(K.leads.map((p) => p.home))].flatMap(checkFloor);
assert.deepEqual(contacts, []);
const obstructions = K.leads.flatMap((p) => ['follow', 'trail'].flatMap((mode) => checkSight(p, mode)));
assert.deepEqual(obstructions, []);
