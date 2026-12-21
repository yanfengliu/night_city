// Geometry is in Kasumi's Z-up space. A local character looks along +Y.
(() => {
  const K = globalThis.Kasumi;
  const tau = Math.PI * 2;
  const add = (a, b) => a.map((x, i) => x + b[i]);
  const sub = (a, b) => a.map((x, i) => x - b[i]);
  const scale = (a, s) => a.map((x) => x * s);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (v) => scale(v, 1 / (Math.hypot(...v) || 1));
  const between = (a, b, t) => a.map((x, i) => K.mix(x, b[i], t));
  const up = [0, 0, 1];
  const axes = (x, y, z, p) => new Float32Array([...x, 0, ...y, 0, ...z, 0, ...p, 1]);
  const trs = (x = 0, y = 0, z = 0, yaw = 0, sx = 1, sy = sx, sz = sx) => {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    return new Float32Array([c * sx, s * sx, 0, 0, -s * sy, c * sy, 0, 0, 0, 0, sz, 0, x, y, z, 1]);
  };
  const id = trs();
  function mul(a, b) {
    const m = new Float32Array(16);
    for (let i = 0; i < 16; i += 4)
      for (let j = 0; j < 4; j++)
        m[i + j] = a[j] * b[i] + a[j + 4] * b[i + 1] + a[j + 8] * b[i + 2] + a[j + 12] * b[i + 3];
    return m;
  }
  function transform(m, [x, y, z], w = 1) {
    return [
      x * m[0] + y * m[4] + z * m[8] + w * m[12],
      x * m[1] + y * m[5] + z * m[9] + w * m[13],
      x * m[2] + y * m[6] + z * m[10] + w * m[14],
    ];
  }
  function pitch(a) {
    const c = Math.cos(a),
      s = Math.sin(a);
    return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
  }
  function roll(a) {
    const c = Math.cos(a),
      s = Math.sin(a);
    return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
  }
  function segment(a, b, r = 1, front = [0, 1, 0]) {
    const z = sub(b, a),
      d = unit(z);
    const x = unit(cross(Math.abs(dot(d, front)) > 0.99 ? [1, 0, 0] : front, d));
    return axes(scale(x, r), scale(cross(d, x), r), z, a);
  }
  function view(eye, at, sky = up) {
    const f = unit(sub(eye, at)),
      x = unit(cross(sky, f)),
      y = cross(f, x);
    return new Float32Array([
      x[0],
      y[0],
      f[0],
      0,
      x[1],
      y[1],
      f[1],
      0,
      x[2],
      y[2],
      f[2],
      0,
      -dot(x, eye),
      -dot(y, eye),
      -dot(f, eye),
      1,
    ]);
  }
  function project(fov, aspect, near, far) {
    const s = 1 / Math.tan(fov * 0.5),
      k = near - far;
    return new Float32Array([
      s / aspect,
      0,
      0,
      0,
      0,
      s,
      0,
      0,
      0,
      0,
      (far + near) / k,
      -1,
      0,
      0,
      (far * near * 2) / k,
      0,
    ]);
  }
  function ortho(w, h, near, far) {
    return new Float32Array([
      1 / w,
      0,
      0,
      0,
      0,
      1 / h,
      0,
      0,
      0,
      0,
      2 / (near - far),
      0,
      0,
      0,
      (near + far) / (near - far),
      1,
    ]);
  }
  const colors = new Map();
  function pigment(value, glow = 0, kind = 0) {
    if (Array.isArray(value)) return value;
    const key = value + '-' + glow + '-' + kind;
    if (!colors.has(key)) {
      const hex = parseInt(value.replace('#', ''), 16);
      colors.set(key, [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255, glow, kind]);
    }
    return colors.get(key);
  }
  const glow = (c, g = 2) => pigment(c, g);
  const metal = (c) => pigment(c, 0, 1);
  const wood = (c) => pigment(c, 0, 7);

  // Pack shop and apartment lettering once, shared by every instance.
  class TypeSheet {
    constructor() {
      const canvas = (this.canvas = document.createElement('canvas'));
      canvas.width = 4096;
      canvas.height = 2048;
      this.ctx = canvas.getContext('2d');
      this.x = this.y = this.row = 0;
      this.rects = new Map();
    }
    get(text, ratio, font = '600 60px "Segoe UI", "Yu Gothic", sans-serif') {
      const key = [text, font].join('|');
      if (this.rects.has(key)) return this.rects.get(key);
      const height = Math.round(Math.min(64, 608 / ratio)),
        width = Math.round(height * ratio),
        pad = 5;
      if (this.x + width + 2 * pad >= this.canvas.width) {
        this.y += this.row;
        this.row = 0;
        this.x = 0;
      }
      if (this.y + height + 2 * pad >= this.canvas.height) throw Error('Lettering sheet is full at ' + text);
      const x = this.x + pad,
        y = this.y + pad,
        ctx = this.ctx;
      ctx.save();
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'white';
      const m = ctx.measureText(text);
      ctx.translate(x + width / 2, y + height / 2);
      ctx.scale(
        width / (m.width + 2),
        height / Math.max(48, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent + 4),
      );
      ctx.fillText(text, 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      ctx.restore();
      this.x += width + 2 * pad;
      this.row = Math.max(this.row, height + 2 * pad);
      const uv = [x / 4096, 1 - (y + height) / 2048, (x + width) / 4096, 1 - y / 2048];
      this.rects.set(key, uv);
      return uv;
    }
  }

  // Vertices carry position, normal, base colour, emission, surface type and UV.
  class Mesh {
    constructor(name, parent = null, offset = [0, 0, 0], yaw = 0) {
      this.name = name;
      this.v = parent ? parent.v : [];
      this.i = parent ? parent.i : [];
      this.o = offset;
      this.yaw = yaw;
      this.c = Math.cos(yaw);
      this.s = Math.sin(yaw);
    }
    frame(x = 0, y = 0, z = 0, a = 0) {
      return new Mesh(this.name, this, this.pt(x, y, z), this.yaw + a);
    }
    pt(x, y, z) {
      return [this.o[0] + x * this.c - y * this.s, this.o[1] + x * this.s + y * this.c, this.o[2] + z];
    }
    dir(x, y, z) {
      return [x * this.c - y * this.s, x * this.s + y * this.c, z];
    }
    vertex(p, normal, color, u = 0, v = 0) {
      const v0 = this.v.length / 13;
      this.v.push(...this.pt(...p), ...this.dir(...normal), ...pigment(color), u, v);
      return v0;
    }
    face(points, mat, uv) {
      const normal = unit(cross(sub(points[1], points[0]), sub(points[2], points[0])));
      const base = this.v.length / 13;
      const color = pigment(mat);
      for (let j = 0; j < points.length; j++) {
        this.vertex(points[j], normal, color, uv ? uv[j][0] : 0, uv ? uv[j][1] : 0);
        if (j >= 2) this.i.push(base, base + j - 1, base + j);
      }
    }
    box(x, y, z, w, d, h, color, cut = 0, turn = 0) {
      if (turn) return this.frame(x, y, z, turn).box(0, 0, 0, w, d, h, color, cut);
      const a = x - w / 2,
        b = x + w / 2,
        c = y - d / 2,
        f = y + d / 2,
        l = z - h / 2,
        t = z + h / 2;
      const r = Math.min(w / 2, d / 2, cut);
      const ring = r
        ? [
            [a + r, c],
            [b - r, c],
            [b, c + r],
            [b, f - r],
            [b - r, f],
            [a + r, f],
            [a, f - r],
            [a, c + r],
          ]
        : [
            [a, c],
            [b, c],
            [b, f],
            [a, f],
          ];
      const below = ring.map(([u, v]) => [u, v, l]),
        top = ring.map(([u, v]) => [u, v, t]);
      for (let i = 0; i < ring.length; i++) {
        const j = (i + 1) % ring.length;
        this.face([below[i], below[j], top[j], top[i]], color);
      }
      this.face(top, color);
      this.face(below.reverse(), color);
    }
    loft(rows, color, res = 12) {
      const base = this.v.length / 13;
      for (const [i, [z, a, b = a, x = 0, y = 0]] of rows.entries()) {
        const next = rows[Math.min(i + 1, rows.length - 1)],
          last = rows[Math.max(i - 1, 0)];
        for (let j = 0; j < res; j++) {
          const p = (tau * j) / res,
            c = Math.cos(p),
            s = Math.sin(p);
          const normal = unit(
            cross(
              [-a * s, b * c, 0],
              [
                (next[1] - last[1]) * c + (next[3] || 0) - (last[3] || 0),
                ((next[2] ?? next[1]) - (last[2] ?? last[1])) * s + (next[4] || 0) - (last[4] || 0),
                next[0] - last[0],
              ],
            ),
          );
          const ix = this.vertex([x + c * a, y + s * b, z], normal, color);
          if (i > 0) {
            const k = j + 1 === res ? ix + 1 - res : ix + 1;
            this.i.push(ix - res, k - res, ix, k - res, k, ix);
          }
        }
      }
      for (const end of [0, rows.length - 1]) {
        const start = base + end * res;
        for (let j = 1; j < res - 1; j++) {
          if (end) this.i.push(start, start + j, start + j + 1);
          else this.i.push(start, start + j + 1, start + j);
        }
      }
    }
    beam(a, b, r, color, res = 8, top = r) {
      const along = unit(sub(b, a)),
        u = unit(cross(Math.abs(along[2]) < 0.93 ? up : [0, 1, 0], along)),
        v = cross(along, u);
      const start = this.v.length / 13,
        lower = [],
        upper = [];
      for (let i = 0; i < res; i++) {
        const rad = add(scale(u, Math.cos((tau * i) / res)), scale(v, Math.sin((tau * i) / res)));
        lower.push(add(a, scale(rad, r)));
        upper.push(add(b, scale(rad, top)));
        this.vertex(lower[i], rad, color);
        this.vertex(upper[i], rad, color);
        const j = start + i * 2,
          k = start + ((i + 1) % res) * 2;
        this.i.push(j, k, j + 1, k, k + 1, j + 1);
      }
      this.face(upper, color);
      this.face(lower.reverse(), color);
    }
    cylinder(x, y, z, r, h, c, res = 12, r2 = r) {
      this.beam([x, y, z - h / 2], [x, y, z + h / 2], r, c, res, r2);
    }
    ball(x, y, z, w, d, h, c, res = 12, rows = 7) {
      const shape = [];
      for (let j = 0; j <= rows; j++) {
        const a = (j / rows - 0.5) * Math.PI;
        shape.push([z + h * Math.sin(a), w * Math.cos(a), d * Math.cos(a), x, y]);
      }
      this.loft(shape, c, res);
    }
    panel(x, y, z, w, h, c, a = 0, uv = [0, 0, 1, 1]) {
      if (a) return this.frame(x, y, z, a).panel(0, 0, 0, w, h, c, 0, uv);
      const [u, v, r, b] = uv;
      this.face(
        [
          [x - w / 2, y, z - h / 2],
          [x + w / 2, y, z - h / 2],
          [x + w / 2, y, z + h / 2],
          [x - w / 2, y, z + h / 2],
        ],
        c,
        [
          [u, v],
          [r, v],
          [r, b],
          [u, b],
        ],
      );
    }
    label(str, x, y, z, w, h, c = 'fff2da', power = 1, a = 0, font) {
      this.panel(x, y, z, w, h, pigment(c, power, 11), a, K.type.get(str, w / h, font));
    }
    finish() {
      if (!this.i.length) throw Error('Empty mesh ' + this.name);
      return {
        name: this.name,
        v: new Float32Array(this.v),
        i: this.v.length < 13 * 65536 ? new Uint16Array(this.i) : new Uint32Array(this.i),
      };
    }
  }
  async function unpack([name, bounds, mats, count, indices, data]) {
    const b64 = atob(data),
      bytes = new Uint8Array(b64.length);
    for (let i = 0; i < bytes.length; i++) bytes[i] = b64.charCodeAt(i);
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
    const raw = new Uint8Array(await new Response(stream).arrayBuffer());
    const wide = count >= 65536;
    if (raw.length !== count * 14 + indices * (wide ? 4 : 2)) throw Error('Invalid mesh ' + name);
    const v = new Float32Array(count * 13),
      i = wide ? new Uint32Array(indices) : new Uint16Array(indices);
    for (let k = 0; k < count; k++) {
      const p = k * 13,
        c = mats[raw[9 * count + k]];
      for (let a = 0; a < 3; a++) {
        const j = k + 2 * a * count;
        v[p + a] = bounds[a] + (bounds[a + 3] * (raw[j] + raw[count + j] * 256)) / 65535;
        v[p + a + 3] = ((raw[(a + 6) * count + k] << 24) >> 24) / 127;
        v[p + a + 6] = c[a] / 255;
      }
      v[p + 9] = c[3];
      v[p + 10] = c[4];
      v[p + 11] = (raw[count * 10 + k] + raw[count * 11 + k] * 256) / 65535;
      v[p + 12] = (raw[count * 12 + k] + raw[count * 13 + k] * 256) / 65535;
    }
    let last = 0;
    for (let j = 0; j < indices; j++) {
      const o = count * 14 + j;
      const diff =
        raw[o] +
        (raw[o + indices] << 8) +
        (wide ? (raw[o + indices * 2] << 16) | (raw[o + indices * 3] << 24) : 0);
      i[j] = last + diff;
      last = i[j];
    }
    return { name, v, i, bounds };
  }
  const random =
    (s = 1) =>
    () =>
      (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296;
  Object.assign(K, {
    tau,
    add,
    sub,
    scale,
    dot,
    cross,
    unit,
    between,
    up,
    axes,
    trs,
    id,
    mul,
    transform,
    pitch,
    roll,
    segment,
    view,
    project,
    ortho,
    pigment,
    glow,
    metal,
    wood,
    Mesh,
    TypeSheet,
    unpack,
    random,
  });
})();
