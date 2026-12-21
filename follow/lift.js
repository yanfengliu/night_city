// Cab, landing doors and indicators all read the same reservation timeline.
(() => {
  const K = globalThis.Kasumi;
  const { Mesh, trs, glow, metal, oak, brass, ink, cream, lamp, plant, printArt, clamp, smooth } = K;
  const pi = Math.PI,
    steel = metal('738185'),
    wall = 'a0b7ac',
    trim = '1c4b4e',
    light = glow('ffedc3', 1.65);
  const levels = [0, ...K.leads.map((p) => p.home)];
  function liftModels(add) {
    const build = (name, fn) => {
      const b = new Mesh(name);
      fn(b);
      add(b);
    };
    build('Gallery', (b) => {
      b.box(-109.53, 105.122, -0.081, 10.901, 2.739, 0.159, '354d4c');
      for (let i = 0; i < 16; i++)
        for (let j = 0; j < 4; j++)
          b.box(-114.621 + 0.681 * i, 104.112 + j * 0.651, 0, 0.678, 0.647, 0.009, '76837e');
      for (const s of [-1, 1]) {
        b.box(-109.537 + s * 5.359, 105.124, 1.609, 0.163, 2.737, 3.225, trim);
        b.box(-109.5 + s * 5.194, 105.131, 1.307, 0.101, 1.091, 2.598, ink);
        for (let j = 0; j < 3; j++)
          b.box(-109.5 + s * 5.136, 105.131, 0.319 + j * 0.098, 0.011, 0.932, 0.029, brass);
        b.box(-109.539, 105.045 + s * 1.068, 0.014, 10.453, 0.051, 0.012, brass);
      }
      plant(b, -114.199, 104.438, 0, 1.41, ink);
      b.box(-113.565, 106.431, 1.613, 2.703, 0.152, 3.226, wall);
      b.box(-105.441, 106.431, 1.613, 2.692, 0.152, 3.226, wall);
      printArt(b, -113.359, 106.316, 1.683, 0.823, 1.241, 'KASUMI', 'DISTRICT 09   /   NAMI', 2);
      for (let j = 0; j < 5; j++) {
        b.box(-106.377 + j * 0.355, 106.187, 1.211, 0.321, 0.266, 0.363, steel, 0.01);
        b.box(-106.377 + j * 0.355, 106.047, 1.301, 0.257, 0.032, 0.047, ink);
      }
      for (let i = 0; i < 3; i++) lamp(b, -113.091 + 3.53 * i, 105.097, 2.847, 3.267, '234743', 0.159);
    });
    build('Gallery ceiling', (b) => b.box(-109.523, 105.106, 3.323, 10.914, 2.924, 0.182, 'dddece'));
    build('Ground entrance', (b) => {
      b.box(-109.5, 106.233, 3.632, 10.816, 0.286, 1.542, trim);
      b.box(-109.5, 105.23, 3.341, 10.811, 2.001, 0.218, oak);
      for (const s of [-1, 1]) {
        b.box(-109.5 + 4.076 * s, 106.491, 1.553, 2.858, 0.337, 3.123, '435455');
        b.box(-109.5 + 4.078 * s, 105.638, 1.573, 0.223, 1.717, 3.146, '365759');
        b.box(-109.5 + 3.821 * s, 105.668, 1.561, 0.075, 1.697, 3.12, oak);
        plant(b, -109.5 + 3.145 * s, 105.852, 0, 1.52, trim);
        b.box(-109.5 + 3.256 * s, 104.261, 3.474, 2.496, 0.399, 0.541, ink);
        b.box(-109.5 + 3.256 * s, 104.102, 3.496, 2.323, 0.102, 0.137, light);
      }
      b.box(-109.5, 104.291, 3.482, 4.337, 0.26, 0.584, ink);
      b.label('波    N A M I    H O U S E', -109.5, 104.141, 3.496, 3.571, 0.316, 'ffda99', 2.19);
      b.box(-109.5, 105.946, 3.197, 2.455, 0.118, 0.046, light);
      b.label('G    /   0 9', -111.292, 106.247, 1.852, 0.692, 0.18, 'ffddb8', 1.39);
    });
    build('Lift landing', (b) => {
      const f = b.frame(-109.5, 106.448, 0);
      for (const s of [-1, 1]) {
        f.box(s * 1.805, 0, 1.551, 1.713, 0.212, 3.12, trim);
        for (let i = 0; i < 11; i++)
          f.box(s * (1.156 + i * 0.14), -0.133, 1.546, 0.083, 0.077, 3.121, '28555a');
        f.box(s * 0.98, -0.044, 1.317, 0.164, 0.247, 2.644, steel);
        f.box(s * 0.862, -0.032, 1.343, 0.031, 0.248, 2.686, glow('80ffda', 1.28));
      }
      f.box(0, 0, 2.853, 2.028, 0.225, 0.511, trim);
      f.box(0, -0.096, 2.604, 2.078, 0.208, 0.136, steel);
      f.box(0, -0.172, 2.806, 1.315, 0.11, 0.25, ink);
      f.label('E L E V A T O R', 0, -0.235, 2.812, 1.093, 0.108, 'ffe3b3', 1.266);
      f.box(1.319, -0.191, 1.4, 0.211, 0.05, 0.601, ink);
      f.box(1.319, -0.22, 1.539, 0.157, 0.018, 0.121, '112428');
      f.beam([1.32, -0.228, 1.286], [1.32, -0.253, 1.286], 0.051, glow('8df6d5', 1.421), 16);
      f.box(0, -0.013, 0.009, 1.921, 0.292, 0.024, steel);
    });
    build('Lift leaf', (b) => {
      b.box(0, 0, 1.269, 0.881, 0.079, 2.535, steel);
      for (const s of [-1, 1]) {
        b.box(0, 0.043 * s, 1.267, 0.808, 0.012, 2.503, metal('96a8a6'));
        b.box(0, 0.052 * s, 1.652, 0.627, 0.006, 0.043, brass);
        b.box(0, 0.052 * s, 0.197, 0.637, 0.012, 0.022, trim);
      }
    });
    build('Cab', (b) => {
      const f = b.frame(-109.5, 107.711, 0);
      f.box(0, 0.03, -0.073, 2.748, 2.58, 0.148, '243f43');
      f.box(0, 0.04, 0.006, 2.454, 2.405, 0.01, '695850');
      f.box(0, 1.25, 1.416, 2.643, 0.131, 2.832, '22494d');
      for (let i = 0; i < 16; i++) f.box(-1.164 + i * 0.155, 1.156, 1.342, 0.131, 0.052, 2.642, '3f6360');
      f.box(0, 1.083, 1.81, 1.888, 0.114, 0.842, ink, 0.041);
      f.label('N A M I', -0.26, 1.011, 1.894, 1.007, 0.224, 'fed9a4', 0.81);
      f.label('D I S T R I C T     0 9', -0.26, 1.011, 1.636, 0.944, 0.093, 'afeddd', 1.087);
      f.box(0.392, 1.011, 1.805, 0.006, 0.008, 0.498, brass);
      f.label('F L O O R', 0.65, 1.011, 1.63, 0.308, 0.063, 'e5ece0', 1.08);
      for (const s of [-1, 1]) {
        f.box(1.34 * s, 0, 1.397, 0.106, 2.514, 2.79, oak);
        f.box(1.279 * s, 0, 1.596, 0.029, 2.178, 1.768, '567470');
        f.box(1.241 * s, 0, 2.516, 0.056, 2.161, 0.049, light);
        f.box(1.234 * s, 0, 0.919, 0.067, 2.206, 0.063, brass);
        f.box(1.105 * s, -1.221, 1.363, 0.452, 0.093, 2.708, ink);
        f.box(1.095 * s, -1.155, 1.434, 0.184, 0.047, 0.879, steel);
        for (let j = 0; j < 6; j++)
          f.beam(
            [1.096 * s, -1.119, 1.138 + j * 0.111],
            [1.096 * s, -1.093, 1.138 + j * 0.111],
            0.034,
            light,
          );
      }
      f.box(0, 1.035, 0.951, 2.391, 0.068, 0.052, brass);
      f.box(0, -1.214, 2.665, 2.041, 0.093, 0.198, ink);
      f.box(0, 0, 2.781, 2.721, 2.615, 0.147, cream);
      f.box(0, 0, 2.693, 1.609, 1.875, 0.029, light);
    });
    build('Cab panel', (b) => {
      b.box(0, 0, 1.279, 0.878, 0.047, 2.589, metal('7f9495'));
      for (let i = 0; i < 3; i++) b.box(0, 0.03, 0.568 + i * 0.076, 0.712, 0.016, 0.036, brass);
    });
    for (const digit of ['G', '2', '3', '4', '5', '6']) {
      build('Floor ' + digit, (b) => b.label(digit, 0, 0, 0, 0.079, 0.098, '78ffdc', 2.188));
    }
  }

  function floorNumber(z) {
    return z < 1.8 ? 'G' : String(1 + Math.round(z / 3.6));
  }
  function building(frame) {
    const { hero: h, eye, at } = frame;
    if (Math.abs(h.x + 109.5) > 75 || Math.abs(h.y - 103) > 60) return;
    const cab = K.liftAt(h.t),
      inside = h.y > 106.52 && Math.abs(h.x + 109.5) < 1.14;
    const indicator = 'Floor ' + floorNumber(cab.level);
    const overview = eye[2] > h.z + 3.1 && Math.hypot(h.x + 109.5, h.y - 103.1) < 9;
    const above = h.z > 0.1 || inside;
    const width = 1.164,
      offset = -111.7;
    frame.put('Ground entrance');
    frame.lamp(-109.5, 105.439, 2.926, 5, [3.8, 3.375, 2.375]);
    for (const level of levels) {
      const here = Math.abs(level - h.z) < 0.15;
      const floor = trs(0, 0, level);
      if (!here && overview && level > h.z) continue;
      const inCab = inside && Math.abs(cab.level - level) < 1.92;
      if (!(inCab && eye[1] < 106.4)) {
        frame.put('Lift landing', floor);
        frame.put(indicator, trs(-108.18, 106.204, level + 1.542));
        for (const s of [-1, 1])
          frame.put(
            'Lift leaf',
            trs(
              -109.5 + s * (0.443 + 0.863 * (Math.abs(cab.level - level) < 0.01 ? cab.open : 0)),
              106.397,
              level,
            ),
          );
      }
      if (!level) continue;
      const p = K.leads.find((person) => person.home === level);
      if (!here || !above) {
        if (!inside && (!above || level < h.z || Math.hypot(h.x + 109.5, h.y - 104) > 10)) {
          frame.put('Window', floor);
          frame.put('Apartment ceiling', floor);
          frame.put('West wall', floor);
          frame.put('East wall', floor);
          frame.put('Gallery', floor);
          frame.put('Entry', floor);
        }
        continue;
      }
      const gallery = h.y > 103.72;
      if (!inside || eye[1] > 105.2) {
        frame.put('Gallery', floor);
        if (!overview) frame.put('Gallery ceiling', floor);
      }
      const nearDoor = Math.hypot(h.x - offset, h.y - 103.75);
      const atLock = h.a.place === 'lock';
      const opening = h.a.place === 'corridor' && h.person.log[h.i - 1].place === 'lock';
      const door =
        smooth((1.56 - nearDoor) / 0.903) *
        (atLock ? (h.moving ? smooth(h.left) : 0) : opening ? smooth(h.elapsed) : 1);
      if (!inside) {
        if (!frame.manual || eye[1] > 96.521 || gallery) frame.put('Window', floor);
        if (!frame.manual || eye[0] > -114.86) frame.put('West wall', floor);
        if (!frame.manual || eye[0] < -104.172) frame.put('East wall', floor);
        if (!frame.manual || eye[1] > 103.74 === gallery || nearDoor < 0.76 || overview) {
          frame.put('Entry', floor);
          frame.put('Number ' + p.unit, floor);
          frame.put('Flat door', trs(offset + width * door, 103.748, level));
        }
        if (!overview) frame.put('Apartment ceiling', floor);
        frame.put('Apartment', floor);
        frame.put('Decor ' + p.unit, floor);
        frame.lamp(-109.439, 96.06, level + 2.395, 7, [4.02, 4.335, 5.036]);
        frame.lamp(-107.9, 100, level + 2.167, 4.6, [4.133, 2.616, 1.242]);
        frame.lamp(-112.145, 101.826, level + 2.556, 5.2, [4.426, 2.82, 1.484]);
        frame.lamp(-114.477, 100.779, level + 1.051, 3.1, [1.863, 1.073, 0.497]);
        frame.lamp(-106.926, 102.796, level + 1.978, 3.1, [2.131, 1.583, 1.093]);
        frame.lamp(-104.984, 98.265, level + 1.311, 2, [1.918, 1.251, 0.664]);
        frame.lamp(-111.833, 105.29, level + 2.711, 5, [4.627, 3.574, 2.573]);
        frame.lamp(-108.734, 105.231, level + 2.682, 4, [3.417, 2.936, 2.184]);
      }
    }
    if (Math.abs(cab.level - h.z) < 2.3 || inside) {
      frame.put('Cab', trs(0, 0, cab.level));
      frame.put(indicator, trs(-108.406, 106.633, cab.level + 1.789, pi));
      frame.put(indicator, trs(-108.85, 108.72, cab.level + 1.873, 0, 2.64));
      frame.put(indicator, trs(-109.5, 106.555, cab.level + 2.634, pi, 1.13));
      if (!inside || eye[1] >= 106.512) {
        for (const s of [-1, 1])
          frame.put('Cab panel', trs(-109.5 + s * (0.44 + 0.877 * cab.open), 106.513, cab.level));
      }
      frame.lamp(-109.498, 107.622, cab.level + 2.517, 3, [2.342, 2.158, 1.794]);
    }
  }
  Object.assign(K, { building, liftModels, floorNumber });
})();
