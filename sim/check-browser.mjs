// Optional input regression. A local installation of Playwright with Chromium
// is only needed to run this check. No server or network access is required.
import { strict as assert } from 'node:assert';
import { createRequire } from 'node:module';
import { standalone } from './pack.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = (file) => new URL('../' + file, import.meta.url).href;
const width = 1920;
const height = 1080;
const mark = '--kasumi-task=follow-' + process.pid;

async function check(page) {
  const el = (id) => page.locator('#' + id);
  const read = (id) => el(id).textContent();
  const click = (id) => el(id).click();
  const key = (key) => page.keyboard.press(key);
  const updated = () =>
    page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
    );
  async function ready() {
    await page.waitForFunction(
      () => document.querySelector('#loading').hidden || document.querySelector('#progress').hidden,
    );
    assert.ok(await el('ui').isVisible(), await read('status'));
    await updated();
  }
  async function chapter(text) {
    await page
      .locator('#chapters button')
      .filter({ hasText: new RegExp('^' + text + '$') })
      .click();
    await updated();
  }
  async function choose(name) {
    await click('choose');
    await page.locator('[data-person=' + name + ']').click();
    await updated();
    assert.equal(await read('name'), name);
  }
  async function seek(time) {
    await click('schedule');
    await el('target').fill(time);
    await page.locator('#jump button').click();
    await updated();
    assert.equal(await read('clock'), time);
  }

  await page.goto(url('Follow.html'));
  await ready();
  assert.equal(await read('clock'), '06:54:00');
  assert.equal(await read('name'), 'Mei');
  await chapter('Passage');
  const at = await read('clock');
  await key('Space');
  await page.waitForFunction((t) => document.getElementById('clock').textContent !== t, at);
  await key('Space');
  await updated();
  assert.equal(await el('play').getAttribute('aria-label'), 'Play');
  await click('next');
  await updated();
  const next = await read('clock');
  assert.notEqual(next, at);
  await key('Tab');
  await key('Shift+Tab');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'next');
  await key('Space');
  await updated();
  assert.notEqual(await read('clock'), next);
  assert.equal(await el('play').getAttribute('aria-label'), 'Play');
  await key('Shift+ArrowRight');
  await updated();
  assert.equal(await read('location'), 'Tide Books');
  await click('schedule');
  await page.locator('#itinerary button').filter({ hasText: 'Shelving paperbacks' }).click();
  await updated();
  assert.equal(await read('task'), 'Shelving paperbacks');
  await chapter('Return');
  assert.equal(await read('clock'), '15:17:11');
  await click('rate');
  await page.locator('[data-rate="real"]').click();
  await click('play');
  await page.waitForFunction(() => document.querySelector('#clock').textContent !== '15:17:11');
  await click('play');

  await choose('Ren');
  await chapter('Waterfront');
  await page.locator('[data-lens=above]').click();
  await updated();
  await key('2');
  assert.equal(await page.locator('[data-lens=trail]').getAttribute('aria-pressed'), 'true');
  await page.mouse.move(width * 0.46, height * 0.4);
  await page.mouse.down();
  await page.mouse.move(width * 0.61, height * 0.455, { steps: 7 });
  await page.mouse.up();
  await page.mouse.wheel(0, 113);
  await updated();
  assert(await el('reset').isVisible());
  await key('r');
  assert(await el('reset').isHidden());
  await key('h');
  assert(await el('ui').isHidden());
  await page.mouse.move(115, 208);
  await key('h');
  assert(await el('ui').isVisible());
  await click('settings');
  await page.locator('[data-quality=light]').click();
  await updated();
  await page.locator('[data-quality=high]').click();
  await key('Escape');
  await choose('Nao');
  await chapter('Order 07');
  await seek('01:15:12');
  assert(await el('nextDay').isVisible());
  await key('End');
  await updated();
  assert.equal(await el('play').getAttribute('aria-label'), 'Replay');
  await click('play');
  await updated();
  await click('play');
  assert.equal((await read('clock')).slice(0, 5), '21:19');
  await seek('23:41:00');
  assert.equal(await read('task'), 'Passing the meal to Tao');

  // Use the visible torsos for real mouse input. The picker still has to
  // distinguish people, foreground objects and the current protagonist.
  const locate = async (name, guest, at = 85260) => {
    const pt = await page.evaluate(
      ({ name, guest, at }) => {
        const K = Kasumi,
          frame = K.frameAt(K.byName.get(name), at);
        const s = frame.people.find((a) => a.person.id === guest);
        const m = K.mul(
          K.project(frame.fov, innerWidth / innerHeight, 0.06, 445),
          K.view(frame.eye, frame.at),
        );
        const { root, spine } = K.poseAt(s, frame.stage);
        const [x, y, z] = K.transform(K.mul(root, spine), [0, 0, 1.268]),
          w = x * m[3] + y * m[7] + z * m[11] + m[15];
        const [a, b] = K.transform(m, [x, y, z]);
        return [((a / w + 1) * innerWidth) / 2, ((1 - b / w) * innerHeight) / 2];
      },
      { name, guest, at },
    );
    await page.mouse.click(...pt);
    await updated();

    assert.equal(await page.locator('#theirName').textContent(), guest);
  };
  await locate('Nao', 'Tao');
  assert(!(await page.locator('#join').isVisible()));
  await page.keyboard.press('Escape');
  await locate('Nao', 'Ren');
  await page.locator('#join').click();
  await updated();
  assert.equal(await page.locator('#name').textContent(), 'Ren');
  assert.equal(await page.locator('#clock').textContent(), '23:41:00');
  await locate('Ren', 'Ren');
  await page.locator('#join').click();
  assert(await page.locator('#plan').isVisible());

  await page.goto(url('Supper.html'));
  await click('trips');
  await el('resident').selectOption('Mei');
  await click('follow3d');
  await ready();
  assert.equal(await read('name'), 'Mei');
  assert.equal(await read('clock'), '23:41:00');
  assert.equal(await read('task'), 'One more chapter');
  const rect = await el('day').boundingBox();
  await page.mouse.click(rect.x + rect.width / 3, rect.y + rect.height / 2);
  await updated();
  const f = Number(await el('day').inputValue());
  assert.ok(f > 0.325 && f < 0.34);
  await key('Home');
  await updated();
  assert.equal(await read('clock'), '06:54:00');
  // No project directory or base URI is available to the single-file copy.
  await page.goto('about:blank');
  await page.setContent(standalone());
  await ready();
  await choose('Ren');
  await chapter('Return');
  assert.equal(await read('clock'), '23:34:44');
}
const browser = await chromium.launch({ headless: true, args: [mark, '--enable-gpu'] });
try {
  const context = await browser.newContext({
    offline: true,
    viewport: { width, height },
    reducedMotion: 'reduce',
  });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text().slice(0, 200));
    });
    page.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url().slice(0, 200));
    });
    await check(page);
    assert.deepEqual(errors, []);
    console.log(
      'Verified offline controls, midnight, picking, handoff, Supper and the portable viewer at ' +
        width +
        ' × ' +
        height,
    );
  } finally {
    await context.close();
  }
} finally {
  await browser.close();
}
