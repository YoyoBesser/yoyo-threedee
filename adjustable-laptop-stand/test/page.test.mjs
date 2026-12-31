// Preview page: loads, builds, sliders, tooltips, downloads.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { TIPS } from '../src/tips.js';

const root = fileURLToPath(new URL('..', import.meta.url));
let server, url, browser;

before(async () => {
  // STAND_ROOT: test a built site instead of this folder (docs/ci/pages.md#site-test)
  const served = process.env.STAND_ROOT ? ['--root', process.env.STAND_ROOT] : [];
  server = spawn(process.execPath, ['serve.mjs', '--port', String(5600 + Math.floor(Math.random() * 300)), '--no-open', ...served], { cwd: root });
  url = await new Promise((resolve, reject) => {
    server.stdout.on('data', (d) => { const m = String(d).match(/http:\/\/localhost:\d+\//); if (m) resolve(m[0]); });
    server.on('exit', (c) => reject(new Error(`server exited ${c}`)));
  });
  // WebGL in headless Chromium without a GPU needs the software renderer
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
});
after(async () => { await browser?.close(); server?.kill(); });

async function open(hash = '') {
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url + hash);
  await page.waitForSelector('#loading', { state: 'detached', timeout: 30000 });
  await page.waitForFunction(() => !document.getElementById('download').disabled);
  return { page, errors };
}
const size = (page) => page.locator('#stats div:first-child span:last-child').textContent();

test('page builds the default stand with no errors', async () => {
  const { page, errors } = await open();
  assert.match(await size(page), /^180 × 250 × 11 mm$/);
  assert.match(await page.locator('#stats').textContent(), /Fits the P2S bed\s*Yes/);
  assert.equal(await page.locator('#printnote').textContent(),
    'Print 1 base and 12 pegs for this configuration. Each peg needs an M5×10 screw and an M5 nut. Pegs you already printed fit.');
  assert.deepEqual(errors, []);
  await page.close();
});

test('settings in the URL are used, and the sliders rebuild the stand', async () => {
  const { page, errors } = await open('#l=mbp14,mbp14&clearance=4&gap=35&baseWidth=180');
  assert.match(await page.locator('#stats').textContent(), /19\.5 \/ 19\.5 mm/);
  const before = await size(page);
  await page.locator('#gap').fill('0');
  await page.waitForFunction((b) => document.querySelector('#stats div span:last-child').textContent !== b, before);
  assert.match(page.url(), /gap=0/);
  assert.match(await page.locator('#printnote').textContent(), /^Print 1 base and 8 pegs /);
  assert.deepEqual(errors, []);
  await page.close();
});

test('every size slider has a help button, and each shows a tooltip with a picture', async () => {
  const { page, errors } = await open();
  const sliders = await page.locator('input[type=range]').evaluateAll((els) => els.map((e) => e.id));
  assert.deepEqual(sliders.sort(), Object.keys(TIPS).sort());
  await page.locator('details summary').click(); // the "More sizes" sliders
  for (const id of sliders) {
    const btn = page.locator(`button.info[data-tip="${id}"]`);
    await btn.hover();
    const tip = page.locator('#tip');
    await tip.waitFor({ state: 'visible' });
    assert.equal(await tip.locator('strong').textContent(), TIPS[id].title);
    assert.equal(await tip.locator('svg').count(), 1);
    assert.ok((await tip.locator('p').textContent()).length > 40);
    // inside the window, and not covering the panel
    const box = await tip.boundingBox();
    assert.ok(box.x >= 320 && box.x + box.width <= 1280 && box.y >= 0 && box.y + box.height <= 860, JSON.stringify(box));
    await page.mouse.move(800, 10);
    await tip.waitFor({ state: 'hidden' });
  }
  // keyboard: focus shows it, Escape hides it
  await page.locator('button.info[data-tip="gap"]').focus();
  await page.locator('#tip').waitFor({ state: 'visible' });
  await page.keyboard.press('Escape');
  await page.locator('#tip').waitFor({ state: 'hidden' });
  // clicking the help button must not move its slider
  const gap = await page.locator('#gap').inputValue();
  await page.locator('button.info[data-tip="gap"]').click();
  assert.equal(await page.locator('#gap').inputValue(), gap);
  assert.deepEqual(errors, []);
  await page.close();
});

test('page is named Adjustable Laptop Stand Maker', async () => {
  const { page } = await open();
  assert.equal(await page.title(), 'Adjustable Laptop Stand Maker');
  assert.equal(await page.locator('h1').textContent(), 'Adjustable Laptop Stand Maker');
  assert.match(await page.locator('.origin').textContent(), /windy \(Chen Ma\)/);
  await page.close();
});

test('search box filters the laptop picker, and picking rebuilds the stand', async () => {
  const { page, errors } = await open();
  const slot = page.locator('#slots li').first();
  await slot.locator('input.search').fill('air m5');
  const options = await slot.locator('select option').allTextContents();
  assert.deepEqual(options, ['ThinkPad X1 Carbon Gen 13 (17.95 mm)', 'MacBook Air 13" (M5) (11.3 mm)', 'MacBook Air 15" (M5) (11.5 mm)', 'Custom thickness…']);
  await slot.locator('select').selectOption('mba13m5');
  await page.waitForFunction(() => location.hash.includes('mba13m5'));
  await page.waitForFunction(() => !document.getElementById('download').disabled);
  assert.match(await page.locator('#slots li select').first().inputValue(), /^mba13m5$/);
  assert.deepEqual(errors, []);
  await page.close();
});

test('faint smiley in the corner shows the printing contact on hover', async () => {
  const { page } = await open();
  const egg = page.locator('#egg');
  assert.ok(Number(await egg.locator('svg').evaluate((e) => getComputedStyle(e).opacity)) < 0.5);
  assert.equal(await page.locator('#egg .egg-tip').isVisible(), false);
  await egg.hover();
  assert.equal(await page.locator('#egg .egg-tip').isVisible(), true);
  assert.equal(await page.locator('#egg .egg-tip').textContent(), 'for printing services contact https://x.com/sbesser');
  assert.equal(await page.locator('#egg a').getAttribute('href'), 'https://x.com/sbesser');
  await page.close();
});

test('the page keeps the credit to the original model', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /windy \(Chen Ma\)/);
  assert.match(html, /CC BY-NC-SA 4\.0/);
});

test('both download buttons save their STL', async () => {
  const { page, errors } = await open('#l=mbp14&clearance=4&gap=5');
  const [base] = await Promise.all([page.waitForEvent('download'), page.locator('#download').click()]);
  assert.equal(base.suggestedFilename(), 'laptop-stand-base_mbp14_room4_gap5.stl');
  const bytes = readFileSync(await base.path());
  assert.equal(bytes.length, 84 + 50 * bytes.readUInt32LE(80));
  const [peg] = await Promise.all([page.waitForEvent('download'), page.locator('#downloadPeg').click()]);
  assert.equal(peg.suggestedFilename(), 'laptop-stand-peg.stl');
  assert.deepEqual(readFileSync(await peg.path()), readFileSync(new URL('../original/supportx4.stl', import.meta.url)));
  assert.deepEqual(errors, []);
  await page.close();
});
