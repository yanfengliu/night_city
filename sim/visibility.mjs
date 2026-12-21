// Finite sight lines in the Z-up coordinate system of the viewer. Keep the
// acceleration grid in the static mesh's own space even when it is instanced.
function inv(m, p) {
  const x = p[0] - m[12],
    y = p[1] - m[13],
    z = p[2] - m[14];
  return [0, 4, 8].map(
    (k) => (x * m[k] + y * m[k + 1] + z * m[k + 2]) / (m[k] ** 2 + m[k + 1] ** 2 + m[k + 2] ** 2),
  );
}
const key = (x, y, z) => x * 512 * 512 + y * 512 + z;
export function bounds({ v }) {
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity];
  for (let k = 0; k < v.length; k += 13)
    for (let j = 0; j < 3; j++) {
      lo[j] = Math.min(lo[j], v[k + j]);
      hi[j] = Math.max(hi[j], v[k + j]);
    }
  return { lo, hi };
}
function index(mesh) {
  const { i, v } = mesh,
    L = new Map(),
    large = [];
  for (let k = 0; k < i.length; k += 3) {
    const a = i[k] * 13,
      b = i[k + 1] * 13,
      c = i[k + 2] * 13;
    // Ignore glazing and alpha-masked lettering.
    if (![4, 5, 10, 11].includes(v[a + 10])) {
      const l = Math.floor(Math.min(v[a], v[b], v[c])),
        r = Math.floor(Math.max(v[a], v[b], v[c]));
      const d = Math.floor(Math.min(v[a + 1], v[b + 1], v[c + 1])),
        u = Math.floor(Math.max(v[a + 1], v[b + 1], v[c + 1]));
      const f = Math.floor(Math.min(v[a + 2], v[b + 2], v[c + 2])),
        t = Math.floor(Math.max(v[a + 2], v[b + 2], v[c + 2]));
      if ((r - l + 1) * (u - d + 1) * (t - f + 1) > 92) {
        large.push(k);
        continue;
      }
      for (let x = l; x <= r; x++)
        for (let y = d; y <= u; y++)
          for (let z = f; z <= t; z++) {
            const id = key(x, y, z);
            let list = L.get(id);
            if (!list) L.set(id, (list = []));
            list.push(k);
          }
    }
  }
  return { L, large };
}
const cells = new WeakMap();
function cast(mesh, o, ray) {
  const { v, i } = mesh,
    { lo, hi } = (mesh.box ??= bounds(mesh));
  const [x, y, z] = o,
    [dx, dy, dz] = ray;
  let t0 = 0,
    t1 = 1;
  for (let j = 0; j < 3; j++) {
    let a = (lo[j] - o[j]) / (ray[j] || 1e-10),
      b = (hi[j] - o[j]) / (ray[j] || 1e-10);
    t0 = Math.max(Math.min(a, b), t0);
    t1 = Math.min(Math.max(a, b), t1);
    if (t0 > t1) return 1;
  }
  if (!cells.has(mesh)) cells.set(mesh, index(mesh));
  const { L, large } = cells.get(mesh);
  let dist = 1;
  function inspect(list) {
    if (!list) return;
    for (const k of list) {
      const a = i[k] * 13,
        b = i[k + 1] * 13,
        c = i[k + 2] * 13;
      const ux = v[b] - v[a],
        uy = v[b + 1] - v[a + 1],
        uz = v[b + 2] - v[a + 2];
      const vx = v[c] - v[a],
        vy = v[c + 1] - v[a + 1],
        vz = v[c + 2] - v[a + 2];
      const hx = dy * vz - dz * vy,
        hy = dz * vx - dx * vz,
        hz = dx * vy - dy * vx;
      const det = ux * hx + uy * hy + uz * hz;
      if (Math.abs(det) < 1e-10) continue;
      const sx = x - v[a],
        sy = y - v[a + 1],
        sz = z - v[a + 2];
      const s = (sx * hx + sy * hy + sz * hz) / det;
      if (s < 0 || s > 1) continue;
      const qx = sy * uz - sz * uy,
        qy = sz * ux - sx * uz,
        qz = sx * uy - sy * ux;
      const t = (dx * qx + dy * qy + dz * qz) / det;
      if (t < 0 || t + s > 1) continue;
      const d = (vx * qx + vy * qy + vz * qz) / det;
      if (d > 0.01 && d < dist) dist = d;
    }
  }
  inspect(large);
  const start = o.map((o, j) => o + ray[j] * t0),
    ab = start.map(Math.floor);
  const stride = ray.map((d) => Math.abs(1 / (d || 1e-10)));
  const limit = ray.map((d, j) => (d ? (ab[j] + (d > 0 ? 1 : 0) - o[j]) / d : Infinity));
  for (let g = 0; g < 200; g++) {
    inspect(L.get(key(...ab)));
    const next = limit[0] < limit[1] ? (limit[0] < limit[2] ? 0 : 2) : limit[1] < limit[2] ? 1 : 2;
    if (limit[next] > Math.min(dist, t1)) break;
    ab[next] += Math.sign(ray[next]);
    limit[next] += stride[next];
  }
  return dist;
}

export function obstacles({ K, meshes }, frame, includeActors = false) {
  const { x, y, z } = frame.hero;
  const center = [x, y, z + 1.4],
    nearby = [];
  for (const { name, model, actor } of frame.objects) {
    if (actor === 2 || (actor && !includeActors)) continue;
    const mesh = meshes.get(name);
    if (!mesh) throw Error('Missing ' + name);
    const { lo, hi } = (mesh.box ??= bounds(mesh));
    const m = model === K.id ? null : model;
    const c = m ? inv(m, center) : center;
    let far = false;
    for (let j = 0; j < 3; j++) {
      const k = j * 4,
        r = m ? 5.4 / Math.hypot(m[k], m[k + 1], m[k + 2]) : 5.4;
      if (c[j] < lo[j] - r || c[j] > hi[j] + r) {
        far = true;
        break;
      }
    }
    if (!far) nearby.push({ mesh, m, actor });
  }
  return (from, to) => {
    let near = 1,
      name,
      other;
    for (const { mesh, m, actor } of nearby) {
      const a = m ? inv(m, from) : from,
        b = m ? inv(m, to) : to;
      const d = cast(mesh, a, K.sub(b, a));
      if (d < near) {
        near = d;
        name = mesh.name;
        other = actor;
      }
    }
    return { near, name, other };
  };
}
