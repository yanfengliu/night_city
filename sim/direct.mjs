// Choose a continuous path for the lens while keeping the actual Simu route fixed.
import { writeFileSync } from 'node:fs';
import { scene } from './scene.mjs';
import { obstacles } from './visibility.mjs';
const { sin, cos, PI: pi } = Math;
function shot(K, s) {
  const { angle, smooth, mix } = K;
  const { x, y, z, a, pose, moving } = s;
  // Azimuth zero puts the lens just south of the subject.
  let az = moving ? K.pathYaw(a, s.d, 1.43) : s.yaw + 2.48;
  let r = moving ? 3.49 : 2.86,
    elevation = 1.98,
    fov = 0.919,
    focus = 1.06;
  if (moving) az += 0.188;
  if (y > 104.81 && Math.abs(x + 109.5) < 2.18) {
    const cab = smooth((y - 105.245) / 1.365);
    az = angle(z > 1 ? 1.48 : s.yaw + 0.11, 0.08, cab);
    r = mix(2.941, 1.146, cab);
    elevation = mix(1.891, 1.677, cab);
    focus = mix(1.064, 1.294, cab);
    fov = mix(0.928, 1.158, cab);
  } else if (z > 2) {
    r = 2.949;
    elevation = 1.83;
    focus = 0.974;
    if (y > 103.563) az = 1.409;
    else if (y > 102.027 && x < -110.423) az = 1.003;
    else if (x < -111.17) az = 2.33;
    else if (a.place === 'window' && !moving) {
      az = 1.902;
      r = 2.958;
      elevation = 1.69;
      focus = 0.932;
    } else if (x > -106.44 && y < 99.993) az = -1.968;
    else if (y > 101.294 && x > -109.692) az = -0.898;
    else if (a.place === 'armchair') az = 2.11;
    else if (a.place === 'dining') az = 2.42;
    else az = x > -109 ? -0.982 : 2.103;
    if (a.place === 'lock') az = 1.701;
    if (a.place === 'threshold' || a.place === 'corridor') az = y > 104 ? 1.46 : 0.605;
  } else if (x > -62.56 && x < -60.62 && y < 83.73 && y > 81.01) {
    az = a.place === 'arcade' && a.zone === 'Tide Books' ? 0.137 : pi - 0.288;
    elevation = 1.886;
    r = 2.453;
  } else if (x > -63.57 && x < -49.2 && y < 82.564) {
    az = x > -54.316 ? -1.607 : y > 79.18 ? 0.744 : 2.464;
    if (a.place === 'register' || a.place === 'wrap') az = moving ? 1.013 : 2.363;
    // Keep the relief bookseller in profile during the handover.
    if (a.place === 'register' && pose === 'greet' && a.face > 1) az = pi + 0.22;
    if (a.place === 'returns') az = 2.046;
    if (a.place === 'staffTea') az = -1.897;
    if (a.place === 'fiction') az = 2.709;
    if (a.place === 'display') az = -1.134;
    if (y > 80.391 && Math.abs(x + 61.68) < 1.077) az = moving && Math.cos(s.yaw) < 0 ? pi - 0.193 : 0.173;
    r = moving ? 3.055 : 2.726;
    elevation = 2.112;
  } else if (x < -201 && y > 137.5 && x > -208.76) {
    az = x > -205.2 ? -0.865 : 2.939;
    r = 2.474;
    elevation = 2.168;
    if (x > -205.2) focus = 1.334;
    if (pose === 'mix') {
      az = -0.899;
      r = 3.63;
      elevation = 2.403;
      fov = 0.967;
    }
    if (pose === 'greet' && x > -205.2) {
      az = a.place === 'deck' ? -1.27 : -1.56;
      r = 3.74;
      elevation = 2.257;
      fov = 1.027;
    }
    if (a.place === 'rack' || a.place === 'crates') az = a.place === 'rack' ? 2.946 : 0.436;
    if (a.place === 'crates' && pose === 'greet') {
      az = 1.101;
      r = 3.178;
      elevation = 2.384;
      focus = 1.292;
    }
    if (a.place === 'recordsDoor' || a.place === 'records') az = -1.498;
    if (a.place === 'serviceGap') az = x < -205.52 ? 2.852 : -2.195;
  } else if (x < -208 && y > 85.35) {
    az = moving ? K.pathYaw(a, s.d, 2.33) - 0.386 : -2.622;
    r = 4.394;
    elevation = 2.364;
    if (a.place === 'recordsDoor') az = -1.347;
    if (a.place === 'break' && !moving) az = -1.693;
    if (y > 88 && y < 115 && moving) az = K.pathYaw(a, s.d, 1.69) + (Math.cos(s.yaw) < 0 ? 0.106 : 0.127);
    if (y > 87 && y < 119) elevation = 1.731;
  } else if (y > 87.577 && x < -111.95 && x > -117) {
    az = y > 96 ? -0.492 : 1.02;
    if (a.place === 'bench') az = -0.977;
    if (y < 94.7 && x > -114.56) az = 1.662;
    r = 2.318;
    elevation = 1.815;
    if (pose === 'readSeat') {
      focus = 0.876;
      elevation = 1.429;
      r = 2.105;
    }
  } else if (y > 95.598 && y < 100.468 && x > -107.054 && x < -104) {
    az = -1.932;
    r = 3.323;
    elevation = 2.158;
    focus = 1.359;
    fov = 0.789;
    if (a.place !== 'grill') elevation = 1.778;
  } else if (y > 95.13 && y < 100.393 && x > -108.267 && x < -107.041 && !moving) {
    az = -0.827;
    elevation = 1.836;
    r = 2.673;
  } else if (y > 89 && y < 95.87 && x > -106.75 && !moving) {
    az = -1.962;
    r = 2.392;
    elevation = 1.859;
  } else if (y > 81 && y < 86.62 && moving) {
    const east = sin(s.yaw) < 0;
    az = K.pathYaw(a, s.d, 2.63) + (east ? 0.214 : -0.284);
    r = 3.974;
    elevation = 1.85;
    if (a.place === 'arcade' || (a.place === 'central' && a.length < 5)) az = pi - 0.18;
  }
  if (pose.endsWith('Low') || pose === 'write') {
    elevation = 1.698;
    focus = 0.844;
    r = 2.438;
  }
  return { az, r, elevation, focus, fov };
}

// A finite set of azimuths makes the choice at a tight corner depend on what
// is around that corner. A greedy ray cast would suddenly cross to the other side.
const hz = 6,
  count = 36,
  step = (2 * pi) / count;
const blur = (series, r) =>
  series.map((_, i) => {
    let v = 0,
      n = 0;
    for (let j = -r; j <= r; j++) {
      const w = 1 + Math.cos((j * pi) / (r + 1));
      v += series[Math.max(0, Math.min(i + j, series.length - 1))] * w;
      n += w;
    }
    return v / n;
  });

function directions(K, rows, trail) {
  const parent = [];
  let cost = new Float64Array(count);
  for (const row of rows) {
    const next = new Float64Array(count),
      from = new Uint8Array(count);
    const { az, back, r, space, gate } = row;
    for (let j = 0; j < count; j++) {
      const difference = K.delta(j * step, trail ? back : az);
      const radius = Math.min(r, trail ? 3 : 5);
      const loss = Math.max(0, 1 - space[j] / radius);
      const clearance = gate ? K.delta(j * step, trail ? gate.back : gate.az) ** 2 * gate.weight : 0;
      const local =
        difference ** 2 + loss ** 2 * (trail ? 3.5 : 7) + 32 * Math.max(0, 1.38 - space[j]) ** 2 + clearance;
      next[j] = Infinity;
      for (let v = -2; v <= 2; v++) {
        const last = (j + count + v) % count;
        const candidate = cost[last] + 0.56 * v * v + local;
        if (candidate < next[j]) {
          from[j] = last;
          next[j] = candidate;
        }
      }
    }
    parent.push(from);
    cost = next;
  }
  const arc = [];
  let j = cost.indexOf(Math.min(...cost));
  for (let i = rows.length - 1; i >= 0; i--) {
    arc[i] = j * step;
    j = parent[i][j];
  }
  for (let i = 1; i < arc.length; i++) arc[i] = arc[i - 1] + K.delta(arc[i - 1], arc[i]);
  return blur(arc, 3);
}

function survey(sc, p, stage, height) {
  const { K } = sc,
    t = K.timeAt(p, stage);
  const frame = K.frameAt(p, t),
    { hero: s } = frame;
  const { x, y, z } = s;
  const body = K.poseAt(s, stage);
  const head = K.transform(K.mul(body.root, body.head), [0, 0.04, 1.648]);
  const chest = [x, y, head[2] - 0.367];
  const trace = obstacles(sc, frame);
  return (az, r, refine = false) => {
    const east = sin(az),
      south = cos(az),
      len = refine ? r : r + 0.24;
    const eye = [x + east * len, y - south * len, z + height];
    let room = Math.min(trace(head, eye).near, trace(chest, eye).near);
    if (refine) {
      for (const sign of [-0.188, 0.188]) {
        room = Math.min(room, trace([x + south * sign, y + east * sign, head[2] - 0.086], eye).near);
      }
    }
    return room === 1 ? r : len * room - 0.216;
  };
}

// Limit the rate of change of the dolly in both directions, starting to
// close in before a narrow doorway and easing away again on the far side.
function envelope(safe) {
  const limit = 1.84 / hz;
  for (let i = 1; i < safe.length; i++) safe[i] = Math.min(safe[i], safe[i - 1] + limit);
  for (let i = safe.length - 2; i >= 0; i--) safe[i] = Math.min(safe[i], safe[i + 1] + limit);
  return blur(safe, 2).map((r, i) => Math.min(safe[i], r));
}
function dolly(sc, p, rows, az, trail) {
  const allowed = rows.map(({ r, height }, i) => {
    let gap = trail ? Math.min(r, 3) : r;
    for (const half of [0, 0.5, -0.5]) {
      const next = sc.K.clamp(i + Math.sign(half), 0, rows.length - 1);
      const seen = survey(sc, p, (i + half) / hz, sc.K.mix(height, rows[next].height, Math.abs(half)));
      const a = sc.K.mix(az[i], az[next], Math.abs(half));
      gap = Math.min(gap, seen(a, gap + 0.15, true));
    }
    return Math.max(0.814, gap);
  });
  return envelope(allowed);
}
// A doorway jamb can cross the lens between two samples. Check the interpolated
// view at 30 Hz and pull both neighbouring knots inside any new obstruction.
function fitLens(sc, p, track) {
  const { K } = sc;
  K.cameras = { hz, [p.id]: track };
  for (const [mode, key] of [
    ['follow', 1],
    ['trail', 3],
  ]) {
    const reach = track.map((v) => v[key] / 1000);
    for (let i = 0; i < track.length - 1; i++) {
      const next = track[i + 1],
        row = track[i];
      const still =
        !K.sample(p, K.timeAt(p, i / hz), true).moving &&
        row[key] === next[key] &&
        row[key - 1] === next[key - 1];
      for (let j = 0; j < 5; j += still ? 5 : 1) {
        const stage = (i + j / 5) / hz,
          frame = K.frameAt(p, K.timeAt(p, stage), { mode });
        const { hero, eye } = frame,
          { x, y } = hero;
        const body = K.poseAt(hero, stage),
          head = K.transform(K.mul(body.root, body.head), [0, 0.04, 1.651]);
        const ray = obstacles(sc, frame);
        const distance = Math.hypot(eye[0] - x, eye[1] - y);
        const margin = K.add(eye, K.scale(K.sub(eye, head), 0.13 / distance));
        const gap = Math.min(ray(head, margin).near, ray([x, y, head[2] - 0.341], margin).near);
        if (gap === 1) continue;
        const length = Math.max(0.533, (distance + 0.13) * gap - 0.234);
        for (const k of [i, i + 1]) reach[k] = Math.min(reach[k], length);
      }
    }
    envelope(reach).forEach((r, i) => (track[i][key] = Math.round(r * 1000)));
  }
  delete K.cameras;
  return track;
}
function doorway(K, s) {
  // Align the camera with the opening as the person crosses the jamb.
  const { x, y, z, moving } = s;
  if (z > 1 && Math.abs(x + 111.7) < 0.14 && Math.abs(y - 103.74) < 1.34) {
    const leaving =
      (s.a.place === 'corridor' && s.a.last === 0) || (s.a.place === 'threshold' && s.a.last === 0);
    return {
      az: leaving ? pi : 0,
      back: leaving ? 0 : pi,
      weight: 54 * K.smooth((1.34 - Math.abs(y - 103.74)) / 0.89),
    };
  }
  if (!moving) return;
  if (Math.abs(x + 61.68) < 0.6 && Math.abs(y - 81.91) < 1.36) {
    const az = Math.cos(s.yaw) < 0 ? pi : 0;
    return { az, back: az, weight: 48 * K.smooth((1.36 - Math.abs(y - 81.91)) / 0.61) };
  }
  if (Math.abs(x + 112.52) < 1.22 && Math.abs(y - 93.8) < 1.4 && z < 1) {
    const sign = sin(K.pathYaw(s.a, s.d, 0.88)) > 0 ? 1 : -1;
    const off = K.clamp((y - 93.8) * 0.8, -0.87, 0.87);
    const az = sign * (pi / 2 - off);
    return { az, back: az, weight: 45 * K.smooth((1.22 - Math.abs(x + 112.52)) / 0.63) };
  }
}
function plan(sc, p) {
  const { K } = sc;
  const rows = Array.from({ length: Math.ceil(p.duration * hz) + 1 }, (_, i) => {
    const s = K.sample(p, K.timeAt(p, i / hz), true);
    return { ...shot(K, s), back: s.moving ? K.pathYaw(s.a, s.d, 1.384) : s.a.first, gate: doorway(K, s) };
  });
  const smoothed = (key) =>
    blur(
      rows.map((r) => r[key]),
      4,
    );
  const radii = smoothed('r'),
    heights = smoothed('elevation'),
    focus = smoothed('focus'),
    fov = smoothed('fov');
  for (const [i, row] of rows.entries()) {
    row.r = radii[i];
    row.height = heights[i];
    const seen = survey(sc, p, i / hz, row.height);
    row.space = Array.from({ length: count }, (_, j) => seen(j * step, row.r));
  }
  const az = directions(K, rows, false),
    back = directions(K, rows, true);
  const r = dolly(sc, p, rows, az, false),
    trail = dolly(sc, p, rows, back, true);
  return rows.map((_, i) =>
    [az[i], r[i], back[i], trail[i], heights[i], focus[i], fov[i]].map((n) => Math.round(n * 1000)),
  );
}
const sc = await scene({ directing: true });
const tracks = { hz };
for (const p of sc.K.leads) {
  console.time(p.id);
  tracks[p.id] = fitLens(sc, p, plan(sc, p));
  console.timeEnd(p.id);
}
writeFileSync(
  new URL('../follow/cameras.js', import.meta.url),
  'Kasumi.cameras = ' + JSON.stringify(tracks) + ';\n',
);
