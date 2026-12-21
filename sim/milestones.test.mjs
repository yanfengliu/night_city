// The progress cards and the offline 3D player must agree without a Simu checkout.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import '../follow/places.js';
import '../follow/day.js';
import '../follow/motion.js';
import '../follow/playback.js';

const K = globalThis.Kasumi;
const file = (name) => new URL('../' + name, import.meta.url);
const read = (name) => readFileSync(file(name), 'utf8');
const feeds = [];
runInNewContext(read('milestones.js'), { window: { kasumiMilestones: (data) => feeds.push(data) } });

test('the walking viewer and old milestone link lead to one gallery', () => {
  const link = /\bhref\s*=\s*["'](?:\.\/)?Gallery\.html#milestones["']/i;
  assert.match(read('Follow.html'), link);
  const gallery = read('Gallery.html');
  assert.match(gallery, /\bmilestones\.js\b/);
  assert.match(gallery, /\bFollow\.html\b/);
  if (existsSync(file('Milestones.html'))) {
    const alias = read('Milestones.html');
    assert.match(alias, link);
    assert.doesNotMatch(alias, /\bmilestones\.js\b/);
  }
});

test('each milestone has a stable bookmark and a compact local JPEG', () => {
  assert.equal(feeds.length, 1);
  const ids = new Set();
  for (const { id, image, title, alt } of feeds[0]) {
    assert.match(id, /^[a-z0-9][a-z0-9_-]*$/i);
    assert.ok(!ids.has(id), 'Duplicate milestone ' + id);
    ids.add(id);
    assert.ok(title.trim() && alt.trim(), id);
    assert.match(image, /^(?:[\w-]+\/)*[\w.-]+\.jpe?g$/i);
    const jpeg = readFileSync(file('renders/follow/' + image));
    assert.ok(jpeg.length > 4 && jpeg.length <= 512 * 1024, image);
    assert.equal(jpeg.readUInt16BE(0), 0xffd8, image);
    assert.equal(jpeg.readUInt16BE(jpeg.length - 2), 0xffd9, image);
  }
});

test('all leads have exact, playable clock links including a completed day', () => {
  const seen = new Set();
  let ended = false;
  for (const { id, person, at } of feeds[0]) {
    const lead = K.leads.find((p) => p.id === person);
    assert.ok(lead, id + ' must follow a resident with a complete day');
    assert.match(at, /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/, id);
    const [h, m, s] = at.split(':').map(Number);
    const seconds = h * 3600 + m * 60 + s;
    const intended = seconds < lead.start ? seconds + 86400 : seconds;
    const clock = new K.Playback(lead, at);
    assert.equal(clock.time, intended, id + ' was clamped outside the resident’s day');
    assert.equal(K.stamp(clock.time), at, id);
    assert.ok(K.sample(lead, clock.time, true), id);
    seen.add(person);
    ended ||= clock.ended;
  }
  assert.deepEqual(seen, new Set(K.leads.map((p) => p.id)));
  assert.ok(ended, 'Show at least one resident reaching the end of their day');
});
