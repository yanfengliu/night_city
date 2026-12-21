// The station and north quay are the two entrances to the neighbourhood.
// Trains and ferries take people off the visible streets between shifts.
import { Journey, NavGrid } from '../../Simu/src/index.ts';
import '../follow/places.js';
import { clock } from './court.mjs';
import { legs, conflict } from './clearance.mjs';

const east = -Math.PI / 2,
  south = Math.PI;
const { stops } = globalThis.Kasumi;
const apron = new NavGrid([{ outer: [-207, 143, -205.52, 143, -205.52, 145, -207, 145] }], 0.09, {
  edge: 3,
  within: 0,
  share: 0,
});

// Each pair gives the passing time near a shop on the way to work and back.
// Outbound east means the ferry brings the worker in from the north quay.
const roster = [
  ['Miki', 'Pharmacy assistant', 'Aki', [1.68, 0.69, 0.83], true, -81, clock(7, 17, 5), clock(15, 17, 39)],
  ['Sei', 'Ferry engineer', 'Iori', [0.62, 1.12, 0.89], false, -94, clock(7, 16, 57), clock(15, 17, 51)],
  ['Ume', 'Produce buyer', 'Yui', [2.18, 0.91, 0.58], false, -73, clock(7, 17, 10), clock(15, 17, 31)],
  ['Tetsu', 'Station porter', 'Jun', [0.61, 1.19, 1.76], true, -63, clock(7, 16, 56), clock(15, 17, 24)],
  ['Kana', 'Quay florist', 'Sora', [1.18, 0.6, 0.74], false, -103, clock(7, 16, 55), clock(15, 18, 9)],
  ['Isao', 'Gallery attendant', 'Riku', [1.43, 1.47, 1.47], true, -104, clock(7, 17, 13), clock(15, 18, 1)],
  ['Rina', 'Hotel concierge', 'Yui', [0.83, 0.87, 1.73], true, -131, clock(14, 0, 28), clock(23, 37, 4)],
  [
    'Eiji',
    'Harbour radio operator',
    'Jun',
    [0.72, 0.72, 0.72],
    false,
    -153,
    clock(14, 0, 43),
    clock(23, 36, 37),
  ],
  [
    'Chiaki',
    'Newsstand attendant',
    'Iori',
    [1.24, 0.77, 0.73],
    true,
    -169,
    clock(14, 0, 59),
    clock(23, 36, 29),
  ],
  [
    'Masa',
    'Cinema projectionist',
    'Riku',
    [1.61, 1.31, 0.86],
    true,
    -197,
    clock(14, 1, 12),
    clock(23, 36, 6),
  ],
  ['Aya', 'Kitchen assistant', 'Aki', [1.02, 0.72, 1.05], false, -184, clock(14, 1, 5), clock(23, 36, 12)],
  ['Ko', 'Ferry purser', 'Sora', [0.48, 0.81, 1.69], false, -132, clock(14, 0, 34), clock(23, 36, 58)],
];
export const sales = [
  {
    at: clock(8, 9),
    id: 'Kaede',
    look: 'Yui',
    tint: [1.26, 1.06, 0.64],
    item: 'a poetry collection',
    browse: 336,
  },
  {
    at: clock(10, 34),
    id: 'Itsuki',
    look: 'Iori',
    tint: [0.84, 1.16, 1.22],
    item: 'a travel guide',
    browse: 921,
  },
  { at: clock(13, 34), id: 'Nana', look: 'Sora', tint: [0.82, 0.71, 1.7], item: 'a paperback', browse: 426 },
  {
    at: clock(14, 36),
    id: 'Tomoe',
    look: 'Aki',
    tint: [1.97, 0.82, 0.66],
    item: 'a gift for a friend',
    browse: 720,
  },
];

// Keep each walk intact. If two travellers would meet on the narrow stairs,
// assign the flexible trip a slightly earlier or later train instead.
function reserve(booked, j, target, margin = 180) {
  const passage = legs(j);
  for (let i = 0; i <= 2 * margin; i++) {
    const delay = target + (i % 2 ? 1 : -1) * Math.ceil(i / 2);
    if (conflict(booked, passage, 0.62, delay)) continue;
    const activities = j.activities.map((a) => ({
      ...a,
      start: a.start + delay,
      end: a.end + delay,
      z: 0,
      title: a.title ?? a.action,
      pose: a.pose ?? 'walk',
    }));
    booked.push(...legs({ id: j.id, activities }));
    return activities;
  }
  throw Error(
    'No open path for ' +
      j.id +
      ' at ' +
      target +
      ' ' +
      JSON.stringify(conflict(booked, passage, 0.62, target)),
  );
}
function trip(grid, id, forward, speed, cross, at, booked) {
  const lane = forward ? 83.312 : 85.106;
  const stopsAlong = [
    ['northEnd', stops.northEnd],
    ['bend', [-212.54, 118.96]],
    ['stairs', [-210.31, 112.73]],
    ['quay', [-210.321, 91.34]],
    ['pier', [-212.39, 87.37]],
    ['westGate', [-211.988, lane]],
    ['gate7', [-47.13, lane]],
    ['stationEast', stops.stationEast],
  ];
  if (!forward) stopsAlong.reverse();
  const j = new Journey(id, 0, ...stopsAlong[0], speed);
  for (const [place, xy] of stopsAlong.slice(1)) {
    j.walk(grid, place, xy);
    j.activities.at(-1).title = forward ? 'Walking to the station' : 'Heading to the north ferry';
  }
  const arc = legs(j).find((a) => Math.abs(a.vx) > 1 && Math.abs(a.vy) < 0.05 && a.end - a.start > 50);
  if (!arc) throw Error('No through route for ' + id);
  return reserve(booked, j, Math.round(at - arc.start - (cross - arc.x) / arc.vx));
}

function visit(grid, id, origin, speed = 1.27, start = 0) {
  const j = new Journey(id, start, origin, stops[origin], speed);
  const atStore = origin === 'stationEast';
  const names = {
    stationEast: 'Catching the train',
    northEnd: 'Catching the ferry',
    customer: 'Taking a book to the till',
    recordSeat: 'Taking a seat',
    secondSeat: 'Taking a seat',
    poetry: 'Looking for the poetry shelves',
    display: 'Browsing the window display',
    wrap: 'Back to the wrapping bench',
    tillSide: 'Around the counter',
    staffPoint: 'Making room at the till',
    register: 'Taking the till',
    returns: 'To the returns cart',
    staffTea: 'To the window seat',
    crates: 'Looking through the record bins',
    serviceGap: 'Around the listening bar',
    deck: 'Taking the deck',
  };
  function go(place, pose = 'walk') {
    const seated = pose === 'sitHigh' || pose === 'riseHigh';
    j.walk(seated ? apron : grid, place, stops[place]);
    const a = j.activities.at(-1);
    a.pose = pose;
    a.title = names[place] ?? (atStore ? 'Visiting Tide Books' : 'Visiting Onpa Records');
    return api;
  }
  function stay(title, span, pose, face) {
    if (span <= 0) throw Error(id + ' missed ' + title);
    j.stay(title, span);
    Object.assign(j.activities.at(-1), { pose, face });
    return api;
  }
  const until = (title, end, pose, face) => stay(title, end - j.now, pose, face);
  const api = { go, stay, until, j };
  return api;
}
function book(grid, booked, sale, i) {
  const { id, browse, item, at, look, tint } = sale;
  const customer = visit(grid, id, 'stationEast');
  customer
    .go('arcade')
    .go('bookDoor')
    .go('bookAisle')
    .go('salesFloor')
    .go(i % 2 ? 'display' : 'poetry')
    .stay('Choosing ' + item, browse, 'read', i % 2 ? south : east)
    .go('salesFloor', 'carryBooks')
    .go('customer', 'carryBooks');
  const start = at - customer.j.now;
  customer
    .stay('Buying ' + item, 37, 'pay', south)
    .go('bookDoor', 'carryBooks')
    .go('arcade', 'carryBooks')
    .go('stationEast', 'carryBooks');
  return { id, job: 'Bookshop customer', look, tint, activities: reserve(booked, customer.j, start, 0) };
}

function listen(grid, booked, id, look, tint, at, span, front) {
  const entrance = front ? 'barNorth' : 'barSouth',
    seat = front ? 'recordSeat' : 'secondSeat';
  const guest = visit(grid, id, 'northEnd');
  guest.go('recordsDoor').go('records').go(entrance).go(seat, 'sitHigh');
  const start = at - guest.j.now;
  guest
    .stay('Listening to a record', span, 'listen', east)
    .go(entrance, 'riseHigh')
    .go('records')
    .go('recordsDoor')
    .go('northEnd');
  return { id, job: 'Onpa regular', look, tint, activities: reserve(booked, guest.j, start) };
}

// The second bookseller covers lunch, then takes the till for the evening.
// The guest DJ sets up a little before Ren breaks for supper on the quay.
function relief(grid, booked, people) {
  const shift = (id, name) => {
    const chapter = people.find((p) => p.id === id).chapters.find((c) => c.name === name);
    if (!chapter) throw Error('Missing shift ' + name);
    return chapter.at;
  };
  const north = 0,
    west = Math.PI / 2;
  const lunch = shift('Mei', 'Lunch');
  const handover = shift('Mei', 'Return');
  const shop = visit(grid, 'Yoshi', 'stationEast', 1.29, lunch - 660);
  shop
    .go('arcade')
    .go('bookDoor')
    .go('bookAisle')
    .go('wrap')
    .until('Checking the mail orders', lunch - 7, 'books', north)
    .until('Taking the lunch shift', lunch + 3, 'greet', east)
    .go('register')
    .until('Covering the till for Mei', lunch + 1810, 'register', north)
    .go('wrap')
    .stay('Packing online orders', 2952, 'books', north)
    .go('returns')
    .until('Logging the morning returns', clock(14, 11), 'books', south)
    .go('staffTea')
    .until('A snack by the window', clock(14, 34), 'eat', south)
    .go('tillSide')
    .go('wrap')
    .until('Checking the evening orders', handover - 8, 'books', north)
    .go('staffPoint')
    .until('Taking over from Mei', handover + 6, 'greet', east)
    .go('register')
    .until('Working the evening till', clock(19, 8), 'register', north)
    .go('bookDoor')
    .go('arcade')
    .stay('Locking up Tide Books', 8, 'key', south)
    .go('stationEast');
  const meal = shift('Ren', 'Break');
  const guest = visit(grid, 'Mako', 'northEnd', 1.31, meal - 1300);
  guest
    .go('recordsDoor')
    .go('records')
    .go('crates')
    .until('Picking records for a guest set', meal + 20, 'records', west)
    .go('serviceGap')
    .go('deck')
    .until('Playing the early evening set', clock(20, 41, 28), 'mix', west)
    .go('serviceGap')
    .go('barNorth')
    .until('Leaving the deck to Ren', clock(20, 41, 44), 'greet', north)
    .go('records')
    .go('recordsDoor')
    .go('northEnd');
  return [
    {
      id: shop.j.id,
      job: 'Evening bookseller',
      look: 'Iori',
      tint: [1.71, 1.29, 0.83],
      activities: reserve(booked, shop.j, 0, 0),
    },
    {
      id: guest.j.id,
      job: 'Guest DJ',
      look: 'Aki',
      tint: [1.15, 0.63, 1.56],
      activities: reserve(booked, guest.j, 0, 0),
    },
  ];
}

export function neighbours(grid, people) {
  const booked = people.flatMap(legs);
  const cast = relief(grid, booked, people);
  cast.push(...sales.map((sale, i) => book(grid, booked, sale, i)));
  cast.push(
    listen(grid, booked, 'Dai', 'Iori', [1.02, 1.14, 0.8], clock(15, 37), 28 * 60, false),
    listen(grid, booked, 'Yuka', 'Sora', [0.9, 0.61, 0.81], clock(20, 40), 42 * 60, true),
    listen(grid, booked, 'Mari', 'Yui', [1.38, 0.8, 1.09], clock(21, 3), 39 * 60, false),
    listen(grid, booked, 'Kento', 'Jun', [0.57, 0.93, 1.47], clock(22, 53), 38 * 60, true),
  );
  for (const [i, [id, job, look, tint, forward, x, out, back]] of roster.entries()) {
    const speed = 1.194 + ((i * 7) % 13) * 0.023;
    const a = trip(grid, id, forward, speed, x, out, booked);
    const b = trip(grid, id, !forward, speed * 0.963, x, back, booked);
    const last = a.at(-1);
    const work = new Journey(id, last.end, last.place, last.path.at(-1));
    work.stay(job, b[0].start - last.end);
    const shift = { ...work.activities[0], title: job, z: 0, pose: 'stand', offstage: true };
    cast.push({ id, job, look, tint, bag: i % 3 !== 0, activities: [...a, shift, ...b] });
  }
  return cast;
}
