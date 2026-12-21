(() => {
  const K = globalThis.Kasumi;
  const { Mesh, trs, pigment, glow, metal, ink, brass, random, tau } = K;
  const pi = Math.PI;
  function skyline(b) {
    const rnd = random(3016);
    function tower(x, y, w, d, h) {
      const c = ['394657', '485567', '294452', '4a555f', '364558', '575665'][Math.floor(rnd() * 6)];
      const lit = ['ffb67c', '85f4ec', 'ec5665', 'ff586d', '81cdea'][Math.floor(rnd() * 5)];
      b.box(x, y, h / 2, w, d, h, pigment(c, 0, 3), Math.min(1.263, w * 0.24));
      for (let j = 0; j < 3; j++)
        b.box(x, y, h * (0.38 + j * 0.3), w + 0.376, d + 0.375, 0.711, metal('364657'), 1.078);
      b.box(x, y, h * 0.979, w + 0.46, d + 0.463, 0.246, glow(lit, 1.412), 1.112);
      b.box(x, y, h + 1.72, w * 0.726, d * 0.772, 3.77, '31414e', 0.42);
      if (rnd() > 0.46) {
        b.cylinder(x, y, h + 8.6, 0.184, 15.18, '415465');
        b.cylinder(x, y, h + 16.211, 0.264, 0.617, glow('ff4745', 2.4));
        for (let i = 0; i < 3; i++)
          b.box(x + 0.2, y, h + 4.791 + i * 2.74, 1.081, 0.733, 1.937, '748080', 0.042);
      }
      if (rnd() > 0.718) {
        const i = Math.floor(rnd() * 4);
        b.panel(x, y - d * 0.5 - 0.39, h * 0.683, w * 0.533, w * 1.037, pigment('ffffff', 1.057, 12), 0, [
          i * 0.25 + 0.003,
          0.003,
          i * 0.25 + 0.247,
          0.997,
        ]);
      }
    }
    for (let j = 0; j < 18; j++) {
      tower(-262 - rnd() * 8, 8 + j * 15.72, 13 + 8 * rnd(), 12.12, 42 + rnd() * 90);
      tower(-296 - rnd() * 8, 7 + j * 18.93, 17 + rnd() * 15, 16.221, 68 + rnd() * 105);
    }
    for (let i = 0; i < 12; i++) {
      const x = -217.077 + i * 22.086;
      tower(x, -16 - rnd() * 20, 16 + rnd() * 4, 14 + rnd() * 10, 35 + rnd() * 98);
      tower(x, 258 + rnd() * 7, 16 + rnd() * 4, 21 + rnd() * 10, 52 + rnd() * 111);
    }
    for (let i = 0; i < 10; i++) tower(-31.608 + i * 6, 67 - rnd() * 11, 5.196, 11, 33 + rnd() * 57);
    for (let j = 0; j < 6; j++) {
      tower(-188.511, 102.011 + 17.266 * j, 19.227, 16.488, 27 + rnd() * 48);
      tower(-168.191, 104.567 + 17.266 * j, 14.704, 15.919, 29 + rnd() * 58);
    }
    for (let j = 0; j < 4; j++) tower(-192.114 + 17.364 * j, 55.972, 15.32, 16.068, 21.451 + rnd() * 70);
    for (let j = 0; j < 3; j++) tower(-60.329 + 15.885 * j, 53.731, 14.515, 17.332, 61.869 + rnd() * 84);
    for (let j = 0; j < 4; j++) tower(-32.16 + 19.112 * j, 126.511, 18.233, 29.336, 21.451 + rnd() * 93);
    for (let j = 0; j < 6; j++) tower(-243.4, 204 + j * 12.364, 10, 12, 17 + rnd() * 34);
    for (let j = 0; j < 6; j++) tower(-205.019, 180 + j * 12.364, 10, 12, 22 + rnd() * 32);
  }
  function wardModels(add) {
    const b = new Mesh('Horizon');
    skyline(b);
    add(b);
    const canal = new Mesh('Water');
    canal.box(-224, 141, -1.942, 20.41, 210, 0.204, pigment('21556b', 0, 8));
    add(canal);
    K.streetModels(add);
    K.serviceModels(add);
  }
  const imported = () =>
    K.assets
      .map((a) => a[0])
      .filter(
        (name) =>
          !name.includes('/portrait') &&
          !name.includes('/clothes') &&
          !name.startsWith('Streamer') &&
          !name.startsWith('Bloom') &&
          !name.startsWith('M07   /   Car'),
      );
  let names;
  function architecture(frame) {
    const { hero: h, stage } = frame;
    const { x, y, z } = h;
    const distance = (a, b) => Math.hypot(x - a, y - b);
    const high = frame.mode === 'above' || frame.eye[2] > z + 3.62;
    const plaza = distance(-109, 95);
    const passage = y > 80.643 && y < 87.431 && x < -56.649 && z < 3;
    const onpa = x > -208.673 && x < -199.86 && y > 137.77 && z < 3;
    names ??= imported();
    for (const name of names) {
      if (
        (name.startsWith('Kome') ||
          name.startsWith('Swift') ||
          name.startsWith('Nami') ||
          name.startsWith('Hana')) &&
        plaza > 63
      )
        continue;
      if (name.startsWith('Swift') && plaza > 28) continue;
      if (name.includes('Spin cycles') && (distance(-115, 94) > 16 || z > 4.1)) continue;
      if (name.startsWith('Kome') && z > 7 && h.y > 99) continue;
      if (name.includes('Canopy') && high && distance(-106, 98) < 7) continue;
      if (
        name.startsWith('Nami   /') &&
        high &&
        distance(-114, 94) < 7 &&
        /Storefront|Ventilation/.test(name)
      )
        continue;
      if (name.startsWith('Hana') && high && distance(-111, 82) < 4) continue;
      if (name.startsWith('Passage') && name.includes('Glass roof') && high && passage) continue;
      if (name.startsWith('Nagi ') && x > -143) continue;
      if (
        (name.startsWith('Nagisa') ||
          name.startsWith('Shio') ||
          name.startsWith('Shop') ||
          name.startsWith('Flat') ||
          name.startsWith('West pier')) &&
        x > -131
      )
        continue;
      if (name.startsWith('Nagisa') && distance(-227, 135) > 78) continue;
      if (name.startsWith('Onpa') && distance(-207, 144) > (name.endsWith('back') ? 36 : 81)) continue;
      if (name.startsWith('Flats   /   E09') && onpa && high) continue;
      if (name.startsWith('Nagi ')) frame.put(name, trs(0, 0, 0.033 * Math.sin(stage * 1.29)));
      else frame.put(name);
    }
    frame.put('Horizon');
    frame.put('Streets');
    K.fronts(frame);
    if (x < -130) frame.put('Water');
    for (const [name, center] of [
      ['Central', -137],
      ['Market', -82],
      ['Pier', -179],
    ]) {
      if (Math.abs(x - center) > 88) continue;
      for (const side of ['south', 'north']) frame.put(name + ' ' + side);
    }
    if (plaza < 20 && z < 7) {
      let flavor = 0;
      for (let j = 0; j < 3; j++)
        for (const [l, r] of [
          [-3.83, -0.889],
          [1.537, 3.717],
        ]) {
          const n = Math.floor((r - l) / 0.442);
          for (let i = 0; i <= n; i++) {
            const x = -110.786 - (l + ((r - l) * i) / n);
            frame.put(
              'Bloom' + ((Math.floor(i / 2) + j * 2 + flavor) % 5),
              trs(x, 82.247 - j * 0.437, 0.131 + j * 0.363, i * 0.412, 0.827),
            );
          }
          flavor++;
        }
    }
    if (y < 108 && !(high && passage))
      for (const j of [1, 4, 8, 12, 14, 15, 19, 21, 24]) {
        for (let i = 0; i < 1 + (j % 2); i++) {
          const cx = -207.75 + ((j + 0.315 + 0.373 * i) * 151.03) / 25;
          if (Math.abs(cx - x) > 37) continue;
          const sway = Math.sin(stage * 1.394 + cx);
          frame.put(
            'Streamer' + ((j + i) % 3),
            trs(
              cx,
              84.156 + (i ? 0.249 : -0.172),
              (i ? 3.246 : 3.735) + 0.028 * sway,
              (j % 2 ? 1 : -1) * 1.153 + 0.077 * sway,
              i ? 0.684 : 1.165,
            ),
          );
        }
      }
    // Local sky train. Keep its visual speed steady through shortened long shifts.
    const lead = ((stage * 11.84 + 176) % 582) - 320;
    for (let j = 0; j < 5; j++)
      frame.put(j ? 'M07   /   Car 03' : 'M07   /   Car 04', trs(lead - 16.902 * Math.max(j - 1, 0), 0, 0));
    K.services(frame);
  }
  function lights(frame) {
    const { hero: h } = frame;
    const { x, y, z } = h;
    if (z > 5.5 && y > 97) return;
    const warm = [5.91, 3.47, 1.98],
      cold = [1.454, 3.02, 4.37];
    frame.lamp(-109.66, 94.755, 4.043, 8, [3.09, 4.14, 6.22]);
    frame.lamp(-109.83, 88.592, 4.039, 7.115, [3.017, 3.999, 5.08]);
    frame.lamp(-105.672, 94.622, 2.104, 4, [1.379, 2.071, 2.401]);
    frame.lamp(-105.646, 91.437, 2.06, 3.993, cold);
    frame.lamp(-106.225, 97.321, 2.313, 4.52, [3.171, 2.414, 1.41]);
    for (const side of [-1, 1]) {
      frame.lamp(-107.772, 97.889 + side * 1.841, 2.202, 4.781, [4.614, 1.857, 0.748]);
      frame.lamp(-114.354, 93.823 + side * 2.974, 2.823, 5.228, [3.743, 4.577, 4.693]);
      frame.lamp(-112.077, 93.859 + side * 2.455, 2.597, 5.356, [0.571, 2.236, 2.842]);
      frame.lamp(-110.756 + side * 1.918, 82.454, 2.233, 4.219, side > 0 ? warm : [2.963, 1.561, 2.149]);
    }
    frame.lamp(-115.088, 94.895, 2.277, 3.031, [0.69, 1.292, 1.424]);
    frame.lamp(-114.088, 97.624, 1.713, 2.29, [1.005, 0.635, 0.439]);
    for (let j = 0; j < 25; j++) {
      const cx = -207.75 + ((j + 0.5) * 151.03) / 25;
      if (Math.abs(x - cx) > 14) continue;
      frame.lamp(cx, 84.21, 3.463, 6.117, j % 2 ? [3.744, 3.277, 2.234] : [2.415, 3.424, 3.449]);
      frame.lamp(cx, 82.214, 2.781, 4.866, j % 3 === 1 ? cold : [3.007, 1.453, 0.778]);
      frame.lamp(cx, 86.119, 2.742, 4.757, j % 3 === 2 ? [2.464, 0.715, 1.064] : cold);
    }
    if (x < -183) {
      for (let j = 0; j < 9; j++) {
        const cy = 91.023 + j * 7.813;
        frame.lamp(-213.755, cy, 3.04, 7.834, warm);
        frame.lamp(-209.61, cy + 0.733, 2.76, 6.253, j % 3 === 0 ? cold : warm);
      }
      for (const s of [-1, 1]) {
        frame.lamp(-208.917, 144 + s * 2.623, 2.806, 5.633, [3.46, 0.981, 1.59]);
        frame.lamp(-205.779, 144 + s * 2.143, 2.401, 4.33, [3.264, 2.338, 1.595]);
        frame.lamp(-203.638, 144 + s * 2.806, 2.479, 3.329, [1.07, 1.142, 2.118]);
      }
      frame.lamp(-204.059, 144.154, 2.511, 3.383, [2.63, 1.573, 1.884]);
    }
  }
  function ward(frame) {
    architecture(frame);
    lights(frame);
  }
  Object.assign(K, { wardModels, ward });
})();
