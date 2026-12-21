// Sample the precomputed camera path on the same clock as the guided walk.
// Cubic interpolation keeps the lens still at rest and continuous after seeks.
(() => {
  const K = globalThis.Kasumi;
  function lens(person, tour) {
    const data = K.cameras[person.id];
    const pos = K.clamp(tour * K.cameras.hz, 0, data.length - 1);
    const i = Math.floor(pos),
      u = pos - i;
    const a = data[Math.max(0, i - 1)],
      b = data[i],
      c = data[Math.min(i + 1, data.length - 1)],
      d = data[Math.min(i + 2, data.length - 1)];
    return b.map(
      (n, j) =>
        (n +
          0.5 *
            u *
            (c[j] - a[j] + u * (2 * a[j] - 5 * n + 4 * c[j] - d[j] + u * (3 * (n - c[j]) + d[j] - a[j])))) *
        0.001,
    );
  }
  function camera(s, options = {}) {
    const { person, t } = s;
    const { mode = 'follow', turn = 0, tilt = 0, zoom = 1 } = options;
    let az = 0,
      r = 2.8,
      elevation = 1.91,
      focus = 1.1,
      fov = 0.93;
    if (mode === 'above') {
      az = 0.32;
      r = 3.815;
      elevation = 7.693;
      fov = 0.919;
      focus = 0.611;
    } else if (K.cameras?.[person.id]) {
      const [direction, radius, behind, distance, height, aim, view] = lens(person, K.tourAt(person, t));
      const trail = mode === 'trail';
      az = trail ? behind : direction;
      r = trail ? distance : radius;
      elevation = height;
      focus = trail ? Math.max(1.18, aim) : aim;
      fov = view;
      const close = K.smooth((2.55 - r) / 1.46);
      fov = K.mix(fov, 1.173, close);
      focus = K.mix(focus, Math.max(aim, 1.304), close);
    }
    az += turn;
    const range = Math.hypot(r, elevation - focus) * zoom;
    const polar = K.clamp(Math.atan2(elevation - focus, r) + tilt, -0.093, 1.463);
    const horizontal = range * Math.cos(polar);
    const at = [s.x, s.y, s.z + focus];
    const eye = [
      s.x + Math.sin(az) * horizontal,
      s.y - Math.cos(az) * horizontal,
      Math.max(s.z + 0.195, at[2] + range * Math.sin(polar)),
    ];
    return { eye, at, fov, az, mode, manual: !!(turn || tilt || zoom !== 1) };
  }
  Object.assign(K, { camera });
})();
