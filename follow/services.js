// Service props use the same simulated seconds as the residents who use them.
(() => {
  const K = globalThis.Kasumi;
  const { Mesh, trs, glow, ink, cream, brass, pigment } = K;
  const pi = Math.PI;
  function machineModels(add) {
    const well = new Mesh('Washer');
    function disc(b, x, r, h, c) {
      b.beam([x, 0, 0], [x + h, 0, 0], r, c, 48);
    }
    disc(well, 0.018, 0.366, 0.017, ink);
    disc(well, 0.034, 0.346, 0.017, K.metal('81969a'));
    disc(well, 0.051, 0.325, 0.013, '193238');
    disc(well, 0.064, 0.282, 0.005, '273640');
    add(well);
    const rim = new Mesh('Washer door');
    const point = (a, r) => [0.014, Math.cos(a) * r, Math.sin(a) * r];
    for (let j = 0; j < 48; j++)
      for (const [r, d, c] of [
        [0.308, 0.024, '739295'],
        [0.273, 0.013, '22373e'],
      ]) {
        rim.beam(point((j * pi) / 24, r), point(((j + 1) * pi) / 24, r), d, K.metal(c), 8);
      }
    disc(rim, 0.012, 0.281, 0.011, pigment('6391aa', 0, 4));
    rim.box(0.043, 0.314, 0.004, 0.068, 0.048, 0.16, K.metal('96a8ad'), 0.016);
    add(rim);
    const load = new Mesh('Wash load');
    for (let i = 0; i < 14; i++) {
      const a = 2.399 * i,
        r = 0.057 + 0.129 * Math.sqrt(i / 14);
      const cloth = load.frame(0.077 + 0.003 * (i % 4), r * Math.cos(a), r * Math.sin(a), 0);
      cloth.ball(
        0,
        0,
        0,
        0.018,
        0.077,
        0.066,
        ['f0d99f', '447698', 'ad897c', 'd1dad1', '614357'][i % 5],
        12,
        7,
      );
    }
    add(load);
  }
  function serviceModels(add) {
    machineModels(add);
    const shutter = new Mesh('Kome shutter');
    const f = shutter.frame(-107.123, 97.885, 1.051, -pi / 2);
    for (let i = 0; i < 26; i++)
      f.box(0, 0, 0.031 + i * 0.061, 3.91, 0.043, 0.06, i % 4 ? '315356' : '35595b', 0.005);
    f.box(0, -0.048, 0.533, 1.847, 0.061, 0.501, '192e32', 0.018);
    f.label('準 備 中      /      C L O S E D', 0, -0.085, 0.608, 1.59, 0.146, 'ffdeac', 0.451);
    f.label('K O M E     •     N I G H T    K I T C H E N', 0, -0.085, 0.415, 1.36, 0.08, 'acd4c6', 0.38);
    add(shutter);
    for (let i = 0; i <= 9; i++) {
      const b = new Mesh('Ticket ' + i);
      b.label(
        i ? String(i).padStart(2, '0') : '– –',
        0,
        0,
        0,
        0.146,
        0.142,
        i ? '6affee' : '638c8c',
        i ? 2.317 : 0.225,
      );
      add(b);
    }
    for (const id of ['05', '06']) {
      const b = new Mesh('Wash label ' + id);
      b.label(id, 0, 0, 0, 0.126, 0.084, 'ffdda1', 1.048);
      add(b);
    }
    for (let i = 0; i <= 40; i++) {
      const b = new Mesh('Wash ' + i);
      b.label(i ? 'WASH' : 'FREE', -0.456, 0, 0, 0.214, 0.057, 'f0e5d6', 0.415);
      b.label(String(i).padStart(2, '0') + '   MIN', 0, 0, 0, 0.345, 0.081, i ? '65fcd9' : 'b6eaeb', 1.561);
      add(b);
      const c = new Mesh('Minutes ' + i);
      c.label(i ? '0:' + String(i).padStart(2, '0') : '– –', 0, 0, 0, 0.13, 0.051, '63ffdf', 1.85);
      add(c);
    }
    // Two small back racks inside Onpa face into the shop.
    const b = new Mesh('Back catalog');
    for (const [i, [x, y, w]] of [
      [-207.51, 145.989, 3.36],
      [-207.568, 140.238, 2.577],
    ].entries()) {
      const f = b.frame(x, y, 0, pi / 2);
      f.box(0, 0.039, 1.394, w, 0.195, 2.716, '293649', 0.038);
      for (let j = 0; j < 3; j++) {
        f.box(0, -0.085, 0.688 + j * 0.524, w + 0.021, 0.148, 0.05, brass);
        for (let k = 0; k < 6; k++) {
          const a = (i * 5 + j * 6 + k) % 8;
          const u = (a % 4) * 0.25,
            v = Math.floor(a / 4) * 0.5;
          f.panel(
            ((k - 2.5) * w) / 6,
            -0.104,
            0.922 + j * 0.524,
            0.387,
            0.391,
            pigment('ffffff', 0.39, 6),
            0,
            [u + 0.001, v + 0.002, u + 0.249, v + 0.498],
          );
        }
      }
      f.box(0, -0.074, 2.449, w, 0.133, 0.24, ink);
      f.label(
        i ? 'L I S T E N     /     3 3 ⅓' : 'O N P A     /     N E W   I N',
        0,
        -0.149,
        2.452,
        w * 0.803,
        0.128,
        'ffd69a',
        1.77,
      );
      f.box(0, -0.123, 2.29, w - 0.109, 0.054, 0.033, glow('ef708a', 2.15));
    }
    add(b);
    const mixer = new Mesh('Deck controls');
    mixer.box(0, 0, 1.268, 0.271, 0.565, 0.151, '203243', 0.017);
    for (let i = 0; i < 7; i++) {
      const y = -0.224 + 0.074 * i;
      mixer.box(-0.046, y, 1.347, 0.108, 0.013, 0.01, '0e1824');
      mixer.box(-0.046 + 0.039 * Math.sin(i * 2), y, 1.359, 0.019, 0.043, 0.023, 'ddcda9', 0.004);
      mixer.cylinder(0.045, y, 1.367, 0.024, 0.051, '141d26', 12);
      mixer.cylinder(0.045, y, 1.393, 0.024, 0.004, i % 3 ? 'b4b7b2' : 'df6449', 12);
      mixer.box(0.103, y, 1.35, 0.018, 0.028, 0.012, glow(i % 2 ? '72e1c8' : 'ff7866', 1.859));
    }
    add(mixer);
    const record = new Mesh('Spindle');
    record.cylinder(0, 0, 0, 0.061, 0.003, 'bf5251', 36);
    record.box(0.034, 0.006, 0.002, 0.022, 0.028, 0.002, 'fff0c2');
    record.cylinder(0, 0, 0.002, 0.009, 0.012, brass);
    add(record);
  }
  function machineAt(c, t) {
    const owner = K.byName.get(c.owner);
    const loading = owner.log.find((a) => a.end === c.start && a.pose === 'load');
    const empty = owner.log.find((a) => a.start === c.end && a.pose === 'load');
    const moving = loading.start <= t && t < empty.end;
    const minutes = t >= c.start && t < c.end ? Math.ceil((c.end - t) / 60) : 0;
    const handling = t < c.start ? loading : empty;
    const u = (t - handling.start) / (handling.end - handling.start);
    const open = moving && !minutes ? K.smooth(u * 5) * K.smooth((1 - u) * 5) : 0;
    const fill = minutes ? 1 : !moving ? 0 : K.smooth(((handling === loading ? u : 1 - u) - 0.29) / 0.45);
    return { minutes, open, fill };
  }
  function serviceAt(t) {
    const order = K.day.orders.find((o) => o.called <= t && o.end > t);
    const loads = K.day.cycles.map((c) => machineAt(c, t));
    const { opens, closes } = K.day.kitchen;
    return { order, loads, closed: t < opens || t >= closes };
  }
  function services(frame) {
    const { hero: h } = frame;
    if (h.y > 130 && h.x < -164) {
      frame.put('Back catalog');
      const operator = frame.people.find((a) => a.pose === 'mix' && a.person.id === 'Ren');
      for (const side of [-1, 1]) {
        const y = 144 + side * 0.555;
        frame.put('Deck controls', trs(-204.126, y, 0));
        const rotation = operator && Math.abs(operator.y - y) < 0.27 ? (-frame.stage * K.tau * 5) / 9 : 0;
        frame.put('Spindle', trs(-204.564, y + 0.053, 1.385, rotation));
      }
    }
    if (Math.hypot(h.x + 110, h.y - 94) > 33 || h.z > 5) return;
    const { order, loads, closed } = serviceAt(h.t);
    if (closed) frame.put('Kome shutter');
    const theta = -pi / 2 + 0.118;
    const v = K.transform(trs(-106.843, 96.435, 1.239, theta), [0.107, -0.052, 0]);
    frame.put('Ticket ' + (order?.number ?? 0), trs(...v, theta));
    for (const [i, { minutes: m, open, fill }] of loads.entries()) {
      const h = 1.486 - i * 0.17;
      const y = i ? 95.775 : 94.889;
      const door = K.mul(trs(-115.153, y - 0.331, 0.619, -open * 1.832), trs(0, 0.331, 0));
      frame.put('Washer', trs(-115.245, y, 0.619));
      frame.put('Washer door', door);
      if (fill > 0.01) {
        const spin = m ? Math.sin(frame.stage * 0.664 + i) * 5.318 : 0;
        frame.put(
          'Wash load',
          K.mul(trs(-115.245, y, 0.619 - (1 - fill) * 0.157, 0, 1, fill, fill), K.pitch(spin)),
          i ? [0.97, 0.88, 1] : [1, 0.86, 0.79],
        );
      }
      frame.put('Wash label 0' + (i + 5), trs(-114.592, 99.287, h));
      frame.put('Wash ' + m, trs(-113.872, 99.287, h));
      frame.put('Minutes ' + m, trs(-115.174, y + 0.077, 1.104, pi / 2));
    }
  }
  Object.assign(K, { services, machineAt, serviceAt, serviceModels });
})();
