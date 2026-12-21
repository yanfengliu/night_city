// The day belongs to Kasumi. Simu takes metres and elapsed seconds, independent of Blender.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { Facility, Journey, NavGrid, ServiceLine, counter, position, sample } from '../../Simu/src/index.ts';

export const clock = (h, m = 0, s = 0) => 3600 * h + 60 * m + s;
export const shutter = clock(23, 41);
const portions = 14;
const origin = [-105.91, 97.885, 0.191];
const stall = (u, v) => [origin[0] + v, origin[1] - u];
export const places = {
  central: [-62, 84.4],
  canal: [-199, 84.4],
  apartments: [-109.5, 104.7],
  home: [-110.77, 104.67],
  onpa: [-204.2, 84.45],
  quays: [-200.9, 83.1],
  shuttle: [-59.65, 83.17],
  rail: [-59.65, 84.44],
  bakery: [-59.65, 85.57],
  depot: [-111.75, 104.72],
  workshop: [-107.35, 104.67],
  flat: [-105.9, 104.67],
  bike: [-107.32, 91.4],
  lockers: [-117.56, 85.7],
  coffee: [-105.44, 94.61],
  till: stall(0.55, -1.32),
  first: stall(1.53, -1.36),
  grill: stall(0.55, -0.085),
  prep: stall(-0.04, 0.41),
  aisle: stall(-0.52, -0.223),
  leave: [-108.16, 97.31],
  blue: stall(-1.27, -1.3),
  red: stall(-0.46, -1.3),
  blueAisle: stall(-1.27, -1.97),
  redAisle: stall(-0.46, -1.97),
  flowers: [-111.17, 81.845],
  ribbon: [-111.13, 80.105],
  back: [-113.54, 79.94],
  drumA: [-114.51, 94.889],
  drumB: [-114.51, 95.775],
  bench: [-113.401, 97.4],
  change: [-114.6, 93.98],
  wait: [-113.36, 95.66],
};
// [west, south, east, north]. These are clearance envelopes for a walker's centre.
// Keep the laundry's sliding door open, and leave the north end of the cart open for staff.
const obstacles = [
  [-112.85, 88, -112.15, 93.22],
  [-112.85, 94.38, -112.15, 99.91],
  [-114.95, 87.63, -112.5, 88.36],
  [-114.95, 99.14, -112.5, 100],
  [-112.37, 88.6, -111.56, 90.8],
  [-112.37, 96.77, -111.56, 99.28],
  [-114.5, 91.15, -113.3, 92.59],
  [-114.91, 97.72, -113.62, 99.35],
  [-113.92, 88.2, -112.92, 91.01],
  [-113.9, 97.68, -112.9, 98.91],
  [-107.2, 90.39, -105.47, 93.03],
  [-105.19, 90, -103.52, 95.7],
  [-106.21, 95.58, -104.1, 96.25],
  [-105.39, 96.03, -104.05, 100.14],
  [-107.11, 95.58, -106.21, 100.14],
  [-106.23, 98.85, -105.635, 99.97],
  [-115.2, 80.32, -106.4, 81.7],
  [-115.2, 81.3, -111.92, 82.85],
  [-110.52, 81.3, -106.4, 82.85],
  [-115.31, 78, -113.73, 81.13],
  [-107.86, 78, -106.3, 81.13],
  [-119.97, 86, -114.63, 87.78],
  [-113.91, 86.7, -113.14, 87.48],
  [-107.63, 86.69, -106.92, 87.46],
  [-104.92, 86.33, -103.45, 89.8],
];
for (let i = 1; i < 25; i++) {
  const x = -207.75 + (i * 151.03) / 25;
  obstacles.push([x - 0.4, 85.84, x + 0.4, 86.64]);
  if (i !== 16) obstacles.push([x - 0.4, 81.66, x + 0.4, 82.47]);
}
const rect = (a, b, c, d) => ({ outer: [a, b, c, b, c, d, a, d] });
export function floor(extensions = [], clearances = []) {
  const blocked = obstacles.concat(clearances);
  return new NavGrid(
    [
      rect(-207, 82.38, -58, 85.94),
      rect(-111.86, 81.68, -110.61, 82.58),
      rect(-112.21, 85.6, -104.6, 105.22),
      rect(-114.81, 88.33, -112.05, 99.14),
      rect(-113.8, 79.53, -108.1, 80.36),
      ...extensions.map((bounds) => rect(...bounds)),
    ],
    0.1,
    { edge: 3, within: 0, share: 0 },
    (x, y) => !blocked.some(([a, b, c, d]) => a <= x && x <= c && b <= y && y <= d),
  );
}

export function simulate() {
  const grid = floor(),
    people = [],
    profiles = {},
    orders = [],
    cycles = [];
  function resident(id, role, start, place, speed = 1.25) {
    const j = new Journey(id, start, place, places[place], speed);
    people.push(j);
    profiles[id] = role;
    return j;
  }
  const go = (j, p) => j.walk(grid, p, places[p]);
  const until = (j, action, end) => j.stay(action, end - j.now);
  const post = (p, name) => p.activities.filter((a) => a.action === name);
  // A morning visit, a commute and a second stop on the way home use one identity.
  const mei = resident('Mei', 'Station bookseller', clock(7, 16), 'apartments');
  go(mei, 'coffee').stay('buy coffee', 28);
  go(mei, 'central')
    .stay('open bookshop', 4 * 3600)
    .stay('lunch break', 1800)
    .stay('shelve new arrivals', 3 * 3600)
    .stay('balance the till', 1800);
  go(mei, 'home');
  until(mei, 'home', clock(23, 18));
  const ren = resident('Ren', 'Studio assistant', clock(14), 'apartments', 1.39);
  go(ren, 'onpa');
  until(ren, 'catalogue records', clock(18, 40));
  ren.stay('meal break', 2400);
  until(ren, 'work at Onpa', clock(23, 36));
  // Jun reserves flowers during a break. Yui sets them aside before leaving the counter.
  const yui = resident('Yui', 'Florist', clock(16, 31), 'back');
  const jun = resident('Jun', 'Nurse on the way home', clock(15, 29), 'apartments', 1.32);
  go(jun, 'central');
  go(jun, 'shuttle');
  until(jun, 'hospital shift', clock(19, 30));
  jun.stay('meal break', 300).stay('call Hana Flowers', 60).stay('finish break', 1140);
  until(jun, 'ward rounds', clock(23, 39, 15));
  go(jun, 'central');
  until(jun, 'leave the shuttle', clock(23, 39, 20));
  go(yui, 'ribbon').stay('trim stems', 1320);
  const call = post(jun, 'call Hana Flowers')[0];
  until(yui, 'staff Hana', call.start);
  until(yui, 'take Jun’s order', call.end);
  yui.stay('reserve stems for Jun', 240);
  until(yui, 'staff Hana', clock(20, 0));
  go(yui, 'back').stay('meal break', 1500);
  go(yui, 'ribbon');
  until(yui, 'staff Hana', clock(23, 55));
  go(yui, 'back').stay('close shop', 740);
  go(jun, 'flowers');
  if (!post(yui, 'staff Hana').some((a) => a.start <= jun.now && jun.now + 105 <= a.end))
    throw new Error('Hana is closed');
  jun.stay('collect bouquet', 105);
  go(jun, 'apartments');

  // The load keeps its numbered machine even when its owner leaves for supper.
  const machines = new Facility(2),
    drums = ['drumA', 'drumB'];
  function load(j, desk, seconds) {
    go(j, 'change').stay('change coins', 31);
    const id = people.indexOf(j),
      slot = machines.arrive(id);
    if (slot < 0) throw new Error('No washer free');
    const drum = drums[slot];
    go(j, drum).stay('load wash', 48);
    const end = j.now + seconds;
    cycles.push({ owner: j.id, drum, start: j.now, end });
    go(j, desk);
    return () => {
      go(j, drum);
      if (j.now < end) until(j, 'watch drum', end);
      j.stay('empty wash', 54);
      machines.release(id);
      go(j, 'apartments');
    };
  }
  const finishMei = load(mei, 'bench', 40 * 60);
  until(mei, 'read novel', cycles[0].end - 5);
  const finishRen = load(ren, 'wait', 32 * 60);
  const aki = resident('Aki', 'Parcel clerk', clock(15, 45), 'apartments');
  go(aki, 'lockers').stay('collect returns', 210);
  go(aki, 'depot');
  until(aki, 'sort parcels', clock(19, 15));
  aki.stay('meal break', 1800);
  until(aki, 'prepare final delivery', clock(23, 39, 5));
  go(aki, 'apartments');
  until(aki, 'check address', clock(23, 39, 35));
  go(aki, 'lockers').stay('scan parcel', 103);
  go(aki, 'apartments');
  const riku = resident('Riku', 'Last train driver', clock(16, 9), 'apartments');
  go(riku, 'rail').stay('sign on', 600);
  until(riku, 'drive evening trains', clock(20, 15));
  riku.stay('meal break', 1800);
  until(riku, 'drive late trains', clock(23, 39));
  go(riku, 'central');
  until(riku, 'start layover', clock(23, 39, 12));
  go(riku, 'coffee').stay('drink coffee', 120);
  go(riku, 'central');
  if (riku.now > clock(23, 44)) throw new Error('Missed the last train');
  until(riku, 'check platform', clock(23, 44));

  // The first cook preps the cart. The second arrives before handover and closes it.
  const dawn = resident('Fumi', 'Evening cook', clock(16, 20), 'central');
  go(dawn, 'prep').stay('make stock', 1800);
  go(dawn, 'grill');
  until(dawn, 'staff Kome', clock(21, 59, 54));
  go(dawn, 'aisle');
  go(dawn, 'apartments');
  const cook = resident('Nao', 'Supper cook', clock(21, 41), 'apartments');
  go(cook, 'prep');
  until(cook, 'handover', clock(22));
  go(cook, 'grill');
  until(cook, 'staff Kome', clock(25, 0));
  go(cook, 'prep').stay('wash pans', 900);
  go(cook, 'apartments');
  // Leave room for the longest service and its approach before changing cooks.
  const shifts = [dawn, cook].flatMap((j) =>
    post(j, 'staff Kome').map((a) => ({
      start: a.start,
      end: a.end,
      lastCall: a.end - 100,
      id: j.id,
    })),
  );

  const diners = [
    [
      'Chie',
      'Caretaker',
      clock(17, 12),
      'canal',
      'central',
      clock(8, 35),
      'apartments',
      'quays',
      'maintain the quays',
    ],
    [
      'Jo',
      'Bicycle mechanic',
      clock(18, 43),
      'apartments',
      'canal',
      clock(10, 12),
      'canal',
      'workshop',
      'repair bicycles',
    ],
    [
      'Kei',
      'Ferry hand',
      clock(19, 22),
      'central',
      'canal',
      clock(19, 8),
      'central',
      'central',
      'collect duty roster',
    ],
    [
      'Haru',
      'Porter',
      clock(21, 59),
      'apartments',
      'central',
      clock(21, 45),
      'apartments',
      'apartments',
      'change for work',
    ],
    [
      'Sora',
      'Bakery owner',
      clock(23, 26),
      'central',
      'blue',
      clock(15, 20),
      'apartments',
      'bakery',
      'bake and serve',
    ],
    [
      'Iori',
      'Night cleaner',
      clock(23, 31),
      'apartments',
      'red',
      clock(15, 57),
      'central',
      'flat',
      'sleep before work',
    ],
    [
      'Tao',
      'Swift rider',
      clock(23, 40, 24),
      'bike',
      'bike',
      clock(23, 39, 51),
      'bike',
      'bike',
      'lock bike and check order',
    ],
    [
      'Mio',
      'Night porter',
      clock(24, 13),
      'canal',
      'central',
      clock(23, 44),
      'central',
      'canal',
      'check in ferry arrivals',
    ],
  ].map(([id, role, depart, from, next, start, entry, work, task]) => {
    const j = resident(id, role, start, entry);
    if (work !== entry) go(j, work);
    const transfer =
      work === from ? 0 : new Journey(id, 0, work, places[work], j.speed).walk(grid, from, places[from]).now;
    if (depart - start > 8 * 3600) {
      j.stay(task, 4 * 3600).stay('meal break', 1800);
    }
    until(j, task, depart - transfer);
    if (work !== from) go(j, from);
    go(j, 'first');
    return { j, next };
  });
  // Ren starts a wash, then queues for rice to go at the end of the record-shop shift.
  until(ren, 'check messages', clock(23, 40, 41));
  go(ren, 'first');
  diners.push({ j: ren, next: 'wait' });
  const c = counter(),
    line = new ServiceLine([c], { recent: 8, atDesk: 1 });
  line.setOpen(1);
  let stock = portions;
  const pending = new Map();
  for (let t = clock(16); t <= clock(25); t++) {
    const crew = shifts.find((a) => a.start <= t && t < a.end);
    c.attended = !!crew && stock > 0 && t < crew.lastCall;
    for (const [i, { j }] of diners.entries()) {
      if (!pending.has(i) && j.now === t) {
        pending.set(i, 'line');
        line.join(i, t);
      }
    }
    if (c.serving >= 0 && !c.arrived && diners[c.serving].j.now === t) line.arrive(c.serving, t);
    line.step(
      t,
      (i) => (diners[i].j.id === 'Tao' ? 46 : 82),
      (i, _, waited) => {
        const { j } = diners[i];
        if (waited) j.stay('queue', waited);
        go(j, 'till');
        const ticket = {
          number: orders.length + 1,
          customer: j.id,
          cook: crew.id,
          called: t,
          start: j.now,
          waited,
        };
        pending.set(i, ticket);
        orders.push(ticket);
      },
      (i) => {
        const { j, next } = diners[i],
          ticket = pending.get(i);
        if (j.now >= t || crew?.id !== ticket.cook) throw new Error('Unstaffed service');
        j.stay('collect supper', t - j.now);
        ticket.end = t;
        ticket.remaining = --stock;
        if (next === 'bike' || next === 'blue' || next === 'red') go(j, 'leave');
        if (next === 'blue' || next === 'red') go(j, next + 'Aisle');
        go(j, next);
        if (next === 'blue' || next === 'red') {
          j.stay(next === 'blue' ? 'eat soup' : 'drink tea', next === 'blue' ? 1140 : 840);
          go(j, next + 'Aisle');
          go(j, next === 'blue' ? 'apartments' : 'central');
        } else if (next === 'bike') j.stay('pack delivery', 40);
      },
    );
  }
  if (line.size || orders.length !== diners.length) throw new Error('Unfinished orders');
  finishMei();
  until(ren, 'wait for wash', cycles[1].end - 5);
  finishRen();
  if (machines.users) throw new Error('Uncollected laundry');
  return { people, orders, cycles, profiles, shifts };
}

export function snapshot(day, at = shutter) {
  const result = sample(day.people, at);
  const order = day.orders.find((o) => o.start <= at && at < o.end);
  const loads = day.cycles.filter((a) => a.start <= at && at < a.end);
  const ticket = order && { number: order.number, customer: order.customer, cook: order.cook };
  return {
    ...result,
    origin,
    order: ticket,
    loads,
    stock: portions - day.orders.filter((o) => o.end <= at).length,
  };
}

// The offline map has no clock or movement rules of its own. Bake each walking second
// from the same sampling code as the Blender snapshot. Stationary spans need one point.
export function replay(day) {
  const actors = day.people.map(({ id, activities }) => ({
    id,
    role: day.profiles[id],
    log: activities.map((a) => {
      const n = a.action === 'walk' ? a.end - a.start : 1;
      const points = Array.from({ length: n }, (_, i) =>
        position(a, a.start + i).xy.map((v) => Number(v.toFixed(3))),
      );
      return { action: a.action, place: a.place, start: a.start, end: a.end, points };
    }),
  }));
  const { orders, cycles, shifts } = day;
  return 'const COURT = ' + JSON.stringify({ shutter, actors, orders, cycles, shifts, portions }) + ';\n';
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const day = simulate(),
    snap = snapshot(day);
  writeFileSync(new URL('./snapshot.json', import.meta.url), JSON.stringify(snap, null, 2) + '\n');
  writeFileSync(new URL('./day.js', import.meta.url), replay(day));
  console.table(snap.actors.map(({ id, action, place, xy }) => ({ id, action, place, xy: xy.join(', ') })));
  console.table(day.orders);
}
