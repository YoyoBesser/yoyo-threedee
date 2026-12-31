// Docs back link (?ref=) in a real browser: docs/tools/build-docs.md#back-link
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

let browser, site;
before(async () => {
  site = process.env.DOCS_SITE;
  if (!site) {
    const tmp = mkdtempSync(join(tmpdir(), 'docs-'));
    mkdirSync(join(tmp, 'docs', 'proj'), { recursive: true });
    writeFileSync(join(tmp, 'docs', 'proj', 'a.md'), '# A\n\n[b](b.md#x) [web](https://example.com/) [top](#a)\n');
    writeFileSync(join(tmp, 'docs', 'proj', 'b.md'), '# B\n');
    site = join(tmp, 'out');
    execFileSync('uv', ['run', 'build_docs.py', join(tmp, 'docs'), site, '--repo-url', 'https://github.com/o/r'], { cwd: new URL('..', import.meta.url) });
  }
  browser = await chromium.launch();
});
after(() => browser?.close());

const firstPage = (s) => pathToFileURL(join(s, readdirSync(s).sort()[0], 'index.html')).href;

test('no ref: back link goes to the projects page', async () => {
  const page = await browser.newPage();
  await page.goto(firstPage(site));
  assert.equal(await page.locator('#back').getAttribute('href'), 'https://yonatan.besser.dev/projects/');
  assert.equal(await page.locator('#back').textContent(), '← Back to yonatan.besser.dev/projects/');
});

test('ref: back link shows it and docs links keep it', async () => {
  const page = await browser.newPage();
  const ref = 'https://example.org/somewhere/?q=1';
  await page.goto(firstPage(site) + '?ref=' + encodeURIComponent(ref));
  assert.equal(await page.locator('#back').getAttribute('href'), ref);
  assert.equal(await page.locator('#back').textContent(), '← Back to example.org/somewhere/');
  await page.locator('ul a').first().click();
  assert.equal(new URL(page.url()).searchParams.get('ref'), ref);
  assert.equal(await page.locator('#back').getAttribute('href'), ref);
  for (const href of await page.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')))) {
    if (/^https:\/\/(github\.com|example\.com)/.test(href) || href.startsWith('#')) assert.ok(!href.includes('ref='), href);
  }
});

test('bad ref is ignored', async () => {
  const page = await browser.newPage();
  for (const bad of ['javascript:alert(1)', 'not a url']) {
    await page.goto(firstPage(site) + '?ref=' + encodeURIComponent(bad));
    assert.equal(await page.locator('#back').getAttribute('href'), 'https://yonatan.besser.dev/projects/');
  }
});
