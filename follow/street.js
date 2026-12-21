// Both sides of the arcade are built in the same coordinates as the passage
// roof. Openings line up with Hana, the parcel lockers, Nami Court and Tide.
(() => {
  const K = globalThis.Kasumi;
  const { Mesh, pigment, wood, metal, glow, brass, oak, ink, cream, plant, serif, printArt, random, tau } = K;
  const pi = Math.PI;
  const shops = [
    ['M I N A T O', '港  •  COFFEE', 'b45d37', 'ffc27a'],
    ['M O R I', '森  •  GREENS', '105456', '91f1cc'],
    ['L U M A', '光  •  CAMERA', '2c4161', '85c6fa'],
    ['K I N U', '絹  •  STUDIO', '873437', 'ff9c85'],
    ['S E I K A', '青 果 市 場', '275243', 'd3e99a'],
    ['A M E', '雨  •  TEA', '35496a', 'a3eff2'],
    ['K O Y O', '紅 葉  •  BREAD', '7d4336', 'ffd483'],
    ['K A I', '海  •  MARKET', '254b65', '80d7ee'],
    ['M U G I', '麦  •  BAKERY', '854f34', 'ffd79e'],
    ['Y O R U', '夜  •  JAZZ', '443652', 'fa83b8'],
    ['S U Z U', '鈴  •  STATIONERY', '26616a', 'e3c082'],
    ['H I B I', '日 々  •  DAILY', '303e49', '99fff0'],
  ];
  const hours = [
    [6, 21],
    [8, 19],
    [10, 21],
    [11, 19],
    [6, 20],
    [7, 22],
    [6, 19],
    [6, 25],
    [6, 23],
    [18, 26],
    [9, 21],
    [0, 24],
  ];
  const bays = [];
  function shopOpen(slot, t) {
    const hour = (t / 3600) % 24,
      [start, end] = hours[slot];
    return (hour >= start && hour < end) || hour + 24 < end;
  }
  function display(f, slot, a, z, span, row, tone, rnd) {
    const key = (slot + row) % 3;
    const palette = [cream, 'e8ac5c', tone, '889687', 'cd5a4b'];
    const n = [0, 3, 7, 11].includes(slot) ? 5 : 3;
    for (let j = 0; j < n; j++) {
      const x = a + ((j - (n - 1) / 2) * span * 0.795) / n;
      const h = 0.108 + rnd() * 0.185,
        c = palette[Math.floor(rnd() * 5)];
      const y = -0.211;
      if (slot === 2) {
        // Camera bodies, viewfinders and stepped lens barrels.
        f.box(x, y, z + 0.11, 0.19, 0.117, 0.134, key === 1 ? '855240' : '24333d', 0.014);
        f.box(x + 0.012, y, z + 0.189, 0.094, 0.083, 0.037, metal('738183'));
        f.beam([x, y, z + 0.113], [x, y - 0.094, z + 0.113], 0.057, '101f2c', 12);
        f.beam([x, y - 0.094, z + 0.113], [x, y - 0.101, z + 0.113], 0.037, metal('709bab'), 12);
      } else if (slot === 1) {
        f.cylinder(x, y, z + 0.093, 0.046, 0.144, c, 8, 0.078);
        for (let i = -1; i < 2; i++)
          f.beam(
            [x, y, z + 0.151],
            [x + i * 0.068, y - 0.015, z + 0.164 + h * 0.719 - Math.abs(i) * 0.076],
            0.043,
            i ? '45794a' : '86b94d',
            5,
            0.009,
          );
      } else if (slot === 4 || slot === 6 || slot === 8) {
        const produce = slot === 4;
        f.box(x, y, z + 0.063, 0.219, 0.12, 0.083, 'a97149');
        for (const s of [-1, 1])
          f.ball(
            x + 0.052 * s,
            y,
            z + 0.141,
            produce ? 0.054 : 0.069,
            0.068,
            produce ? 0.055 : 0.043,
            produce ? ['cc4432', 'ed9131', 'bdd14c'][row] : key ? 'dc9144' : 'b06431',
            7,
            4,
          );
        if (!produce) f.ball(x, y, z + 0.204, 0.082, 0.069, 0.049, 'f7c66c', 8, 4);
      } else if (slot === 9) {
        const index = (j + key * 3 + row * 2) % 8;
        const u = (index % 4) * 0.25,
          v = Math.floor(index / 4) * 0.5;
        const w = span * 0.243;
        f.panel(x, y, z + 0.024 + w / 2, w, w, pigment('ffffff', 0.267, 6), 0, [
          u + 0.001,
          v + 0.001,
          u + 0.249,
          v + 0.499,
        ]);
      } else if (slot === 5) {
        f.cylinder(x, y, z + 0.157, 0.071, 0.258, c, 10);
        f.cylinder(x, y, z + 0.296, 0.077, 0.035, brass, 10);
        f.box(x, y - 0.069, z + 0.171, 0.068, 0.01, 0.12, 'fff1d9');
      } else if (slot === 3 || slot === 10) {
        for (let i = 0; i < 3; i++)
          f.box(x, y, z + 0.052 + i * 0.057, 0.152, 0.124, 0.051, palette[(j + key + i) % 5], 0.017);
      } else {
        f.box(x, y, z + 0.026 + h * 0.5, 0.105, 0.087, h, c);
        f.box(x, y - 0.046, z + 0.047 + h * 0.52, 0.082, 0.012, 0.039, 'ded2b5');
      }
    }
  }
  function bay(b, slot, i, width, seed) {
    const [brand, jp, tone, neon] = shops[slot];
    const f = b.frame(i * width + width / 2, 0, 0);
    const rnd = random((seed + 1) * 91 + i);
    const w = width - 0.118;
    const trim = metal('3b5359');
    f.box(0, 0.411, 2.089, w + 0.134, 0.814, 4.37, ink);
    f.box(0, 0.23, 5.1, w + 0.136, 0.408, 2.68, pigment('3e505c', 0, 3));
    f.box(0, -0.026, 1.506, w, 0.138, 2.978, tone);
    f.box(0, -0.104, 1.41, w - 0.246, 0.044, 2.23, '192e35');
    for (const s of [-1, 1]) {
      f.box((s * w) / 2, -0.072, 2.155, 0.177, 0.27, 4.328, trim);
      f.box(s * w * 0.486, -0.184, 0.354, 0.181, 0.101, 0.701, ink);
      f.box(s * w * 0.486, -0.216, 1.12, 0.026, 0.045, 0.801, glow(neon, 0.67));
    }
    const n = Math.ceil(w / 1.177),
      span = (w - 0.42) / n;
    const door = (slot + 1) % (n - 1);
    for (let j = 0; j < n; j++) {
      const a = -w / 2 + 0.208 + span * (j + 0.5);
      f.box(a, -0.143, 1.45, span - 0.076, 0.039, 2.086, '2a444b');
      if (j === door) {
        f.box(a, -0.171, 1.287, span - 0.172, 0.06, 2.537, brass);
        f.box(a, -0.21, 1.286, span - 0.218, 0.047, 2.465, '1f353a');
        f.box(a, -0.23, 1.52, span - 0.319, 0.023, 1.618, glow('597674', 0.14));
        f.box(a + span * 0.26, -0.266, 1.23, 0.027, 0.067, 0.561, brass);
        f.box(a, -0.251, 2.033, span - 0.414, 0.011, 0.034, glow(neon, 1.15));
        const label = hours[slot].map((t) => String(t % 24).padStart(2, '0') + ':00').join(' – ');
        f.label(slot === 11 ? 'OPEN   24 H' : label, a, -0.264, 1.483, 0.482, 0.068, cream, 0.65);
        bays.push({
          slot,
          side: f.yaw,
          position: f.pt(0, -0.335, 0),
          door: f.pt(a, -0.274, 1.682),
          width: w - 0.17,
        });
        continue;
      }
      f.box(a, -0.176, 2.344, span - 0.141, 0.048, 0.05, glow(neon, 1.111));
      if ((slot + j + seed) % 6 === 2) {
        const col = (slot + j + seed + i * 3) % 4;
        f.panel(a, -0.171, 1.443, span - 0.147, 1.81, pigment('ffffff', 0.785, 12), 0, [
          col * 0.25 + 0.002,
          0.003,
          col * 0.25 + 0.248,
          0.997,
        ]);
        continue;
      }
      for (let row = 0; row < 3; row++) {
        const z = 0.581 + row * 0.536;
        f.box(a, -0.227, z, span - 0.094, 0.166, 0.041, oak);
        display(f, slot, a, z, span, row, tone, rnd);
      }
      f.box(a, -0.321, 1.458, span - 0.091, 0.013, 1.973, pigment('688b91', 0, 4));
    }
    f.box(0, -0.141, 2.872, w + 0.01, 0.281, 0.662, ink, 0.043);
    f.box(0, -0.293, 2.87, w - 0.161, 0.038, 0.559, tone, 0.011);
    f.label(brand, -w * 0.158, -0.317, 2.907, w * 0.38, 0.289, neon, 1.751, 0, slot % 2 ? serif : undefined);
    f.label(jp, w * 0.247, -0.318, 2.864, w * 0.237, 0.112, 'ffe8c5', 0.942);
    f.box(0, -0.337, 2.58, w - 0.076, 0.06, 0.03, glow(neon, 1.19));
    f.box(0, -0.316, 3.28, w + 0.092, 0.709, 0.133, tone);
    for (let k = 0; k < 14; k++)
      f.box(-w * 0.49 + k * w * 0.075, -0.673, 3.199, 0.03, 0.043, 0.154, k % 2 ? cream : neon);
    f.box(0, -0.648, 3.107, w, 0.053, 0.157, tone);
    f.box(0, -0.682, 3.054, w, 0.038, 0.029, glow(neon, 1.31));
  }
  function streetModels(add) {
    bays.length = 0;
    const grate = new Mesh('Rolling grille');
    for (let j = 0; j < 19; j++) grate.box(0, 0, 0.241 + j * 0.122, 1, 0.022, 0.043, metal('284249'));
    for (let j = 0; j < 18; j++)
      grate.box(-0.471 + 0.0555 * j, 0, 1.34, 0.002, 0.021, 2.197, metal('475459'));
    grate.box(0, 0, 0.208, 1, 0.036, 0.072, ink);
    add(grate);
    const now = new Mesh('Open sign');
    now.box(0, 0, 0, 0.374, 0.024, 0.146, ink, 0.009);
    now.label('O P E N', 0, -0.014, 0.002, 0.311, 0.071, '83fcca', 1.676);
    add(now);
    const row = (name, x0, x1, side, list, seed) => {
      const b = new Mesh(name);
      const f = b.frame(side < 0 ? x1 : x0, side < 0 ? 81.459 : 86.894, 0, side < 0 ? pi : 0);
      for (let i = 0; i < list.length; i++) bay(f, list[i], i, (x1 - x0) / list.length, seed);
      add(b);
    };
    row('Pier south', -199.917, -160.222, -1, [3, 6, 5, 9, 0], 2);
    row('Central south', -158.611, -115.531, -1, [11, 1, 4, 7, 2, 8], 6);
    row('Market south', -106.27, -62.977, -1, [11, 10, 5, 8, 1, 0], 7);
    row('Pier north', -199.929, -158.932, 1, [11, 2, 5, 6, 1, 8], 3);
    row('Central north', -156.198, -119.976, 1, [7, 11, 9, 0, 10], 8);
    row('Market north', -103.494, -58.623, 1, [6, 2, 9, 7, 11, 3], 9);
    const b = new Mesh('Streets');
    const stone = pigment('59626a', 0, 2);
    b.box(-84.011, 106.036, -0.289, 257.898, 176, 0.491, '3a454b');
    b.box(-265.47, 105, -0.291, 61.478, 190, 0.49, '39484a');
    b.box(-131.09, 84.08, -0.22, 156.891, 6.31, 0.411, stone);
    b.box(-51.264, 84.1, -0.164, 11.291, 4.638, 0.327, stone);
    for (let i = 0; i < 17; i++) {
      b.box(-56.328 + i * 0.658, 84.522, 0.004, 0.603, 0.14, 0.007, 'eab34d');
      b.box(-56.328 + i * 0.658, 82.241, 0.004, 0.603, 0.103, 0.007, '8b918b');
    }
    for (let j = 0; j < 9; j++) b.box(-44.36, 81.68 + 0.61 * j, -0.012, 5.125, 0.222, 0.074, 'dad1b1');
    for (let k = 0; k < 2; k++) {
      const f = b.frame(-45.492, 82.34 + 4.174 * k, 0);
      f.box(0, 0, 1.985, 0.18, 0.214, 4.107, ink);
      f.box(0, 0, 3.86, 0.276, 0.754, 0.442, glow('ffc876', 2.171));
    }
    const sign = b.frame(-48.7, 84.336, 0, pi / 2);
    for (const s of [-1, 1]) sign.box(s * 2.407, 0, 1.986, 0.17, 0.207, 3.991, ink);
    sign.box(0, 0, 3.511, 5.182, 0.243, 1.114, ink, 0.031);
    sign.label('M07   /    KASUMI CENTRAL', 0, -0.131, 3.695, 4.48, 0.333, 'ffd899', 2.077);
    sign.label('改 札    0 7      •      T R A I N S     →', 0, -0.131, 3.221, 3.53, 0.182, '96fce6', 1.573);
    // Narrow support bays at the back of the vending street.
    for (const s of [-1, 1]) {
      b.box(-109.5 + s * 5.46, 102.695, 2.505, 0.283, 6.235, 5.299, '405357');
      for (let i = 0; i < 5; i++) {
        b.box(-109.5 + s * 5.318, 100.476 + 1.041 * i, 1.443, 0.188, 0.964, 2.853, '243b42');
        for (let j = 0; j < 8; j++)
          b.box(-109.5 + s * 5.187, 100.476 + 1.041 * i, 0.329 + 0.291 * j, 0.047, 0.829, 0.036, '476168');
      }
    }
    b.box(-109.49, 109.463, 11.724, 10.946, 0.31, 23.515, '394654');
    for (let j = 0; j < 2; j++) {
      // Open lane at ground level with two enclosed service floors above.
      b.box(-109.52, 101.303, 5.832 + j * 3.125, 10.933, 9.607, 2.983, pigment('4c5f64', 0, 3));
      b.box(-109.52, 101.302, 7.347 + j * 3.124, 10.962, 9.694, 0.169, '233c46');
      b.box(-109.52, 96.404, 7.263 + j * 3.125, 10.856, 0.097, 0.042, glow('8ee0da', 1.03));
    }
    b.box(-109.531, 102.967, 23.363, 10.943, 13.004, 3.245, pigment('44595f', 0, 3));
    b.box(-109.532, 102.967, 25.102, 11.262, 13.328, 0.381, metal('394951'));
    b.box(-109.5, 107.683, 26.101, 3.108, 3.012, 2.075, '243844');
    // Trackside retaining wall, warehouse windows and a mural face the south windows.
    b.box(-125.054, 68.983, 3.012, 150.32, 0.513, 6.119, '425159');
    for (let j = 0; j < 52; j++) {
      const x = -198.296 + 2.819 * j;
      b.box(x, 69.294, 2.393, 2.602, 0.112, 3.827, '273946');
      b.box(x, 69.385, 3.541, 2.361, 0.077, 1.172, glow(j % 4 ? '558080' : 'fdc576', 0.36));
      b.box(x, 69.441, 2.855, 2.512, 0.093, 0.091, brass);
      for (let i = 0; i < 7; i++) b.box(x, 69.413, 0.658 + i * 0.309, 2.433, 0.125, 0.047, '4f6674');
    }
    for (let i = 0; i < 4; i++) {
      const x = -54.154 - i * 7.097;
      b.panel(x, 69.532, 2.588, 5.688, 2.799, pigment('ffffff', 0.55, 13), pi, [
        0.001,
        i * 0.25 + 0.001,
        0.999,
        i * 0.25 + 0.249,
      ]);
    }
    // Taxi plaza. Repeated structural ribs create a terminus for the long east view.
    b.box(-37.942, 96.411, 8.804, 1.166, 49.916, 17.904, '263748');
    for (let j = 0; j < 10; j++) {
      b.box(-38.619, 76.744 + j * 4.121, 5.021, 0.773, 3.947, 10.114, '3a4a50');
      b.box(-39.072, 76.744 + j * 4.121, 4.934, 0.212, 3.481, 8.603, pigment('536774', 0, 3));
      b.box(-39.167, 76.744 + j * 4.121, 2.919, 0.308, 3.452, 0.122, glow('ffc579', 1.481));
    }
    b.panel(
      -39.413,
      87.287,
      6.267,
      5.333,
      9.183,
      pigment('ffffff', 0.987, 12),
      -pi / 2,
      [0.252, 0.003, 0.497, 0.998],
    );
    add(b);
  }
  function fronts(frame) {
    const h = frame.hero;
    for (const b of bays) {
      if (Math.abs(b.position[0] - h.x) > 63 || Math.abs(h.y - 84) > 39) continue;
      if (shopOpen(b.slot, h.t)) frame.put('Open sign', K.trs(...b.door, b.side));
      else frame.put('Rolling grille', K.trs(...b.position, b.side, b.width, 1, 1));
    }
  }
  Object.assign(K, { streetModels, fronts, shopOpen });
})();
