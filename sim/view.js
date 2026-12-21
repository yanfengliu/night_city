'use strict';
const $ = (id) => document.getElementById(id);
const shots = [
  ['Supper at Kome', 'Ren', 'The Swift rider and two diners at the rice counter beneath the blue noren.'],
  ['Order 07', 'Tao', 'Nao passes a boxed meal to Tao as the rice balls brown on the grill.'],
  ['While it spins', 'Mei', 'Mei reads a paperback beside a sleeping cat and two washer countdowns.'],
  ['For the morning', 'Jun', 'Jun taps a card at Hana while Yui ties a red bow on the bouquet.'],
  ['Nami shift', 'Riku', 'The lane between Kome and Nami, seen from the parked Swift bike.'],
];
const stories = {
  Ren: 'After closing up at Onpa Records, Ren puts a load in washer 06. There’s time for rice from Kome before the cycle ends.',
  Tao: 'Tao parks the Swift beside the drinks machines. Order 07 is ready, and the sealed box will go straight into the carrier.',
  Nao: 'Nao checks the broth with Fumi before taking the late shift. The last job after closing is washing the pans.',
  Mei: 'Mei starts the day with coffee on the way to the station bookshop. Tonight, washer 05 leaves time for a few chapters. The cat has the other end of the bench.',
  Yui: 'Yui cuts stems in the afternoon and runs Hana until the last train. The ribbon on the counter matches the bow on Jun’s order.',
  Jun: 'Jun orders flowers during a break at the hospital. Hours later, the bouquet is waiting at Hana. A tap on the reader covers the ¥900.',
  Aki: 'Aki clears returns from the lockers in the afternoon. One parcel from the evening sort brings Aki back to West Passage.',
  Riku: 'Between trips to Central, Riku walks up the service lane for a coffee. The orange glow opposite the laundry comes from Kome.',
  Sora: 'Sora finishes the late shift at the station bakery and takes the blue stool at Kome for a bowl of soup on the way home.',
  Iori: 'Iori has tea at the red stool before the overnight cleaning shift at Central.',
  Fumi: 'Fumi makes the stock before serving the evening crowd. Nao arrives early to take over the grill.',
  Haru: 'Haru reaches the cart as the cooks change shifts. The counter calls the next customer once Nao is in place.',
  Chie: 'After a day looking after the quays, Chie picks up the first box of the evening on the way to Central.',
  Jo: 'Jo walks in from the canal to repair bicycles at the apartments. Dinner goes back to the waterfront in a paper bag.',
  Kei: 'Kei checks the crew roster at Central. A rice ball from Kome will keep until the first break on the ferry.',
  Mio: 'Mio meets passengers from the late ferry. The walk back to the station takes in one last stop for a hot meal.',
};
const names = {
  central: 'Central station',
  apartments: 'Apartments',
  home: 'Home',
  onpa: 'Onpa Records',
  canal: 'Shio Canal',
  shuttle: 'Hospital shuttle route',
  rail: 'Central line',
  bakery: 'Station bakery',
  depot: 'Parcel depot',
  workshop: 'Bike workshop',
  flat: 'Home',
  quays: 'Canal landings',
  bike: 'Swift bike',
  coffee: 'Vending bay',
  bench: 'Nami bench',
  drumA: 'Washer 05',
  drumB: 'Washer 06',
  flowers: 'Hana Flowers',
  ribbon: 'Hana counter',
  lockers: 'Parcel lockers',
  change: 'Change machine',
  till: 'Kome pickup',
  first: 'Kome queue',
  blue: 'Blue stool',
  red: 'Red stool',
  grill: 'Kome grill',
  wait: 'Nami laundry',
  prep: 'Kome kitchen',
  back: 'Hana storeroom',
  leave: 'Nami Court',
  aisle: 'Staff entrance',
  blueAisle: 'Blue stool aisle',
  redAisle: 'Red stool aisle',
};
const actors = COURT.actors;
let shot = 0,
  selected,
  time = COURT.shutter,
  mapMode = false,
  active,
  playing = false,
  last,
  elapsed = 0;
const timestamp = (t) => new Date((t % 86400) * 1000).toISOString().slice(11, 19);
const activity = (person, t) => person.log.find((e) => e.start <= t && t < e.end);
const display = (s) => s[0].toUpperCase() + s.slice(1);
const describe = (e) => (e.action === 'walk' ? 'Walk to ' + names[e.place] : display(e.action));
const pressed = (el, on) => el.setAttribute('aria-pressed', String(on));
const preview = (i) => 'renders/supper/' + (29 + i) + '.webp';

function follow(id, jump = false) {
  selected = actors.find((a) => a.id === id);
  $('resident').value = id;
  $('count').textContent = String(actors.indexOf(selected) + 1).padStart(2, '0') + ' / ' + actors.length;
  $('job').textContent = selected.role;
  $('story').textContent = stories[id];
  $('list').replaceChildren();
  for (const e of selected.log) {
    const button = document.createElement('button');
    button.className = 'step';
    const line = describe(e);
    const seconds = e.end - e.start;
    const duration =
      seconds < 60
        ? seconds + ' sec'
        : seconds < 3600
          ? Math.floor(seconds / 60) + ' min' + (seconds % 60 ? ' ' + (seconds % 60) + ' sec' : '')
          : Math.floor(seconds / 3600) +
            ' hr' +
            (seconds % 3600 >= 60 ? ' ' + Math.floor((seconds % 3600) / 60) + ' min' : '');
    button.innerHTML =
      '<time>' +
      timestamp(e.start) +
      '</time><b>' +
      line +
      '</b><i>' +
      (e.action === 'walk' ? '' : names[e.place] + '　·　') +
      duration +
      '</i>';
    button.onclick = () => {
      setMap(true);
      seek(e.start);
    };
    $('list').append(button);
  }
  active = null;
  if (jump && !activity(selected, time)) {
    setMap(true);
    seek(selected.log[0].start);
  } else update();
}

function still(i) {
  shot = (i + shots.length) % shots.length;
  const [title, id, alt] = shots[shot];
  const photo = $('photo');
  photo.src = preview(shot);
  photo.alt = alt;
  $('open').href = photo.src;
  $('open').textContent = 'Open image ↗';
  if (location.protocol === 'file:') {
    // A source checkout has only the portable web previews. Local renders may have the masters.
    const png = new Image(),
      current = shot;
    png.onload = () => {
      if (shot === current) {
        $('open').href = png.src;
        $('open').textContent = 'Open 5K ↗';
      }
    };
    png.src = 'renders/' + title.replaceAll(' ', '-') + '.png';
  }
  $('title').textContent = title;
  $('index').textContent = 'Frame ' + (29 + shot);
  Array.from($('reel').children).forEach((el, k) => pressed(el, k === shot));
  follow(id);
}

function setMap(on) {
  pause();
  mapMode = on;
  pressed($('stills'), !on);
  pressed($('trips'), on);
  for (const id of ['photo', 'open', 'reel', 'arrows']) $(id).hidden = on;
  for (const id of ['map', 'scrub', 'reset', 'moments']) $(id).toggleAttribute('hidden', !on);
  if (on) {
    $('index').textContent = 'Day map';
    $('hint').textContent = 'Select a point to follow someone　 ·　 Space to play or pause';
    update();
  } else {
    $('hint').textContent = '← → Change still　 ·　 Select an itinerary stop to see it on the map';
    time = COURT.shutter;
    still(shot);
  }
}

const X = (x) => 560 + (x + 110) * 20;
const Y = (y) => 455 - (y - 84.2) * 20;
function svg(parent, tag, props, text) {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(props)) n.setAttribute(key, value);
  if (text !== undefined) n.textContent = text;
  parent.append(n);
  return n;
}
function buildings() {
  const group = $('buildings');
  for (const [name, x, y, w, h, dx, dy] of [
    ['Kome', -106.96, 99.87, 2.2, 4.03, 68, 46],
    ['Vending', -105, 95.48, 1.48, 3.08, 34, 38],
    ['Swift', -107, 92.68, 1.21, 1.84, 75, 29],
    ['Nami', -116.3, 99.4, 3.78, 11.2, -80, 118],
    ['Hana Flowers', -114.96, 82.32, 8.46, 2.97, 185, 41],
    ['Lockers', -119.5, 87.41, 4.45, 1.13, -80, 17],
  ]) {
    svg(group, 'rect', { class: 'venue', x: X(x), y: Y(y), width: w * 20, height: h * 20, rx: 4 });
    svg(group, 'text', { x: X(x) + dx, y: Y(y) + dy }, name);
  }
  for (let j = 0; j < 9; j++) {
    svg(group, 'rect', {
      x: X(-116.01),
      y: Y(98.8 - j * 0.99),
      width: 17,
      height: 16,
      fill: '#417074',
      rx: 3,
    });
  }
  svg(group, 'rect', { x: X(-107), y: Y(99.77), width: 11, height: 76, fill: '#986142', rx: 2 });
  for (const y of [99.155, 98.345]) svg(group, 'circle', { cx: X(-107.21), cy: Y(y), r: 5, fill: '#905e42' });
}
function draw() {
  $('pins').replaceChildren();
  $('routes').replaceChildren();
  const e = activity(selected, time);
  if (e) {
    const index = selected.log.indexOf(e);
    const walk = e.action === 'walk' ? e : selected.log[index - 1];
    if (walk?.action === 'walk') {
      const end = selected.log[index + 1]?.points[0];
      const pts = walk.points.concat([walk !== e ? e.points[0] : (end ?? walk.points.at(-1))]);
      svg($('routes'), 'polyline', {
        points: pts.map(([x, y]) => X(x) + ',' + Y(y)).join(' '),
        fill: 'none',
        stroke: '#ffc081',
        'stroke-opacity': 0.7,
        'stroke-width': 2,
        'stroke-dasharray': '5 4',
      });
    }
  }
  for (const a of [...actors.filter((a) => a !== selected), selected]) {
    const event = activity(a, time);
    if (!event) continue;
    const [x, y] = event.points[event.points.length === 1 ? 0 : time - event.start];
    if (a !== selected && (X(x) < 30 || X(x) > 1090)) continue;
    const cx = Math.min(1090, Math.max(30, X(x))),
      cy = Math.min(531, Math.max(29, Y(y)));
    const hot = a === selected;
    const pin = svg($('pins'), 'circle', {
      cx,
      cy,
      r: hot ? 8 : 5.3,
      class: 'pin',
      fill: hot ? '#ffc081' : '#92e5d6',
      stroke: '#0d1921',
      'stroke-width': 2,
    });
    svg(pin, 'title', {}, a.id + ' · ' + event.action);
    pin.onclick = () => follow(a.id);
    if (hot) {
      svg($('pins'), 'circle', { cx, cy, r: 13, fill: 'none', stroke: '#ffc081', 'pointer-events': 'none' });
      const west = cx > 530;
      const dx = west ? -71 : 71;
      svg($('pins'), 'line', { x1: cx, y1: cy - 11, x2: cx + dx, y2: cy - 22, stroke: '#ffc081' });
      svg($('pins'), 'rect', { x: cx + dx - 35, y: cy - 32, width: 70, height: 23, rx: 3, fill: '#ffc081' });
      svg(
        $('pins'),
        'text',
        { x: cx + dx, y: cy - 15, 'text-anchor': 'middle', fill: '#091515', 'font-weight': 700 },
        a.id,
      );
    }
  }
  const o = COURT.orders.find((o) => o.start <= time && time < o.end);
  const approaching = COURT.orders.find((o) => o.called <= time && time < o.start);
  const cook = COURT.shifts.find((s) => s.start <= time && time < s.end);
  const remaining = COURT.orders.filter((item) => item.end <= time).at(-1)?.remaining ?? COURT.portions;
  $('order').textContent = o
    ? '#' + String(o.number).padStart(2, '0') + '   ' + o.cook + ' → ' + o.customer
    : approaching
      ? 'Calling ' + approaching.customer
      : !cook
        ? 'Closed'
        : time >= cook.lastCall
          ? 'Last call over'
          : !remaining
            ? 'Sold out'
            : cook.id + ' on duty';
  const queue = actors.filter((a) => activity(a, time)?.action === 'queue').map((a) => a.id);
  $('portions').textContent =
    remaining + ' portions left' + (queue.length ? ' · Waiting: ' + queue.join(', ') : '');
  for (const [i, cycle] of COURT.cycles.entries()) {
    const running = cycle.start <= time && time < cycle.end;
    const unloading = activity(
      actors.find((p) => p.id === cycle.owner),
      time,
    );
    const busy = unloading?.place === cycle.drum;
    $(i ? 'dry' : 'wash').textContent =
      '0' +
      (i + 5) +
      '　' +
      (running
        ? cycle.owner + ' · ' + Math.ceil((cycle.end - time) / 60) + ' min'
        : busy
          ? display(unloading.action)
          : 'Available');
  }
  $('title').textContent = e
    ? selected.id + '　/　' + (e.action === 'walk' ? 'To ' + names[e.place] : display(e.action))
    : selected.id + ' is away';
  const next = selected.log[selected.log.indexOf(e) + 1];
  $('detail').textContent =
    (e
      ? 'Next　·　' +
        (next ? describe(next) + ' at ' + timestamp(e.end) : 'Leaves the scene at ' + timestamp(e.end))
      : 'Choose a stop to jump to this person’s day.') +
    '　 Followed trips beyond the court appear at the map edge.';
}
function update() {
  $('when').textContent = timestamp(time);
  const lead = ['Mei', 'Ren', 'Nao'].includes(selected.id);
  const start = lead && mapMode && activity(selected, time) ? '&at=' + time : '';
  $('follow3d').href = lead ? 'Follow.html?person=' + selected.id + start : 'Follow.html';
  $('follow3d').title = lead ? 'Follow ' + selected.id + ' in 3D' : 'Follow Mei, Ren or Nao in 3D';
  $('clock').value = time;
  const current = activity(selected, time);
  if (current !== active) {
    active = current;
    $('now').textContent = active
      ? 'Since ' + timestamp(active.start) + (active.start >= 86400 ? ' +1' : '')
      : 'Away';
    const list = $('list');
    for (const [i, el] of Array.from(list.children).entries()) {
      const on = selected.log[i] === active;
      el.setAttribute('aria-current', String(on));
      if (on) {
        const before = Math.min(2, Math.floor(list.clientHeight / (2 * el.offsetHeight)));
        list.scrollTop = list.children[Math.max(0, i - before)].offsetTop - list.firstChild.offsetTop;
      }
    }
  }
  if (mapMode) draw();
}
function pause() {
  playing = false;
  $('play').textContent = '▶ Play';
}
function seek(t) {
  pause();
  time = t;
  update();
}
function tick(now) {
  if (!playing) return;
  elapsed += ((now - last) * Number($('speed').value)) / 1000;
  last = now;
  if (elapsed >= 1) {
    time = Math.min(91200, time + Math.floor(elapsed));
    elapsed %= 1;
    update();
    if (time >= 91200) pause();
  }
  if (playing) requestAnimationFrame(tick);
}
$('play').onclick = () => {
  if (playing) return pause();
  if (time >= 91200) time = 25200;
  playing = true;
  last = performance.now();
  elapsed = 0;
  $('play').textContent = 'Ⅱ Pause';
  requestAnimationFrame(tick);
};
$('stills').onclick = () => setMap(false);
$('trips').onclick = () => setMap(true);
$('reset').onclick = () => seek(COURT.shutter);
$('clock').oninput = (e) => seek(+e.target.value);
$('prev').onclick = () => still(shot - 1);
$('next').onclick = () => still(shot + 1);
$('resident').onchange = (e) => follow(e.target.value, true);
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input,select') || e.altKey || e.ctrlKey || e.metaKey) return;
  if (!mapMode && ['ArrowLeft', 'ArrowRight'].includes(e.key)) still(shot + (e.key === 'ArrowLeft' ? -1 : 1));
  if (mapMode && e.key === ' ' && !e.target.matches('button')) {
    e.preventDefault();
    $('play').click();
  }
});
for (const a of actors) $('resident').add(new Option(a.id, a.id));
for (const [id, action, title] of [
  ['Mei', 'buy coffee', 'Morning coffee'],
  ['Jun', 'call Hana Flowers', 'A call to Hana'],
  ['Haru', 'queue', 'Shift change'],
  ['Tao', 'collect supper', 'Order 07'],
  ['Ren', 'empty wash', 'Laundry pickup'],
]) {
  const stop = actors.find((a) => a.id === id).log.find((e) => e.action === action);
  const button = document.createElement('button');
  button.innerHTML = '<time>' + timestamp(stop.start).slice(0, 5) + '</time>' + title;
  button.onclick = () => {
    seek(stop.start);
    follow(id);
  };
  $('moments').append(button);
}
shots.forEach(([title], i) => {
  const button = document.createElement('button');
  button.innerHTML = '<img src="' + preview(i) + '" alt="">' + title;
  button.onclick = () => still(i);
  $('reel').append(button);
});
buildings();
still(0);
