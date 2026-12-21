// Optional bridge to Simu's offline trace inspector. This reads the same
// portable day as the 3D viewer. Time in a trace is real elapsed time.
import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import '../follow/places.js';
import '../follow/day.js';
import '../follow/motion.js';
import '../follow/playback.js';

const K = globalThis.Kasumi;
const { stamp } = K;
export const clips = [
  {
    id: 'morning',
    name: 'Mei passes Central',
    from: 26160,
    to: 26276,
    at: 26227,
    bounds: [-121, -109, -39, -72],
  },
  { id: 'books', name: 'A book for Kaede', from: 29329, to: 29398, at: 29354, bounds: [-65, -87, -46, -72] },
  {
    id: 'water',
    name: 'Ren returns along the quay',
    from: 84884,
    to: 85035,
    at: 84920,
    bounds: [-218, -153, -102, -80],
  },
  {
    id: 'supper',
    name: 'Order 07 to order 08',
    from: 85220,
    to: 85300,
    at: K.day.shutter,
    bounds: [-122, -108, -102, -78],
  },
];

const lots = [
  ['floor', -213, 82.4, -41, 85.94, 'West Passage'],
  ['floor', -213.4, 85.94, -209.46, 152, 'Shio'],
  ['floor', -209.46, 142.8, -208.53, 143.89],
  ['floor', -114.23, 79.1, -107.37, 82.4, 'Hana'],
  ['floor', -112.3, 85.94, -104.38, 106],
  ['floor', -116, 88.11, -112.36, 99.63, 'Nami Laundry'],
  ['floor', -62.93, 74, -50.09, 82.4, 'Tide Books'],
  ['floor', -208.53, 138, -202.35, 149.73, 'Onpa Records'],
  ['station', -110.83, 106.47, -108.13, 108.99, 'Lift'],
  ['station', -107, 95.64, -105, 100, 'Kome'],
  ['station', -115.9, 94.43, -115.2, 96.21, '05 / 06'],
  ['station', -205.08, 139.21, -203.98, 148.79, 'Decks'],
  ['station', -60.5, 78.64, -57.42, 79.29, 'Till'],
];
const round = (x) => Math.round(x * 1e4) / 1e4;
export function capture({ record, rectangle }, clip) {
  const { name, bounds, from, to, at } = clip;
  const [l, t, r, b] = bounds;
  const hz = 4;
  const shapes = [];
  for (const [kind, x0, y0, x1, y1, label] of lots) {
    const x = Math.max(l, x0),
      y = Math.max(t, -y1);
    const w = Math.min(r, x1) - x,
      h = Math.min(b, -y0) - y;
    if (w > 0 && h > 0) shapes.push(rectangle(kind, x, y, w, h, label));
  }
  return record(
    {
      name,
      source: 'Kasumi · District 09 · ' + stamp(from) + ' – ' + stamp(to),
      unit: 'm',
      bounds,
      shapes,
      hz,
      initial: (at - from) * hz,
    },
    (to - from) * hz + 1,
    (_, elapsed) => {
      const time = from + elapsed;
      const states = K.actorsAt(null, time).filter(
        (s) => s.z < 0.1 && s.x >= l && s.x <= r && -s.y >= t && -s.y <= b,
      );
      const focus = clip.id === 'supper' ? 'Nao' : clip.id === 'water' ? 'Ren' : 'Mei';
      const actors = states
        .sort((a, b) => Number(b.person.id === focus) - Number(a.person.id === focus))
        .map(({ person, a, x, y, yaw }) => ({
          id: person.id,
          action: a.title,
          place: a.zone ?? a.place,
          xy: [round(x), round(-y)],
          facing: [round(-Math.sin(yaw)), round(-Math.cos(yaw))],
        }));
      const stations = [],
        notes = [];
      if (elapsed === 0 || time === at) notes.push('District clock ' + stamp(time));
      if (clip.id === 'supper') {
        const active = K.day.orders.find((o) => o.called <= time && time < o.end);
        const queue = states
          .filter((s) => s.a.pose === 'phone' && s.a.place === 'first')
          .map((s) => s.person.id);
        stations.push({ name: 'Kome', busy: [active?.customer ?? null], queue });
        stations.push({
          name: 'Washers 05 and 06',
          busy: K.day.cycles.map((c) => (time >= c.start && time < c.end ? c.owner : null)),
          queue: [],
        });
        if (time === active?.called)
          notes.push({ id: active.customer, note: stamp(time) + ' · Called for order ' + active.number });
      }
      if (clip.id === 'books') {
        const buyer = states.find((s) => s.a.place === 'customer' && s.a.pose === 'pay');
        stations.push({ name: 'Tide Books', busy: [buyer?.person.id ?? null], queue: [] });
      }
      return { actors, stations, notes };
    },
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const inspector = await import('../../Simu/viewer/trace.mjs');
  const folder = new URL('../.cache/kasumi-traces/', import.meta.url);
  mkdirSync(folder, { recursive: true });
  for (const clip of clips) {
    const trace = capture(inspector, clip);
    const path = new URL(clip.id + '.json', folder);
    writeFileSync(path, JSON.stringify(trace) + '\n');
    console.log(clip.name, trace.frames.length + ' frames', path.href);
  }
}
