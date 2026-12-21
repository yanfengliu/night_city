(() => {
  const K = globalThis.Kasumi;
  const { pigment, wood, metal, glow, tau } = K;
  const brass = metal('ca9859'),
    oak = wood('b67c4c'),
    walnut = wood('714533'),
    ink = '1c3035',
    cream = 'f5e4c2';
  const spines = [
    '96413d',
    'd4a04c',
    '8ca9a6',
    '304459',
    'e3dbc3',
    '885463',
    'e2b76a',
    '397078',
    'c9cfaa',
    '1e575c',
    '8c413c',
    'dd7849',
    '273449',
  ];
  const cloth = (c) => pigment(c, 0, 9);
  const serif = '600 60px Georgia, serif';
  function table(b, x, y, z, w, d, top = oak) {
    b.box(x, y, z - 0.038, w, d, 0.076, top, 0.035);
    b.box(x, y, z - 0.109, w - 0.16, d - 0.16, 0.085, walnut, 0.022);
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        b.beam(
          [x + i * (w * 0.5 - 0.074), y + j * (d * 0.5 - 0.07), 0],
          [x + i * (w * 0.5 - 0.12), y + j * (d * 0.5 - 0.11), z - 0.08],
          0.031,
          walnut,
          8,
          0.043,
        );
      }
  }
  function plant(b, x, y, z, size = 1, c = 'b5573c', seed = 194) {
    const f = b.frame(x, y, z),
      random = K.random(seed);
    f.cylinder(0, 0, 0.122 * size, 0.101 * size, 0.242 * size, c, 14, 0.144 * size);
    f.cylinder(0, 0, 0.222 * size, 0.152 * size, 0.045 * size, c, 14);
    f.cylinder(0, 0, 0.237 * size, 0.14 * size, 0.008 * size, '4e3828', 14);
    for (let j = 0; j < 16; j++) {
      const a = j * 2.404,
        dx = Math.cos(a) * size,
        dy = Math.sin(a) * size;
      const r = random() * 0.148 + 0.097,
        h = (0.36 + 0.375 * random()) * size;
      const stem = [dx * r * 0.5, dy * r * 0.5, h * 0.86],
        tip = [dx * r * 1.4, dy * r * 1.4, h - 0.05 * size];
      f.beam([0, 0, 0.21 * size], stem, 0.005 * size, '658441', 5);
      const mid = [dx * r, dy * r, h];
      const g = ['406b41', '699744', '517b3d', '8aa556'][j % 4];
      for (const s of [-1, 1]) {
        const edge = [mid[0] - dy * 0.052 * s, mid[1] + dx * 0.052 * s, h - 0.021 * size];
        f.face([stem, edge, mid], g);
        f.face([tip, mid, edge], g);
      }
    }
  }
  function lamp(b, x, y, z, roof, shade = '387573', r = 0.225) {
    b.cylinder(x, y, (z + roof) * 0.5, 0.009, roof - z, ink, 6);
    b.cylinder(x, y, z + 0.15, 0.049, 0.12, brass);
    b.loft(
      [
        [z - 0.034, r * 0.93],
        [z, r],
        [z + 0.104, r * 0.45],
        [z + 0.124, r * 0.19],
      ],
      shade,
      24,
    );
    b.cylinder(x, y, z - 0.036, r * 0.94, 0.016, glow('ffdc9a', 2.2), 24);
    b.ball(x, y, z - 0.053, 0.046, 0.046, 0.061, glow('fff3c4', 2.3));
  }
  function mug(b, x, y, z, c = '26796f') {
    b.cylinder(x, y, z + 0.055, 0.039, 0.109, c, 16, 0.047);
    b.cylinder(x, y, z + 0.11, 0.043, 0.004, '47251e', 16);
    for (let i = 0; i < 8; i++) {
      const p = (a) => [x + 0.037 + 0.038 * Math.sin(a), y, z + 0.055 + 0.034 * Math.cos(a)];
      b.beam(p((i * Math.PI) / 8), p(((i + 1) * Math.PI) / 8), 0.0067, c, 6);
    }
  }
  function pile(b, x, y, z, n = 4, rot = 0.09) {
    for (let k = 0; k < n; k++) {
      const f = b.frame(x, y, z + k * 0.048, Math.sin(k * 17 + 4) * rot);
      f.box(0, 0, 0.024, 0.235, 0.17, 0.047, spines[(k * 7 + n) % spines.length], 0.006);
      f.box(0, -0.006, 0.024, 0.231, 0.164, 0.035, cream, 0.005);
    }
  }
  function shelf(b, x, y, z, width, rows, seed = 1, rot = 0) {
    const random = K.random(seed),
      f = b.frame(x, y, z, rot);
    const h = rows * 0.321 + 0.157;
    f.box(0, 0.147, h / 2, width, 0.03, h, walnut);
    for (const i of [-1, 1]) f.box((i * width) / 2, 0, h / 2, 0.045, 0.328, h, oak);
    f.box(0, 0.011, 0.066, width, 0.24, 0.132, walnut);
    for (let k = 0; k <= rows; k++) {
      const top = 0.142 + k * 0.321;
      f.box(0, 0, top, width, 0.334, 0.033, oak);
      if (k === rows) continue;
      if ((k + seed) % 3 === 0)
        f.box(0, -0.144, top + 0.292, width - 0.06, 0.012, 0.012, glow('ffda9b', 1.9));
      for (let a = -width * 0.5 + 0.03; a < width * 0.5 - 0.09;) {
        let w = random() * 0.039 + 0.026,
          ht = 0.181 + random() * 0.111;
        let c = spines[Math.floor(random() * spines.length)];
        const left = -0.12 + random() * 0.052;
        f.box(a + w * 0.5, left + 0.093, top + 0.017 + ht / 2, w, 0.186, ht, c);
        if (random() > 0.2)
          f.box(a + w * 0.5, left - 0.002, top + 0.017 + ht * 0.74, w * 0.65, 0.005, 0.011, cream);
        if (random() > 0.66)
          f.box(a + w * 0.5, left - 0.002, top + 0.017 + ht * 0.21, w * 0.68, 0.005, 0.037, 'e9d9b6');
        a += w + 0.004;
      }
    }
  }
  function print(b, x, y, z, w, h, title, sub, style = 0, angle = 0) {
    const f = b.frame(x, y, z, angle);
    const c = ['c5543b', '28485c', 'd0954a', '164f51', '815673'][style % 5];
    f.box(0, 0, 0, w, 0.055, h, walnut, 0.009);
    f.box(0, -0.031, 0, w * 0.93, 0.013, h * 0.945, cream);
    f.box(0, -0.039, h * 0.074, w * 0.833, 0.007, h * 0.682, c);
    const sun = style % 2 ? 'fde3a1' : 'f6be71';
    f.beam([w * 0.101, -0.043, h * 0.187], [w * 0.101, -0.046, h * 0.187], w * 0.192, sun, 32);
    const a = w * 0.416;
    f.face(
      [
        [-a, -0.048, -h * 0.265],
        [-a, -0.048, -h * 0.005],
        [-w * 0.127, -0.048, h * 0.133],
        [a, -0.048, -h * 0.265],
      ],
      '234555',
    );
    f.face(
      [
        [-a, -0.049, -h * 0.265],
        [w * 0.167, -0.049, 0.028 * h],
        [a, -0.049, -h * 0.143],
        [a, -0.049, -h * 0.265],
      ],
      '477675',
    );
    for (let i = 0; i < 3; i++)
      f.box(w * 0.023 * i, -0.053, h * (-0.163 - i * 0.04), w * (0.35 - 0.07 * i), 0.002, 0.006, 'edb669');
    f.label(title, 0, -0.041, -0.335 * h, w * 0.729, h * 0.076, '1e3637', 0.018, 0, serif);
    f.label(sub, 0, -0.041, -0.41 * h, w * 0.647, h * 0.028, c, 0.026);
  }
  function stool(b, x, y, z = 0.462, c = '236765') {
    b.cylinder(x, y, z - 0.033, 0.211, 0.065, c, 20);
    for (let j = 0; j < 4; j++) {
      const a = ((j + 0.5) * tau) / 4;
      b.beam(
        [x + 0.204 * Math.cos(a), y + 0.204 * Math.sin(a), 0],
        [x + 0.152 * Math.cos(a), y + 0.152 * Math.sin(a), z - 0.061],
        0.021,
        walnut,
        8,
        0.029,
      );
    }
  }
  Object.assign(K, {
    brass,
    oak,
    walnut,
    ink,
    cream,
    cloth,
    serif,
    spines,
    table,
    plant,
    lamp,
    mug,
    pile,
    shelf,
    printArt: print,
    stool,
  });
})();
