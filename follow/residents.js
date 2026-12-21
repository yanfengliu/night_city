// Skeletal posing in the resident's own coordinate frame. The root is always
// the sampled Simu position. A complete stride advances by two footfalls.
(() => {
  const K = globalThis.Kasumi;
  const {
    trs,
    pitch,
    roll,
    mul,
    transform,
    segment,
    sub,
    scale,
    add,
    unit,
    dot,
    between,
    clamp,
    smooth,
    mix,
    tau,
  } = K;
  const white = [1, 1, 1];
  const sin = Math.sin,
    cos = Math.cos;
  const around = (p, m) => mul(trs(...p), mul(m, trs(...scale(p, -1))));
  function joint(a, b, aim, first, second) {
    const line = sub(b, a),
      len = Math.max(0.0001, Math.hypot(...line)),
      n = scale(line, 1 / len);
    const v = unit(sub(aim, scale(n, dot(aim, n))));
    const d = clamp((first * first - second * second + len * len) / (2 * len), 0, len);
    return add(a, add(scale(n, d), scale(v, Math.sqrt(Math.max(0, first * first - d * d)))));
  }

  // Hold the planted foot at a fixed path distance through stance. Take the next
  // contact in path coordinates so shoes also follow corners in a small flat.
  function step(state, side, stride) {
    const { a, d, yaw, x, y, walk } = state;
    const phase = (((d / stride + (side < 0 ? 0.5 : 0)) % 1) + 1) % 1;
    const swing = clamp((phase - 0.54) / 0.46);
    const lift = sin(Math.PI * swing);
    const contact = clamp(d + stride * (0.27 - phase + smooth(swing)), 0, a.length);
    const [fx, fy] = K.onPath(a, contact);
    const dir = K.pathYaw(a, contact),
      off = side * 0.095;
    const dx = fx - x + off * cos(dir),
      dy = fy - y + off * sin(dir);
    const turn = K.delta(yaw, dir);
    return {
      ankle: between(
        [side * 0.119, side * 0.032, 0.106],
        [dx * cos(yaw) + dy * sin(yaw), dy * cos(yaw) - dx * sin(yaw), 0.106 + lift * 0.128],
        walk,
      ),
      pitch: -0.44 * sin(tau * swing) * walk,
      yaw: -side * 0.072 + turn * walk,
    };
  }
  function poseAt(state, sec) {
    const { person, a, d, pose, weight, walk } = state;
    const t = sec * 1.87 + person.id.charCodeAt(0) * 0.42;
    const stride = person.id === 'Nao' ? 1.11 : person.id === 'Ren' ? 1.24 : 1.18;
    const phase = (d / stride) * tau;
    const low = ['sit', 'rise', 'readSeat', 'write'].includes(pose) || pose.endsWith('Low');
    const sitting = pose.startsWith('sit')
      ? smooth(state.u)
      : pose.startsWith('rise')
        ? smooth(1 - state.u)
        : low || ['teaSeat', 'bowl', 'listen'].includes(pose)
          ? 1
          : 0;
    const stool = sitting && !low;
    const bend =
      weight * (pose === 'load' ? 0.31 + 0.12 * sin(t) : pose === 'pack' ? 0.21 + 0.065 * sin(t) : 0);
    const dz = -sitting * (low ? 0.371 : 0.125) - bend;
    const hips = [
      0.019 * walk * sin(phase) + 0.009 * sin(t * 0.42),
      -0.054 * bend,
      0.936 + dz - 0.037 * walk * (0.54 + 0.46 * cos(2 * phase)),
    ];
    const sway = 0.041 * sin(t * 0.55);
    let pan = sway + 0.08 * sin(0.29 * t),
      gaze = -0.062 + 0.035 * cos(0.56 * t);
    let lean = -0.075 * walk - 0.09 * sitting - 0.94 * bend;
    let twist = walk * 0.083 * cos(phase) + sway * 0.46;
    const hands = [-1, 1].map((s) => [
      s * (0.252 + 0.011 * walk),
      0.062 - s * 0.227 * walk * cos(phase - 0.1) + 0.012 * sin(t * 0.6 + s),
      0.816 + 0.018 * walk + 0.053 * walk * Math.abs(cos(phase)),
    ]);
    const props = [];
    const both = (x, y, z) => {
      for (let i = 0; i < 2; i++) hands[i] = [(i * 2 - 1) * x, y, z];
    };
    const hold = (name, p, r = 0, q = 0) => props.push([name, mul(trs(...p, q), pitch(r))]);
    const w = 0.5 + 0.5 * sin(t),
      wave = cos(t * 0.77),
      reach = 0.5 + 0.5 * sin(t * 0.92 - 1);
    const task = pose !== 'walk' && pose !== 'stand';
    switch (pose) {
      case 'stretch':
        pan = 0.28 * sin(t * 0.54);
        gaze = 0.048 * cos(t * 0.7) + 0.066;
        hands[0] = [-0.092, 0.239, 1.11];
        hands[1] = [0.013, 0.25, 1.096];
        break;
      case 'phoneLow':
      case 'phone':
        gaze = -0.47;
        pan = 0.05;
        hands[1] = [0.067, 0.346, 1.221];
        hands[0] = [-0.032, 0.313, 1.231 + 0.02 * wave];
        if (a.outfit === 'kit') hands[0] = [-0.246, 0.096, 0.837];
        hold('Phone', [0.021, 0.35, 1.27], -0.49);
        break;
      case 'ride':
        gaze = 0.146;
        pan = -0.42 + 0.06 * sin(t);
        if (a.outfit === 'satchel') hands[1] = [0.167, 0.159, 1.323];
        break;
      case 'kettle':
      case 'wash':
      case 'stock':
        gaze = -0.38;
        lean -= 0.15;
        twist += 0.15 * wave;
        both(0.167, 0.484, 1.003);
        hands[1][2] += 0.09 * w;
        hands[0][1] += 0.076 * wave;
        break;
      case 'key':
      case 'tap':
      case 'pay':
        gaze = -0.195;
        lean -= 0.105;
        hands[1] = [0.14, 0.522 + 0.102 * wave, 1.202 + 0.086 * sin(t)];
        if (a.place === 'lock') hands[1] = [0.175, 0.544 + 0.028 * wave, 1.446 + 0.027 * sin(t)];
        hands[0] = [-0.179, 0.218, 1.005];
        if (pose === 'key' || pose === 'pay') hold('Card', hands[1], pose === 'key' ? 1.19 : 0);
        break;
      case 'sipLow':
      case 'sip':
      case 'carryCup':
      case 'teaSeat': {
        const lift = pose === 'carryCup' ? 0 : smooth((w - 0.26) / 0.74);
        gaze = -0.249 + 0.34 * lift;
        hands[1] = [0.151 - lift * 0.095, 0.331 - 0.131 * lift, 1.175 + 0.347 * lift];
        if (sitting) hands[0] = [-0.191, 0.289, 1.122];
        hold(state.z > 1 ? 'Teacup' : 'Coffee', add(hands[1], [-0.05, 0.03, 0]), -0.23 * lift);
        break;
      }
      case 'vinylLow':
      case 'carryBooks':
      case 'books':
      case 'shelf':
      case 'records': {
        const moving = pose === 'carryBooks',
          shelving = pose === 'shelf';
        const record = pose === 'records' || person.id === 'Ren';
        const x = record ? 0.153 : 0.132,
          y = moving ? 0.31 : 0.33 + 0.143 * reach,
          z = moving ? 1.148 : shelving ? 1.144 + 0.312 * reach : 1.055 + 0.067 * w;
        both(x, y, z);
        gaze = moving ? -0.09 : -0.396 + 0.214 * reach;
        lean -= moving ? 0 : 0.138 * reach;
        twist += moving ? 0 : 0.12 * wave;
        hold(record ? 'Vinyl' : 'Stock', [0, y + 0.016, z - 0.007], record ? -0.42 : 0);
        break;
      }
      case 'read':
      case 'readLow':
      case 'readSeat':
        lean -= 0.058;
        gaze = -0.45 + 0.036 * cos(t);
        pan = 0.09 * sin(1.6 * t);
        both(0.111, 0.327, 1.185);
        hold('Paperback', [0, 0.345, 1.215], -0.48);
        break;
      case 'load':
      case 'pack':
        both(0.14, 0.355 + 0.145 * w, 1.04 - 0.165 * w);
        gaze = -0.38;
        hands[1][2] += 0.106 * wave;
        break;
      case 'write':
        gaze = -0.462;
        lean -= 0.159;
        hands[0] = [-0.13, 0.518, 1.194];
        hands[1] = [0.039 + 0.076 * wave, 0.568 + 0.027 * w, 1.22];
        hold('Pencil', hands[1]);
        break;
      case 'greet':
        gaze = 0.012;
        pan = -0.147;
        lean -= 0.071;
        hands[1] = [0.205, 0.251, 1.291 + 0.142 * w];
        break;
      case 'register':
        gaze = -0.244 + 0.14 * wave;
        lean -= 0.15;
        both(0.165, 0.565, 1.067);
        hands[1] = [0.127 + 0.054 * wave, 0.592 + 0.015 * w, 1.073 + 0.014 * reach];
        break;
      case 'eatLow':
      case 'eat':
      case 'bowl': {
        const up = smooth((w - 0.13) / 0.87);
        lean -= 0.084;
        gaze = -0.36 + 0.128 * up;
        hands[0] = [-0.142, 0.325, 1.218];
        hands[1] = [0.104 + 0.05 * up, 0.348 - 0.146 * up, 1.396 + 0.217 * up];
        hold('Supper', [-0.05, 0.337, 1.213]);
        hold('Chopsticks', hands[1]);
        break;
      }
      case 'mix':
      case 'cook': {
        gaze = -0.32;
        lean -= 0.137;
        twist += 0.106 * wave;
        hands[0] = [-0.194, 0.43 + 0.032 * w, 1.025];
        hands[1] = [0.112 + 0.124 * wave, 0.495 + 0.077 * sin(t), 1.043 + 0.093 * reach];
        if (pose === 'cook') hold('Ladle', hands[1], 0.15 * wave);
        else {
          hands[0] = [-0.138, 0.557 + 0.062 * w, 1.383];
          hands[1] = [0.128 + 0.076 * wave, 0.545 + 0.043 * reach, 1.38 + 0.018 * w];
        }
        break;
      }
      case 'serve':
        lean -= 0.14;
        gaze = -0.14;
        both(0.134, 0.427 + 0.241 * reach, 1.106 + 0.025 * w);
        hold('Order', [0, hands[1][1] + 0.026, 1.107 + 0.025 * w]);
        break;
      case 'carryOrder':
        gaze = -0.13;
        both(0.126, 0.313, 1.131);
        hold('Order', [0, 0.327, 1.125]);
        break;
      case 'bouquet':
        hands[0] = [-0.044, 0.307, 1.148];
        hands[1] = [0.093, 0.353, 1.21];
        gaze = -0.109;
        hold('Bouquet', [0.052, 0.36, 1.172], -0.34, 0.28);
        break;
      case 'flowers':
        both(0.154, 0.387, 1.146);
        gaze = -0.224;
        hands[0][2] += 0.133 * wave;
        hands[1][1] += 0.091 * w;
        hold('Bouquet', [0, 0.427, 1.182], -0.112, 0.18 * wave);
        break;
      case 'listen':
        both(0.178, 0.493, 1.339);
        gaze = 0.033 + 0.092 * sin(t * 2.41);
        pan = 0.261 * wave;
        hands[0][2] += 0.043 * w;
        if (person.id === 'Mari' || person.id === 'Kento') {
          const lift = smooth((state.elapsed - 2) / 1.4) * smooth((10 - state.elapsed) / 2);
          hands[1] = between(hands[1], [0.237, 0.234, 1.767 + 0.045 * wave], lift);
        }
        break;
    }
    if (task) {
      gaze = mix(-0.059, gaze, weight);
      pan *= weight;
      for (let i = 0; i < 2; i++)
        hands[i] = between(
          [(i * 2 - 1) * 0.222, 0.069 + 0.196 * sitting, 0.817 + 0.286 * sitting],
          hands[i],
          weight,
        );
    }
    const breathing = 0.005 * sin(t * 0.7);
    const root = trs(state.x, state.y, state.z, state.yaw);
    const spine = mul(
      trs(hips[0], hips[1], hips[2] - 0.936 + breathing),
      around([0, 0.013, 0.946], mul(trs(0, 0, 0, twist), mul(roll(-0.024 * walk * sin(phase)), pitch(lean)))),
    );
    const head = mul(spine, around([0, 0.049, 1.53], mul(trs(0, 0, 0, pan), pitch(gaze))));
    const legs = [],
      arms = [];
    for (const s of [-1, 1]) {
      const foot = step(state, s, stride);
      const hip = add(hips, [s * 0.085, 0, 0]);
      const ankle = between(foot.ankle, [0.113 * s, low ? 0.383 : 0.221, low ? 0.107 : 0.327], sitting);
      const knee = joint(hip, ankle, [s * 0.08, 1, 0], 0.425, 0.411);
      legs.push({ hip, knee, ankle, shoe: mul(trs(...ankle, foot.yaw), pitch(foot.pitch)) });
      const shoulder = transform(spine, [s * 0.178, 0.012, 1.404]);
      const palm = add(hands[s < 0 ? 0 : 1], [0, 0, hips[2] - 0.936 + breathing]);
      const elbow = joint(
        shoulder,
        palm,
        [s * (0.58 - 0.39 * walk), -0.635 - 0.214 * walk, -0.96],
        0.306,
        0.318,
      );
      const dir = unit(sub(palm, elbow));
      const hand = segment(palm, add(palm, dir), 1, [0, 0.64, 0.75]);
      arms.push({ shoulder, elbow, palm, hand });
    }
    return { root, hips, spine, head, legs, arms, props, offset: hips[2] - 0.936 + breathing };
  }

  function resident(frame, state, sec) {
    const { person } = state;
    const id = person.id;
    const [look, tone] = K.pairs[id] ?? (person.look ? [person.look, person.tint ?? white] : [id, white]);
    const { root, spine, head, legs, arms, props, offset } = poseAt(state, sec);
    const draw = (name, m, tint = white) =>
      frame.put(name, mul(root, m), tint, person === frame.hero.person ? 2 : 1, person);
    const part = (name, m, tint) => draw(look + '/' + name, m, tint);
    const { outfit } = state.a;
    const knit = outfit === 'home' || !!person.look;
    part(knit ? 'knit' : 'clothes', spine, tone);
    if (id === 'Fumi') draw('Jun/portrait', head);
    else part('portrait', head);
    for (const k of [0, 1]) {
      const { hip, knee, ankle, shoe } = legs[k],
        { shoulder, elbow, palm, hand } = arms[k];
      part('thigh', segment(hip, knee));
      part('shin', segment(knee, ankle));
      part('shoe', shoe);
      part('jacket', segment(shoulder, elbow), tone);
      part('sleeve', segment(elbow, palm), tone);
      part('hand' + (k * 2 - 1), hand);
    }
    for (const [name, m] of props) {
      const lift = smooth(state.weight * 2.15);
      if (lift > 0.01) draw(name, mul(trs(0, 0, offset), mul(m, trs(0, 0, 0, 0, lift))));
    }
    if (person.bag) draw('Satchel', spine, tone);
    if (outfit === 'satchel') draw('Satchel', spine, id === 'Ren' ? [0.48, 0.74, 0.95] : white);
    if (outfit === 'kit') {
      const { palm } = arms[0];
      const place = state.pose === 'load' || state.pose === 'pack' ? state.weight : 0;
      const grip = between([palm[0] - 0.085, palm[1], palm[2] - 0.115], [-0.354, 0.003, 0.232], place);
      draw('Kit', trs(...grip, 0.05));
    }
  }
  Object.assign(K, { poseAt, resident });
})();
