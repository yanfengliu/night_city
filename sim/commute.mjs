// Build the 3D day with the same people, service times and clock as Nami Court.
// Simu solves each walk on the occupied floor. A lift ride changes height at one XY.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { NavGrid, Journey, Facility, route } from '../../Simu/src/index.ts';
import { clock, floor, places, shutter, simulate } from './court.mjs';
import '../follow/places.js';
import { neighbours, sales } from './neighbours.mjs';

const { rooms, street, stops } = globalThis.Kasumi;
const point = { ...places, ...stops };
const n = 0,
  w = Math.PI / 2,
  s = Math.PI,
  e = -Math.PI / 2;
export function grids() {
  return {
    outside: floor(street.floor, street.blocked),
    upstairs: new NavGrid(
      rooms.floor.map(([a, b, c, d]) => ({ outer: [a, b, c, b, c, d, a, d] })),
      0.08,
      { edge: 5, within: 0, share: 0 },
      (x, y) => !rooms.blocked.some(([a, b, c, d]) => a <= x && x <= c && b <= y && y <= d),
    ),
  };
}

// Each change of floor needs an approach, time for the doors, a ride and a walk out.
// The raw activities remain Simu activities and can be sampled at fractional seconds.
class Plan {
  constructor(source, grids, level, unit, job, from, start) {
    const { id, speed } = source;
    this.id = id;
    this.source = source.activities;
    this.grids = grids;
    this.height = level;
    this.home = level;
    this.unit = unit;
    this.job = job;
    this.journey = new Journey(id, start, from, point[from], speed);
    this.activities = this.journey.activities;
    this.chapters = [];
    this.rides = [];
    this.zone = 'Apartment ' + unit;
    this.outfit = 'home';
  }
  get now() {
    return this.journey.now;
  }
  get grid() {
    return this.height ? this.grids.upstairs : this.grids.outside;
  }
  get place() {
    return this.journey.place;
  }
  chapter(name, zone) {
    this.chapters.push({ name, at: this.now });
    return this.in(zone);
  }
  in(zone) {
    this.zone = zone;
    return this;
  }
  wear(outfit) {
    this.outfit = outfit;
    return this;
  }
  tag(title, pose, face) {
    Object.assign(this.activities.at(-1), {
      title,
      pose,
      face,
      z: this.height,
      zone: this.zone,
      outfit: this.outfit,
    });
    return this;
  }
  go(to, title, pose = 'walk') {
    if (this.place === to) return this;
    const start = this.now;
    this.journey.walk(this.grid, to, point[to]);
    if (start === this.now) throw Error('Duplicate stop ' + to);
    return this.tag(title, pose);
  }
  do(what, seconds, pose, face) {
    if (seconds <= 0) throw Error([this.id, this.place, what, this.now, seconds].join(' '));
    this.journey.stay(what, seconds);
    return this.tag(what, pose, face);
  }
  // A chair is blocked for ordinary foot traffic. The last step onto the
  // cushion and the first step off it have their own short approach.
  sit(seat, face, title = 'Taking a seat') {
    const from = this.place,
      a = point[from],
      b = point[seat];
    const l = Math.min(a[0], b[0]) - 0.18,
      r = Math.max(a[0], b[0]) + 0.18;
    const d = Math.min(a[1], b[1]) - 0.18,
      u = Math.max(a[1], b[1]) + 0.18;
    const floor = new NavGrid([{ outer: [l, d, r, d, r, u, l, u] }], 0.05, { edge: 3, within: 0, share: 0 });
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 1) throw Error('Seat is not within reach');
    this.seat = { from, face, floor };
    this.journey.walk(floor, seat, b);
    return this.tag(title, 'sitLow', face);
  }
  rise(title = 'Getting up') {
    const { from, face, floor } = this.seat;
    this.journey.walk(floor, from, point[from]);
    this.seat = null;
    return this.tag(title, 'riseLow', face);
  }
  until(what, end, pose, face) {
    return this.do(what, end - this.now, pose, face);
  }
  // Calculate a departure from an appointment. There is no jump to catch up if late.
  travel(...route) {
    const probe = new Journey(this.id, 0, this.place, point[this.place], this.journey.speed);
    for (const p of route) probe.walk(this.grid, p, point[p]);
    return probe.now;
  }
  ride(to) {
    const from = this.height;
    const caption = to ? 'Riding up to floor ' + this.unit[0] : 'Down to the street';
    this.go('lift', 'Stepping into the lift').do('Doors closing', 2, 'phone', s);
    const start = this.now;
    this.do(caption, Math.ceil(Math.abs(to - from) / 2) + 2, 'ride', s);
    this.activities.at(-1).to = to;
    this.height = to;
    this.rides.push({ id: this.id, from, to, start, end: this.now });
    return this.do('Doors opening', 2, 'stand', s);
  }
  descend(exitTime, exitPlace = 'apartments', chapter = 'Lift') {
    this.go('threshold', 'Crossing the entryway')
      .in('Nami House')
      .go('corridor', 'Out into the hall')
      .go('lock', 'Turning back to the door');
    // Reach the public court on the exact second of the source journey.
    const fromLift = new Journey(this.id, 0, 'lift', point.lift, this.journey.speed);
    fromLift.walk(this.grids.outside, exitPlace, point[exitPlace]);
    const depart = exitTime - this.travel('landing', 'lift') - Math.ceil(this.height / 2) - 6 - fromLift.now;
    this.until('Checking the door is locked', depart, 'key', s);
    this.chapter(chapter, 'Nami House')
      .go('landing', 'Along the gallery')
      .ride(0)
      .go(exitPlace, 'Stepping out into Nami Court');
    if (this.now !== exitTime) throw Error('Missed departure');
    return this;
  }
  ascend() {
    return this.in('Nami House')
      .ride(this.home)
      .go('landing', 'Out of the lift')
      .go('lock', 'Back to ' + this.unit)
      .do('Unlocking the door', 3, 'key', s)
      .go('corridor', 'Sliding the door open')
      .in('Apartment ' + this.unit)
      .go('threshold', 'Coming home');
  }
  // Follow existing service decisions, including the exact second each person is called.
  replay(start, end) {
    for (const a of this.source.filter((a) => a.start >= start && a.start < end)) {
      if (this.now !== a.start) throw Error('Out of sync ' + this.id + ' ' + this.now + ' ' + a.start);
      if (a.action === 'walk') {
        if (a.place === 'apartments' && this.outfit === 'kit')
          this.go(a.place, 'Carrying the clean wash home');
        else if (a.place === 'wait' && this.place === 'till')
          this.go('wait', 'Taking supper to the laundry', 'carryOrder');
        else if (a.place === 'wait') this.go('wait', 'Finding a quiet spot');
        else if (this.place === 'change' && ['drumA', 'drumB'].includes(a.place))
          this.go(a.place, 'Taking the bag to washer ' + (a.place === 'drumA' ? '05' : '06'));
        else this.go(a.place, walkNames[a.place] || 'Crossing Nami Court');
      } else {
        const [title, pose, face] = jobs[a.action] ?? [a.action, 'stand', n];
        if (a.action === 'empty wash') this.wear('kit');
        this.do(title, a.end - a.start, pose, face);
        if (a.action === 'load wash') this.wear('coat');
      }
      if (this.now !== a.end) throw Error('Route changed ' + a.place + ' ' + this.now + ' ' + a.end);
    }
    return this;
  }
}

const walkNames = {
  coffee: 'Stopping for coffee',
  central: 'Under the paper carp',
  change: 'Going to the change machine',
  drumA: 'Back to washer 05',
  drumB: 'Back to washer 06',
  bench: 'Finding a seat',
  first: 'Joining the supper queue',
  till: 'Stepping up to the counter',
  wait: 'Returning to the laundry',
  apartments: 'Walking to Nami House',
  bike: 'Back to the delivery bike',
  rail: 'Heading for the train',
  aisle: 'Leaving the staff entrance',
  leave: 'Stepping away from the counter',
  canal: 'Walking to the canal',
  ribbon: 'Back to the flower stand',
  back: 'Behind the flower stand',
  shuttle: 'Catching the hospital shuttle',
  depot: 'Going to the parcel depot',
  blueAisle: 'By the blue stool',
  redAisle: 'By the red stool',
  home: 'Through the passage to Nami House',
  prep: 'Behind the counter',
  grill: 'Taking over the grill',
  blue: 'To the blue stool',
  red: 'To the red stool',
  flowers: 'Picking up the bouquet',
  lockers: 'Delivering a parcel',
};
const jobs = {
  'buy coffee': ['Buying coffee', 'tap', e],
  'change coins': ['Changing coins', 'tap', w],
  'load wash': ['Loading the washer', 'load', w],
  'read novel': ['One more chapter', 'readSeat', w],
  'watch drum': ['Watching the last spin', 'stand', w],
  'empty wash': ['Gathering clean clothes', 'load', w],
  'check messages': ['Checking messages', 'phone', s],
  'wait for wash': ['Supper while the wash runs', 'eat', w],
  queue: ['Waiting for a free counter', 'phone', e],
  'collect supper': ['Collecting supper', 'pay', e],
  handover: ['Checking stock with Fumi', 'stock', w],
  'staff Kome': ['Serving the night shift', 'cook', w],
  'make stock': ['Preparing broth', 'cook', w],
  'wash pans': ['Washing the pans', 'wash', w],
  'staff Hana': ['Arranging flowers', 'flowers', n],
  'trim stems': ['Trimming stems', 'flowers', n],
  'collect bouquet': ['Paying for flowers', 'pay', s],
  'scan parcel': ['Scanning a parcel', 'tap', n],
  'drink coffee': ['A short coffee break', 'sip', e],
  'eat soup': ['Supper at Kome', 'bowl', e],
  'drink tea': ['Tea before work', 'teaSeat', e],
  'pack delivery': ['Packing the order', 'load', e],
  'meal break': ['Taking a break', 'eat', s],
  'check address': ['Checking an address', 'phone', n],
  'take Jun’s order': ['Taking a call from Jun', 'phone', n],
  'reserve stems for Jun': ['Setting flowers aside for Jun', 'flowers', n],
  'collect returns': ['Collecting returns', 'tap', n],
  'lock bike and check order': ['Checking the delivery address', 'phone', e],
  'close shop': ['Closing Hana Flowers', 'stock', n],
};

function startAtHome(p, title, until) {
  p.chapter('Home', p.zone).do(title, 47, 'stretch', s);
  if (p.id === 'Ren')
    p.go('shelf', 'Looking through the crates').do('Picking a record for the shop', 104, 'records', w);
  if (p.id === 'Nao') p.go('sink', 'At the kitchen sink').do('Rinsing vegetables for supper', 127, 'wash', n);
  p.go('kitchen', 'Crossing the flat')
    .do('Putting the kettle on', 147, 'kettle', n)
    .go('table', 'Taking tea to the table', 'carryCup')
    .sit('dining', e, 'Pulling up a stool')
    .do('Tea before work', 118, 'sipLow', e)
    .do(p.id === 'Nao' ? 'Supper before the late shift' : 'A light meal before work', 421, 'eatLow', e)
    .rise()
    .go('sink', 'Clearing the table')
    .do('Rinsing the dishes', 85, 'wash', n)
    .go('desk', 'Checking the time')
    .sit('writing', e, 'Sitting at the desk');
  const tasks = {
    Mei: ['Looking over the new titles', 'readLow'],
    Ren: ['Checking the track list', 'vinylLow'],
    Nao: ['Writing a stock list', 'write'],
  };
  const [task, pose] = tasks[p.id];
  p.until(task, until - 143, pose, e)
    .rise()
    .go('shoes', 'Getting ready to go')
    .wear(p.id === 'Nao' ? 'home' : 'satchel')
    .until('Keys, pass and a last look', until - 33, 'pack', w);
  return p.descend(until);
}

function mei(day, g) {
  const src = day.people.find((p) => p.id === 'Mei');
  const start = src.activities[0].start;
  const p = new Plan(src, g, 14.4, '503', 'Station bookseller', 'window', clock(6, 54));
  startAtHome(p, 'Looking out over Nami Court', start);
  p.chapter('Coffee', 'Nami Court')
    .replay(start, src.activities[1].end)
    .chapter('Passage', 'West Passage')
    .go('central', 'Walking to Central with coffee', 'carryCup')
    .in('Central · Gate 7')
    .go('arcade', 'To the bookshop')
    .do('Unlocking the bookshop', 4, 'key', s)
    .chapter('Bookshop', 'Tide Books')
    .go('bookDoor', 'Opening the shop')
    .go('bookAisle', 'Past the new releases')
    .go('register', 'Behind the till')
    .wear('coat')
    .do('Counting the float', 48, 'register', n)
    .go('returns', 'Sorting the return cart')
    .do('Sorting the returns', 670, 'books', s)
    .go('fiction', 'Taking books to fiction', 'carryBooks')
    .do('Shelving paperbacks', 640, 'shelf', w)
    .go('display', 'Crossing to the window')
    .do('Choosing a window display', 1260, 'books', s)
    .go('counterEnd', 'Back to the till')
    .go('register', 'Opening the till');
  const tea = src.activities.find((a) => a.action === 'lunch break');
  const ringUp = ({ at, id, item }) => {
    p.until('Checking stock and taking calls', at - 9, 'register', n)
      .until('Serving ' + id + ' at the till', at, 'greet', n)
      .until('Ringing up ' + item, at + 37, 'register', n)
      .do('Putting away the receipt', 6, 'greet', n);
  };
  sales.slice(0, 2).forEach(ringUp);
  p.until('Helping the morning customers', tea.start - 6, 'register', n)
    .until('Leaving the till with Yoshi', tea.start, 'greet', w)
    .chapter('Lunch', 'Tide Books')
    .go('staffTea', 'Taking a lunch break')
    .sit('lunch', s, 'Taking the window seat')
    .until('Lunch by the window', tea.end - 1, 'eatLow', s)
    .rise('Back to work')
    .in('Tide Books')
    .go('returns', 'Collecting the new stock')
    .do('Opening a delivery', 980, 'books', s)
    .go('fiction', 'Carrying the afternoon delivery', 'carryBooks')
    .do('Filling the fiction shelves', 1450, 'shelf', w)
    .go('display', 'Checking the window')
    .do('Setting out new releases', 2130, 'books', s)
    .go('wrap', 'Back to the counter')
    .do('Wrapping a special order', 980, 'books', n)
    .go('register', 'Taking the till');
  const leave = src.activities.find((a) => a.place === 'home').start;
  sales.slice(2).forEach(ringUp);
  p.until('Working the afternoon shift', leave - 1800, 'register', n)
    .until(
      'Balancing the till',
      leave - p.travel('bookAisle', 'bookDoor', 'arcade', 'central') - 6,
      'register',
      n,
    )
    .do('Handing over to Yoshi', 6, 'greet', w)
    .chapter('Return', 'Tide Books')
    .wear('satchel')
    .go('bookAisle', 'Leaving the counter')
    .go('bookDoor', 'Leaving Tide Books')
    .go('arcade', 'Through the sliding door')
    .in('West Passage')
    .go('central', 'On the way home')
    .go('home', 'Back through West Passage');
  const laundry = src.activities.find((a) => a.place === 'change').start;
  p.ascend()
    .chapter('Back home', p.zone)
    .go('shoes', 'Putting the day bag away')
    .wear('home')
    .do('Hanging up the coat', 53, 'pack', w)
    .go('desk', 'Opening the journal')
    .sit('writing', e)
    .do('Writing in the reading journal', 2160, 'write', e)
    .rise()
    .go('shelf', 'Choosing a novel')
    .do('Looking through the shelves', 210, 'shelf', w)
    .go('window', 'Carrying a book to the window', 'carryBooks')
    .sit('armchair', e, 'Settling into the armchair')
    .until('Starting a new novel', clock(17, 31), 'readLow', e)
    .rise('Marking the page')
    .go('sink', 'Preparing supper')
    .do('Rinsing rice', 114, 'wash', n)
    .go('kitchen', 'Going to the stove')
    .do('Starting the rice', 128, 'kettle', n)
    .go('window', 'A break while the rice cooks')
    .do('Watching the last light fade', 92, 'stretch', s)
    .sit('armchair', e)
    .do('Catching up on messages', 1060, 'phoneLow', e)
    .rise()
    .go('kitchen', 'Back to the stove')
    .do('Finishing supper', 293, 'kettle', n)
    .go('table', 'Setting the table')
    .sit('dining', e, 'Sitting down to supper')
    .do('Supper at home', 1430, 'eatLow', e)
    .rise()
    .go('sink', 'Stacking the dishes')
    .do('Washing up', 373, 'wash', n)
    .go('desk', 'Taking a seat at the desk')
    .sit('writing', e)
    .do('Drafting a review for the shop', 3250, 'write', e)
    .rise()
    .go('bedside', 'Sorting the washing')
    .do('Separating colours', 421, 'pack', w)
    .go('window', 'Turning on the reading light')
    .sit('armchair', e)
    .until('Reading by the window', clock(21, 21), 'readLow', e)
    .rise()
    .go('kitchen', 'Making a pot of tea')
    .do('Brewing tea', 206, 'kettle', n)
    .go('table', 'Bringing tea to the table', 'carryCup')
    .sit('dining', e)
    .do('Evening tea', 444, 'sipLow', e)
    .rise()
    .go('window', 'Back to the novel')
    .sit('armchair', e)
    .until('Finishing a chapter', laundry - 62, 'readLow', e)
    .rise()
    .go('shoes', 'Collecting the laundry')
    .wear('kit')
    .until('Packing the laundry bag', laundry - 34, 'pack', w);
  // Approach the bench from the aisle, leaving the sleeping cat on the near end.
  const bench = src.activities.find((a) => a.place === 'bench');
  const empty = src.activities.find((a) => a.action === 'empty wash');
  p.descend(laundry, 'home', 'Laundry')
    .in('Nami Laundry')
    .replay(laundry, bench.start)
    .go('benchFront', 'Finding a seat')
    .go('bench', 'Sitting down beside the cat', 'sit')
    .until('One more chapter', empty.start - p.travel('benchFront', 'drumA') - 1, 'readSeat', w)
    .go('benchFront', 'Closing the book', 'rise')
    .go('drumA', 'Back to washer 05')
    .until('Watching the last spin', empty.start, 'stand', w)
    .replay(empty.start, Infinity);
  p.chapter('Night', 'Nami House')
    .ascend()
    .go('bedside', 'Putting the wash away')
    .wear('home')
    .do('Folding the last shirt', 14, 'pack', w)
    .go('window', 'A last look at the street')
    .do('Home for the night', 9, 'stretch', s);
  return p;
}

function ren(day, g) {
  const src = day.people.find((p) => p.id === 'Ren');
  const p = new Plan(src, g, 18, '603', 'Record shop assistant', 'window', clock(13, 36));
  startAtHome(p, 'A slow afternoon start', clock(14));
  p.chapter('Passage', 'West Passage')
    .go('viaduct', 'West through the arcade')
    .chapter('Waterfront', 'Shio Canal')
    .go('corner', 'Turning onto the quay')
    .go('waterside', 'Along the water to Onpa')
    .go('recordsDoor', 'Entering Onpa Records')
    .chapter('Records', 'Onpa Records')
    .go('records', 'Inside the listening bar')
    .wear('coat')
    .go('crates', 'Checking the display bins')
    .do('Pricing new records', 2699, 'records', w)
    .go('rack', 'To the listening wall')
    .do('Reordering the sleeves', 3110, 'shelf', w)
    .go('serviceGap', 'Around the bar')
    .go('studio', 'Over to the turntables')
    .do('Testing the needle', 2100, 'mix', w)
    .go('mixes', 'Selecting the next record')
    .until('Cataloguing the afternoon delivery', clock(18, 40), 'records', e)
    .chapter('Break', 'Shio Canal')
    .go('serviceGap', 'Leaving the bar')
    .go('recordsDoor', 'Through the shop door')
    .go('break', 'Out to the water')
    .until('Meal break beside the canal', clock(19, 20), 'eat', w)
    .chapter('Late shift', 'Onpa Records')
    .go('recordsDoor', 'Back to the shop')
    .go('records', 'Past the entrance')
    .go('crates', 'Back to the display bins')
    .until('Picking records for the late set', clock(20, 41, 40), 'records', w)
    .until('Thanking Mako for the set', clock(20, 41, 46), 'greet', s)
    .go('serviceGap', 'Behind the counter')
    .go('deck', 'To the record deck');
  const collect = src.activities.find((a) => a.action === 'change coins').start;
  const way = ['serviceGap', 'records', 'recordsDoor', 'waterside', 'corner', 'viaduct', 'change'];
  p.until('Playing a record for Yuka', clock(21, 3, 3), 'mix', w)
    .do('Taking a request from Mari', 8, 'greet', w + 0.47)
    .go('mixes', 'Checking the sleeves')
    .do('Finding the requested track', 37, 'records', e)
    .go('studio', 'Bringing the record to the deck', 'carryBooks')
    .do('Putting on Mari’s request', 29, 'mix', w)
    .until('Playing the late set', clock(22, 53, 3), 'mix', w)
    .do('Greeting Kento', 7, 'greet', w - 0.47)
    .go('deck', 'Back to the first deck')
    .until('Playing the last records', collect - p.travel(...way) - 12, 'mix', w)
    .chapter('Return', 'Onpa Records')
    .go('serviceGap', 'Leaving the deck')
    .go('records', 'Collecting the work shirts')
    .wear('kit')
    .do('Packing the laundry bag', 12, 'pack', w)
    .go('recordsDoor', 'Closing up')
    .in('Shio Canal')
    .go('waterside', 'Back to the waterfront')
    .go('corner', 'Following the canal south')
    .in('West Passage')
    .go('viaduct', 'Under the viaduct')
    .go('change', 'Walking home via the laundry');
  const line = src.activities.find((a) => a.place === 'first').start;
  const back = src.activities.find((a) => a.place === 'wait' && a.start > line).start;
  p.chapter('Laundry', 'Nami Laundry')
    .replay(collect, line)
    .chapter('Supper', 'Kome')
    .replay(line, back)
    .in('Nami Laundry')
    .replay(back, Infinity)
    .chapter('Home again', 'Nami House')
    .ascend()
    .go('bedside', 'Putting the wash away')
    .wear('home')
    .do('Unpacking clean shirts', 16, 'pack', w)
    .go('desk', 'Picking tomorrow’s playlist')
    .do('Home for the night', 12, 'records', e);
  return p;
}

function nao(day, g) {
  const src = day.people.find((p) => p.id === 'Nao'),
    start = src.activities[0].start;
  const p = new Plan(src, g, 10.8, '403', 'Night cook', 'window', clock(21, 19));
  startAtHome(p, 'Checking the weather before work', start);
  p.chapter('Kome', 'Nami Court')
    .go('prep', 'Through the staff entrance')
    .in('Kome')
    .wear('apron')
    .until('Taking over from Fumi', clock(22), 'stock', w)
    .go('grill', 'Taking the grill');
  for (const order of day.orders.filter((o) => o.cook === p.id)) {
    if (order.called > p.now) {
      const idle = order.called - p.now;
      if (idle > 400) {
        p.go('prep', 'Going back to prep')
          .until('Refilling the stockpot', order.called - p.travel('grill') - 35, 'wash', w)
          .go('grill', 'Back to the grill');
      }
      p.until('Turning the rice balls', order.called, 'cook', w);
    }
    if (order.number === 4 || order.number === 7 || order.number === 9)
      p.chapter('Order ' + String(order.number).padStart(2, '0'), 'Kome');
    p.until(
      'Preparing order ' + order.number,
      order.start + Math.floor((order.end - order.start) * 0.55),
      'cook',
      w,
    ).until('Passing the meal to ' + order.customer, order.end, 'serve', w);
  }
  p.until('Cleaning the grill', clock(25), 'cook', w)
    .chapter('Close', 'Kome')
    .replay(clock(25), Infinity)
    .chapter('Return', 'Nami House')
    .wear('home')
    .ascend()
    .go('sink', 'Putting away the lunch box')
    .do('Washing up', 25, 'wash', n)
    .go('window', 'Crossing the flat')
    .do('Home after the late shift', 12, 'stretch', s);
  return p;
}

export function build() {
  const day = simulate(),
    g = grids();
  const leads = [mei(day, g), ren(day, g), nao(day, g)];
  const rides = leads.flatMap((p) => p.rides).sort((a, b) => a.start - b.start);
  const cab = new Facility(1);
  const outside = new Set([
    'rail',
    'bakery',
    'shuttle',
    'flat',
    'depot',
    'quays',
    'workshop',
    'central',
    'canal',
    'apartments',
    'onpa',
  ]);
  for (const [i, r] of rides.entries()) {
    const prev = rides[i - 1];
    if (prev && prev.end + Math.abs(prev.to - r.from) / 2 + 12 > r.start) throw Error('Lift already in use');
    if (cab.arrive(i) !== 0) throw Error('Cannot reserve the lift');
    cab.release(i);
  }
  const cast = day.people
    .filter((p) => !leads.some((l) => l.id === p.id))
    .map((p) => ({
      id: p.id,
      job: day.profiles[p.id],
      activities: p.activities.map((a, i) => {
        const [title, pose, face] =
          jobs[a.action] ??
          (a.action === 'walk'
            ? [walkNames[a.place] ?? 'Walking across the district', 'walk', n]
            : [a.action[0].toUpperCase() + a.action.slice(1), 'stand', n]);
        // Retain appointments but solve the local walks against the more detailed 3D floor.
        const from = i ? point[p.activities[i - 1].place] : a.path[0];
        const acquired = p.activities.slice(0, i).some((t) => t.action === 'collect supper');
        const seatedMeal = p.activities
          .slice(0, i)
          .some((t) => t.action === 'eat soup' || t.action === 'drink tea');
        const carrying = a.action === 'walk' && acquired && !seatedMeal;
        const bouquet = p.id === 'Jun' && a.place === 'apartments';
        // These short steps finish on the seat, which is excluded from the aisle grid.
        const stool = (place) => place === 'red' || place === 'blue';
        if (a.action === 'walk' && (stool(a.place) || stool(p.activities[i - 1]?.place))) {
          return { ...a, title, pose: stool(a.place) ? 'sitHigh' : 'riseHigh', face: e, z: 0 };
        }
        const waypoints =
          p.id === 'Riku' && a.place === 'coffee'
            ? [
                [-108.36, 90.46],
                [-108.18, 92.96],
              ]
            : p.id === 'Riku' && p.activities[i - 1]?.place === 'coffee'
              ? [
                  [-108.18, 92.96],
                  [-108.36, 90.46],
                ]
              : p.id === 'Fumi' && !i
                ? [[-108.43, 100.39]]
                : p.id === 'Fumi' && a.place === 'aisle'
                  ? [[-106.1, 97.99]]
                  : [];
        const path = a.action !== 'walk' ? [point[a.place]] : [from];
        if (a.action === 'walk')
          for (const target of [...waypoints, point[a.place]]) {
            path.push(...route(g.outside, path.at(-1), target).slice(1));
          }
        const offstage = (a.action !== 'walk' && outside.has(a.place)) || undefined;
        return {
          ...a,
          title: bouquet ? 'Taking the flowers home' : title,
          pose: bouquet ? 'bouquet' : carrying ? 'carryOrder' : pose,
          face,
          z: 0,
          path,
          offstage,
        };
      }),
    }));
  cast.push(...neighbours(g.outside, [...leads, ...cast]));
  return { g, day, leads, rides, cast };
}

export function payload({ leads, rides, cast, day }) {
  const number = (x) => Math.round(x * 10000) / 10000;
  const actors = [...leads, ...cast].map(
    ({ id, unit, job, home, chapters, activities, look, tint, bag }) => ({
      id,
      unit,
      job,
      home,
      chapters,
      look,
      tint,
      bag,
      log: activities.map(
        ({ action, place, start, end, path, face, z, to, title, pose, zone, offstage, outfit }) => ({
          start,
          end,
          action,
          place,
          face,
          z,
          to,
          title,
          pose,
          zone,
          offstage,
          outfit,
          path: path.map((xy) => xy.map(number)),
        }),
      ),
    }),
  );
  const opens = actors.find((a) => a.id === 'Fumi').log.find((a) => a.place === 'prep').end;
  const closes = actors.find((a) => a.id === 'Nao').log.findLast((a) => a.pose === 'wash' && a.z === 0).end;
  return {
    version: 1,
    shutter,
    rides,
    actors,
    orders: day.orders,
    cycles: day.cycles,
    kitchen: { opens, closes },
  };
}
export const encode = (model) => 'Kasumi.day = ' + JSON.stringify(payload(model)) + ';\n';

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const model = build();
  writeFileSync(new URL('../follow/day.js', import.meta.url), encode(model));
  for (const p of model.leads)
    console.log(p.id, p.activities.length, p.chapters.map((c) => c.name + ' ' + c.at).join(', '), p.now);
}
