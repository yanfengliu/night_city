// Tide Books occupies the bay immediately east of Central's third pier.
(() => {
  const K = globalThis.Kasumi;
  const {
    Mesh,
    glow,
    metal,
    wood,
    trs,
    oak,
    walnut,
    brass,
    ink,
    cream,
    serif,
    table,
    plant,
    lamp,
    mug,
    pile,
    shelf,
    stool,
    printArt,
  } = K;
  const pi = Math.PI;
  const sea = '155455',
    deep = '173c41',
    ochre = 'd8994a',
    paper = 'f0ddb6';
  function counter(b) {
    const f = b.frame(-58.972, 78.957, 0);
    f.box(0, 0, 0.477, 3.127, 0.592, 0.936, deep, 0.033);
    f.box(0, 0, 0.952, 3.262, 0.652, 0.079, oak, 0.035);
    for (let j = 0; j < 28; j++) f.box(-1.501 + j * 0.111, 0.293, 0.469, 0.061, 0.058, 0.835, sea);
    f.box(0, 0.328, 0.844, 3.066, 0.016, 0.017, glow('ffcf84', 1.7));
    f.box(0, 0.33, 0.085, 3.089, 0.054, 0.054, brass);
    f.box(0, 0.351, 0.491, 1.863, 0.067, 0.411, deep, 0.027);
    f.label('潮    TIDE  BOOKS', 0, 0.398, 0.498, 1.568, 0.201, 'ffdb93', 1.048, pi, serif);
    const till = f.frame(0.19, -0.04, 0.993);
    till.box(0, 0, 0.044, 0.426, 0.264, 0.082, ink, 0.014);
    till.box(0, 0, 0.128, 0.131, 0.151, 0.147, metal('545a56'));
    till.box(0, 0, 0.241, 0.362, 0.101, 0.243, ink, 0.016);
    till.box(0, -0.053, 0.241, 0.328, 0.011, 0.201, glow('95cfc5', 0.76));
    till.label('07.50', 0.066, -0.063, 0.287, 0.127, 0.034, '294e4f', 0.15);
    for (let i = 0; i < 3; i++) till.box(-0.009, -0.065, 0.247 - i * 0.027, 0.223, 0.013, 0.009, '44675d');
    till.label('K A S U M I', 0, 0.055, 0.237, 0.21, 0.029, 'd9d2b9', 0.29, pi);
    f.box(0.599, 0.213, 1.041, 0.181, 0.129, 0.101, '456369', 0.016);
    f.box(0.599, 0.213, 1.097, 0.156, 0.105, 0.019, glow('68bbac', 0.68));
    for (let k = 0; k < 4; k++) f.box(0.563 + k * 0.024, 0.187, 1.108, 0.015, 0.012, 0.004, cream);
    f.box(0.136, -0.279, 1.008, 0.431, 0.144, 0.033, '26383c', 0.008);
    for (let row = 0; row < 4; row++)
      for (let key = 0; key < 12; key++)
        f.box(
          -0.054 + 0.034 * key,
          -0.321 + 0.029 * row,
          1.03,
          0.03,
          0.025,
          0.013,
          key === 11 ? '248278' : 'dbc8a5',
          0.002,
        );
    pile(f, -1.214, 0.05, 0.994, 2);
    pile(f, -0.811, 0.011, 0.994, 4);
    f.cylinder(-0.402, 0.074, 1.07, 0.059, 0.155, 'ba7041');
    for (let j = 0; j < 9; j++)
      f.beam(
        [-0.407, 0.054, 1.037],
        [-0.431 + j * 0.012, 0.112 - j * 0.009, 1.19 + (j % 3) * 0.023],
        0.0058,
        j % 3 ? 'd88943' : '353251',
      );
    plant(f, 1.264, 0.077, 1, 0.75, ochre);
    f.box(0.994, 0.106, 1.127, 0.212, 0.079, 0.261, 'eee6d0', 0.011);
    f.label('栞', 0.994, 0.15, 1.151, 0.105, 0.093, '2f5657', 0.178, pi);
    f.label('BOOKMARKS', 0.994, 0.15, 1.055, 0.165, 0.019, '2f5657', 0.1, pi);
  }
  function displays(b) {
    // Freestanding island with fiction on the east and poetry on the west.
    b.box(-54.943, 77.589, 0.749, 1.14, 2.04, 1.503, walnut);
    for (const s of [-1, 1]) {
      shelf(b, -54.943 + 0.537 * s, 77.589, 0, 2.043, 4, s > 0 ? 15 : 44, (s * pi) / 2);
      const f = b.frame(-54.943 + 0.638 * s, 77.589, 1.566, (s * pi) / 2);
      f.box(0, 0, 0, 2.141, 0.173, 0.221, sea, 0.011);
      f.label(
        s > 0 ? 'F I C T I O N     /     小 説' : 'P O E T R Y     /     詩',
        0,
        -0.094,
        0.001,
        1.451,
        0.102,
        'ffdea8',
        0.584,
      );
    }
    b.box(-54.94, 77.589, 1.451, 1.377, 2.114, 0.057, oak);
    for (let i = 0; i < 4; i++) pile(b, -54.831, 76.936 + 0.419 * i, 1.485, 3 + (i % 2));
    plant(b, -55.289, 77.049, 1.483, 0.829, 'ecdbc0');
    table(b, -52.21, 77.787, 0.741, 0.986, 1.253);
    for (let k = 0; k < 6; k++)
      pile(b, -52.451 + 0.427 * (k % 2), 77.365 + Math.floor(k / 2) * 0.388, 0.754, 3 + (k % 4));
    table(b, -54.851, 80.229, 0.826, 2.222, 0.36);
    for (let j = 0; j < 6; j++) {
      const f = b.frame(-55.701 + j * 0.346, 80.213, 0.829);
      if (j % 2) pile(f, 0, 0, 0, j);
      else
        printArt(
          f,
          0,
          0,
          0.196,
          0.271,
          0.379,
          ['MIDNIGHT', '', 'THE QUAY', '', 'TIDE'][j],
          'KASUMI PRESS',
          j,
          pi,
        );
    }
    // A tea bench facing the tracks and the returns cart beside the pier.
    table(b, -51.978, 74.629, 0.833, 2.539, 0.641);
    mug(b, -51.539, 74.809, 0.834, 'bd523a');
    pile(b, -52.608, 74.672, 0.835, 2);
    plant(b, -52.941, 74.614, 0.836, 0.644, '598584');
    stool(b, ...K.stops.lunch, 0.47, deep);
    for (let i = 0; i < 2; i++) {
      const f = b.frame(-59.732 + 1.688 * i, 74.844, 0);
      for (let j = 0; j < 3; j++) f.box(0, 0, 0.214 + j * 0.343, 1.462, 0.438, 0.06, oak, 0.017);
      for (const s of [-1, 1]) {
        f.box(s * 0.726, 0, 0.569, 0.033, 0.461, 1.038, sea);
        f.beam([s * 0.644, -0.061, 0.103], [s * 0.644, 0.061, 0.103], 0.097, ink, 14);
      }
      for (let j = 0; j < 4; j++) {
        pile(f, -0.454 + j * 0.31, 0, 0.251, 4 + (j % 2));
        pile(f, -0.478 + j * 0.311, 0.029, 0.591, 3 + (j % 3));
        if (j % 2 !== i) pile(f, -0.478 + j * 0.311, 0.019, 0.935, 2 + j);
      }
      f.box(0, 0.229, 0.795, 1.455, 0.019, 0.232, deep);
      f.label(i ? '返 却    /    RETURNS' : 'DELIVERIES', 0, 0.242, 0.797, 1.097, 0.092, 'ffdd9f', 0.58, pi);
    }
    const basket = b.frame(-60.041, 76.454, 0);
    basket.box(0, 0, 0.304, 0.517, 0.506, 0.614, 'c49659', 0.021);
    basket.box(0, 0, 0.381, 0.532, 0.518, 0.078, walnut);
    pile(basket, 0, 0, 0.616, 4);
  }
  function booksModels(add) {
    const build = (name, fn) => {
      const b = new Mesh(name);
      fn(b);
      add(b);
    };
    build('Tide floor', (b) => {
      b.box(-56.473, 77.986, -0.133, 12.916, 8.131, 0.251, deep);
      for (let i = 0; i < 31; i++)
        for (let j = 0; j < 5; j++) {
          b.box(
            -61.592 + j * 2.56,
            74.126 + i * 0.256,
            -0.018,
            2.556,
            0.254,
            0.036,
            wood(['c09163', 'ba8356', 'b78251', 'b17d4f', 'ca9662'][(i * 13 + j * 2 + (j % 3) * i) % 5]),
          );
        }
      b.box(-61.662, 81.204, 0.009, 1.807, 1.037, 0.018, '155658', 0.034);
      for (let k = 0; k < 26; k++) b.box(-62.419 + k * 0.059, 81.205, 0.023, 0.017, 0.966, 0.009, '387571');
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 4; i++)
          lamp(
            b,
            -61.318 + i * 3.257,
            75.794 + j * 2.36,
            2.676 + (j % 2) * 0.138,
            3.823,
            j % 2 ? sea : ochre,
            0.228,
          );
      counter(b);
      displays(b);
      for (let i = 0; i < 3; i++) lamp(b, -60.126 + 1.122 * i, 78.953, 2.174, 3.855, '233e41', 0.173);
      plant(b, -60.285, 81.474, 0.004, 1.196, 'b55f42');
    });
    build('Tide shelves', (b) => {
      b.box(-50.117, 77.984, 1.966, 0.204, 8.216, 3.954, sea);
      for (let j = 0; j < 5; j++) shelf(b, -50.413, 75.004 + 1.481 * j, 0, 1.452, 7, 7 + j, -pi / 2);
      b.box(-62.854, 78.051, 1.951, 0.202, 8.19, 3.933, sea);
      for (let j = 0; j < 2; j++) shelf(b, -62.541, 74.976 + 1.282 * j, 0, 1.242, 7, 14 + j, pi / 2);
      printArt(
        b,
        -62.701,
        78.316,
        1.583,
        1.302,
        1.872,
        'LETTERPRESS',
        'THE   BOOK   TRADE   /   KASUMI',
        2,
        pi / 2,
      );
      b.label('TIDE    /    潮', -62.717, 80.716, 2.557, 1.581, 0.322, 'eab474', 0.83, pi / 2, serif);
      b.label('旅 行    /    TRAVEL', -50.531, 76.141, 2.796, 2.538, 0.197, 'f9d69a', 0.94, -pi / 2);
      b.label('ART    /    芸 術', -50.531, 79.836, 2.796, 2.262, 0.197, 'f9d69a', 0.94, -pi / 2);
    });
    build('Tide south', (b) => {
      b.box(-59.682, 74.033, 1.899, 6.488, 0.18, 3.839, deep);
      b.box(-53.221, 74.028, 0.421, 6.368, 0.211, 0.851, deep);
      b.box(-53.221, 74.028, 3.351, 6.368, 0.211, 1.009, deep);
      for (let j = 0; j < 6; j++) b.box(-56.316 + 1.215 * j, 74.043, 1.874, 0.074, 0.135, 2.689, brass);
      b.box(-53.17, 74.149, 0.85, 6.471, 0.381, 0.076, walnut);
      for (let i = 0; i < 3; i++)
        printArt(
          b,
          -61.396 + i * 1.969,
          74.168,
          2.263,
          1.06,
          1.5,
          ['THE PORT', 'MONSOON', 'NEKO'][i],
          'EDITION   /   0' + (3 + i),
          i + 1,
          pi,
        );
    });
    build('Tide front', (b) => {
      // Two-sided shopfront. The glass leaves retract into the window pockets.
      b.box(-56.433, 81.98, 3.297, 12.933, 0.304, 1.266, sea);
      b.box(-56.41, 82.117, 3.859, 12.991, 0.394, 0.144, brass);
      b.box(-56.401, 82.193, 2.736, 12.94, 0.503, 0.114, walnut);
      b.box(-56.41, 82.438, 2.707, 12.907, 0.037, 0.03, glow('ffcf84', 1.74));
      b.label('潮   T I D E   B O O K S', -56.186, 82.146, 3.322, 5.481, 0.569, 'ffe1ac', 1.598, pi, serif);
      b.label('07    /    CENTRAL', -61.47, 82.149, 3.317, 2.071, 0.23, '82e4d2', 1.037, pi);
      b.label('本    と    文    具', -51.882, 82.146, 3.306, 1.866, 0.244, 'ffdfb5', 1.081, pi);
      b.label(
        'T I D E   B O O K S    /    潮',
        -56.48,
        81.821,
        3.137,
        4.223,
        0.336,
        'f2bd78',
        1.198,
        0,
        serif,
      );
      for (const x of [-62.769, -62.458, -60.918, -59.266, -57.511, -55.692, -53.859, -52.018, -50.103]) {
        b.box(x, 81.987, 1.349, 0.089, 0.181, 2.714, deep);
        b.box(x, 82.077, 1.364, 0.026, 0.01, 2.654, brass);
      }
      b.box(-55.503, 81.969, 0.258, 10.853, 0.215, 0.517, sea);
      b.box(-55.503, 81.974, 0.541, 10.865, 0.35, 0.071, walnut);
      b.box(-55.503, 81.986, 2.29, 10.839, 0.078, 0.078, deep);
      b.box(-62.627, 81.947, 1.354, 0.277, 0.266, 2.719, deep);
      for (let j = 0; j < 2; j++) {
        b.box(-59.946 + 1.632 * j, 81.824, 0.81, 1.462, 0.281, 0.48, oak);
        for (let q = 0; q < 4; q++) pile(b, -60.435 + 1.632 * j + 0.327 * q, 81.808, 1.05, q + 2);
      }
      printArt(b, -52.93, 82.097, 1.593, 0.855, 1.231, 'THE QUAY', 'AUTHOR   NIGHT   /   19.00', 3, pi);
      plant(b, -51.055, 81.704, 0.579, 0.996, 'b86544');
    });
    build('Book door', (b) => {
      b.box(0, 0, 0.415, 0.765, 0.064, 0.83, sea);
      for (const s of [-1, 1]) b.box(0.359 * s, 0, 1.698, 0.041, 0.062, 1.98, brass);
      b.box(0, 0, 1.109, 0.744, 0.056, 0.057, sea);
      b.box(0, 0, 2.603, 0.756, 0.071, 0.095, sea);
      b.label('T I D E', 0, 0.038, 0.535, 0.581, 0.106, 'ffebb7', 0.306, pi, serif);
    });
    build('Tide roof', (b) => {
      b.box(-56.5, 78.06, 3.898, 13.339, 8.376, 0.199, 'ded2b6');
      for (let j = 0; j < 9; j++) b.box(-62.79 + j * 1.586, 78.01, 3.727, 0.154, 7.93, 0.148, walnut);
      b.box(-56.345, 78.023, 6.9, 13.428, 7.944, 5.833, deep);
      for (let i = 0; i < 8; i++) {
        b.box(-61.822 + 1.584 * i, 82.046, 6.679, 1.397, 0.17, 2.977, '2e434a');
        b.box(-61.823 + 1.584 * i, 82.14, 6.56, 1.123, 0.064, 2.394, glow(i % 3 ? '447372' : 'ad7d56', 0.3));
      }
    });
  }
  function bookshop(frame) {
    const { hero, eye, people } = frame;
    const near = hero.x > -85 && hero.y < 94;
    const inside = hero.y < 82 && hero.x > -63 && hero.x < -50;
    const high = eye[2] > 3.441 && inside;
    frame.put('Tide front');
    if (!high) frame.put('Tide roof');
    if (!near) return;
    frame.put('Tide floor');
    frame.put('Tide shelves');
    if (!inside || eye[1] > 74.1) frame.put('Tide south');
    let open = 0;
    for (const a of people) {
      const d = Math.hypot(a.x + 61.68, a.y - 81.966);
      if (a.moving) open = Math.max(open, K.smooth((1.373 - d) / 0.803));
    }
    for (const s of [-1, 1]) frame.put('Book door', trs(-61.687 + s * (0.381 + 0.777 * open), 81.878, 0));
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 4; i++)
        frame.lamp(-61.318 + i * 3.257, 75.794 + j * 2.36, 2.565, 4.77, [3.609, 2.625, 1.705]);
    frame.lamp(-59.293, 78.913, 2.104, 3.163, [1.655, 1.289, 0.728]);
    frame.lamp(-53.157, 74.056, 1.99, 5, [2.155, 2.596, 3.515]);
  }
  Object.assign(K, { booksModels, bookshop });
})();
