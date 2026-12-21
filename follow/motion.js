// The itinerary is solved by Simu at build time. Replay every path segment at its
// original distance fraction, so a frame seek and a continuous walk give the same pose.
(() => {
  const K = globalThis.Kasumi;
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
  const delta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  const angle = (a, b, t) => a + delta(a, b) * t;
  const bearing = ([x, y], [xx, yy]) => Math.atan2(x - xx, yy - y);
  const length = ([x, y], [xx, yy]) => Math.hypot(xx - x, yy - y);
  const { day } = K;
  const all = day.actors;
  const leads = all.filter((a) => a.chapters);
  const byName = new Map(all.map((a) => [a.id, a]));

  // The guided clock spends time on walking, lift travel and changes of activity.
  // Each itinerary also retains its real clock, including the hours after midnight.
  function watchSeconds(a) {
    const span = a.end - a.start;
    if (/^sit|^rise/.test(a.pose)) return 1.317;
    if (a.action === 'walk') return span / 1.32;
    if (a.to !== undefined) return span / 1.6;
    if (span < 6) return span * 0.8;
    if (a.pose === 'register' || a.pose === 'mix' || a.pose === 'shelf') return Math.min(span, 6.2);
    return Math.min(span, 3.1 + Math.log10(span) * 0.88);
  }
  function prepare(person) {
    const { log } = person;
    let total = 0,
      clock = 0;
    person.start = log[0].start;
    person.end = log.at(-1).end;
    for (const a of log) {
      a.tour = clock;
      clock += watchSeconds(a);
      a.finish = clock;
      a.before = total;
      const d = [0];
      for (let i = 1; i < a.path.length; i++) d.push(d[i - 1] + length(a.path[i - 1], a.path[i]));
      a.d = d;
      a.length = d.at(-1);
      total += a.length;
      a.first = a.length ? bearing(a.path[0], a.path[1]) : (a.face ?? 0);
      a.last = a.length ? bearing(a.path.at(-2), a.path.at(-1)) : a.first;
      if (a.pose === 'sit' || a.pose === 'rise') a.first = a.last = Math.PI / 2;
      if (a.pose === 'sitHigh' || a.pose === 'riseHigh') a.first = a.last = -Math.PI / 2;
      if (a.pose === 'sitLow' || a.pose === 'riseLow') a.first = a.last = a.face;
    }
    person.distance = total;
    person.duration = clock;
    if (person.chapters) for (const chapter of person.chapters) chapter.tour = tourAt(person, chapter.at);
  }
  function indexAt(log, t, field = 'start') {
    let lo = 0,
      hi = log.length;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (log[mid][field] <= t) lo = mid;
      else hi = mid;
    }
    return lo;
  }
  function tourAt(person, t) {
    const a = person.log[indexAt(person.log, t)];
    if (t <= a.start) return a.tour;
    if (t >= a.end) return a.finish;
    if (!compressed(a)) return mix(a.tour, a.finish, (t - a.start) / (a.end - a.start));
    // Invert the monotone easing curve. This also gives precise seek positions
    // at real clock times within the condensed part of a long shift.
    let lo = a.tour,
      hi = a.finish;
    for (let i = 0; i < 32; i++) {
      const mid = (lo + hi) / 2;
      if (localTime(a, mid) < t) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }
  const compressed = (a) => a.end - a.start > 1.5 * (a.finish - a.tour) && a.finish - a.tour > 2.3;
  // Keep the first and last gestures of even a two-hour stay in real time.
  // Speed up only the middle, when the person is settled at the workstation.
  function localTime(a, tour) {
    const watch = a.finish - a.tour,
      u = clamp(tour - a.tour, 0, watch);
    if (!compressed(a)) return mix(a.start, a.end, u / watch);
    return a.start + u + (a.end - a.start - watch) * smooth((u - 0.78) / (watch - 1.56));
  }
  function timeAt(person, tour) {
    const a = person.log[indexAt(person.log, tour, 'tour')];
    return localTime(a, tour);
  }
  for (const person of all) prepare(person);

  function onPath(a, d) {
    const { path, d: dist } = a;
    if (d <= 0 || path.length === 1) return path[0];
    if (d >= a.length) return path.at(-1);
    let i = 1;
    while (dist[i] < d) i++;
    const t = (d - dist[i - 1]) / (dist[i] - dist[i - 1]);
    return [mix(path[i - 1][0], path[i][0], t), mix(path[i - 1][1], path[i][1], t)];
  }
  function pathYaw(a, d, range = 0.26) {
    return a.length ? bearing(onPath(a, d - range), onPath(a, d + range)) : a.first;
  }
  function floorZ(x, y) {
    // Two shallow thresholds between the passage, tiled laundry and the quay.
    return (
      0.014 *
        smooth((-112.38 - x) / 0.28) *
        smooth((y - 87.8) / 0.5) *
        smooth((99.85 - y) / 0.5) *
        smooth((x + 117) / 0.5) +
      0.029 * smooth((-207.55 - x) / 0.6) +
      0.0435 * smooth((x + 208.59) / 0.28) * smooth((y - 138) / 0.25) * smooth((-x - 200) / 0.3)
    );
  }
  function liftAt(t) {
    let level = 0;
    for (const r of day.rides) {
      const summon = r.start - 8 - Math.ceil(Math.abs(r.from - level) / 2) - 2;
      if (t < summon) return { level, open: 0 };
      if (t < r.start - 8)
        return { level: mix(level, r.from, smooth((t - summon) / (r.start - 8 - summon))), open: 0 };
      if (t < r.start) return { level: r.from, open: smooth(t - r.start + 8) * smooth(r.start - t - 0.35) };
      if (t < r.end) return { level: mix(r.from, r.to, smooth((t - r.start) / (r.end - r.start))), open: 0 };
      if (t < r.end + 8) return { level: r.to, open: smooth(t - r.end - 0.35) * smooth(r.end - t + 8) };
      level = r.to;
    }
    return { level, open: 0 };
  }
  function sample(person, t, hold = false) {
    if (!hold && (t < person.start || t >= person.end)) return null;
    t = clamp(t, person.start, person.end);
    const log = person.log,
      i = indexAt(log, t),
      a = log[i],
      prev = log[i - 1],
      next = log[i + 1];
    if (a.offstage) return null;
    const duration = a.end - a.start,
      elapsed = t - a.start,
      left = a.end - t,
      u = elapsed / duration;
    const d = a.length * u;
    const [x, y] = onPath(a, d);
    const z = a.to === undefined ? a.z + (!a.z ? floorZ(x, y) : 0) : mix(a.z, a.to, smooth(u));
    const sittingDown = a.pose.startsWith('sit') || a.pose.startsWith('rise');
    let yaw = sittingDown ? a.first : pathYaw(a, d);
    // Share each heading change over the last and first part of the two activities.
    if (elapsed < 0.48 && prev) yaw = angle(angle(prev.last, a.first, 0.5), yaw, smooth(elapsed / 0.48));
    if (left < 0.48 && next) yaw = angle(yaw, angle(a.last, next.first, 0.5), smooth(1 - left / 0.48));
    const moving = a.length > 0;
    const walk = moving && !sittingDown ? smooth(d / 0.32) * smooth((a.length - d) / 0.32) : 0;
    return {
      person,
      i,
      a,
      x,
      y,
      z,
      d,
      u,
      t,
      yaw,
      elapsed,
      left,
      moving,
      walk,
      distance: a.before + d,
      pose: a.pose,
      weight:
        (prev?.pose === a.pose ? 1 : smooth(elapsed / 0.56)) *
        (next?.pose === a.pose ? 1 : smooth(left / 0.56)),
    };
  }
  function actorsAt(person, t) {
    const list = [];
    for (const p of all) {
      const state = sample(p, t, p === person);
      if (state) list.push(state);
    }
    return list;
  }

  Object.assign(K, {
    clamp,
    mix,
    smooth,
    angle,
    delta,
    bearing,
    leads,
    all,
    byName,
    indexAt,
    onPath,
    pathYaw,
    liftAt,
    sample,
    timeAt,
    tourAt,
    actorsAt,
    floorZ,
  });
})();
