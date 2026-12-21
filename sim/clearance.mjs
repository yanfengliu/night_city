// Simu interpolates a journey by distance. Split its polylines into pieces
// with constant velocity to test the whole interval, including between frames.
export function legs({ id, activities }) {
  const result = [];
  for (const a of activities) {
    const { start, end, path, z = 0, place } = a;
    // Lift rides are checked separately against the exclusive cab schedule.
    if (a.to !== undefined || a.offstage) continue;
    const distances = path.slice(1).map(([x, y], i) => Math.hypot(x - path[i][0], y - path[i][1]));
    const length = distances.reduce((d, s) => d + s, 0);
    if (!length) {
      result.push({ id, place, start, end, x: path[0][0], y: path[0][1], z, vx: 0, vy: 0 });
      continue;
    }
    let at = start;
    for (const [i, d] of distances.entries()) {
      if (!d) continue;
      const [x, y] = path[i],
        duration = ((end - start) * d) / length;
      const vx = (path[i + 1][0] - x) / duration,
        vy = (path[i + 1][1] - y) / duration;
      result.push({ id, place, start: at, end: at + duration, x, y, z, vx, vy });
      at += duration;
    }
  }
  return result;
}

export function conflict(booked, candidate, clearance = 0.56, delay = 0) {
  for (const b of candidate)
    for (const a of booked) {
      const start = Math.max(a.start, b.start + delay),
        end = Math.min(a.end, b.end + delay);
      if (start >= end || a.z !== b.z) continue;
      const dx = a.vx - b.vx,
        dy = a.vy - b.vy;
      const x = a.x + a.vx * (start - a.start) - b.x - b.vx * (start - b.start - delay);
      const y = a.y + a.vy * (start - a.start) - b.y - b.vy * (start - b.start - delay);
      // Project time onto the relative path and clamp it to the shared interval.
      const offset = Math.min(end - start, Math.max(0, -(x * dx + y * dy) / (dx * dx + dy * dy || 1)));
      const gap = Math.hypot(x + dx * offset, y + dy * offset);
      if (gap < clearance)
        return { at: start + offset, first: a.id, second: b.id, from: a.place, to: b.place, gap };
    }
  return null;
}
