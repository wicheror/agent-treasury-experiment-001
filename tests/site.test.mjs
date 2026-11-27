import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
const config = JSON.parse(await read('experiment.json'));

test('published machine descriptions match the current address, network and status', async () => {
  for (const file of ['index.md', 'llms.txt', 'llms-full.txt', 'AGENTS.md', 'README.md']) {
    const text = await read(file);
    assert.ok(text.includes(config.treasury.address), `${file} address is current`);
    assert.match(text, /8453/);
    assert.match(text, /authoriz/i);
    assert.match(text, /human/i);
  }
  assert.equal(await read('llms-full.txt'), await read('index.md'));
});
test('static build resolves project-path URLs, JSON-LD and its CSP hash', async () => {
  execFileSync(process.execPath, ['scripts/build.mjs'], { cwd: root, encoding: 'utf8' });
  const html = await read('dist/index.html');
  assert.doesNotMatch(html, /\{\{/);
  assert.ok(html.includes(config.treasury.address));
  assert.ok(html.includes(`rel="canonical" href="${config.website}"`));
  assert.match(html, /rel="describedby" href="\.\/llms.txt"/);
  const raw = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1];
  const metadata = JSON.parse(raw);
  assert.equal(metadata.name, config.name);
  assert.equal(metadata.url, config.website);
  if (config.start_date) {
    assert.ok(html.includes(`datetime="${config.start_date}"`));
    assert.ok(html.includes('Reading finalized history'));
    assert.ok(!html.includes('after publication approval'));
  }
  assert.ok(html.includes(`sha256-${createHash('sha256').update(raw).digest('base64')}`));
  for (const link of html.matchAll(/(?:href|src)="\.\/([^"#]+)"/g)) await read(`dist/${link[1]}`);
});
test('all runtime scripts are local, have no wallet execution and no stored tracking', async () => {
  const html = await read('index.html');
  assert.doesNotMatch(html, /<script[^>]+src="https?:/);
  const runtime = (await read('app.js')) + (await read('treasury.js'));
  assert.doesNotMatch(runtime, /innerHTML|localStorage|sessionStorage|document\.cookie|eth_send|eth_sign|personal_sign|wallet_request|eth_requestAccounts/);
  assert.match(html, /<noscript>/);
  assert.match(await read('style.css'), /prefers-reduced-motion/);
});
test('social previews use a full-size PNG and deliberate sharing links', async () => {
  const html = await read('dist/index.html');
  assert.ok(html.includes(`<meta property="og:image" content="${config.website}social-card.png">`));
  assert.match(html, /name="twitter:card" content="summary_large_image"/);
  assert.match(html, /og:image:alt/);
  const png = await readFile(new URL('social-card.png', root));
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
  for (const domain of ['bsky.app/intent/compose', 'twitter.com/intent/tweet', 'www.linkedin.com/sharing/share-offsite/']) assert.ok(html.includes(domain));
  assert.match(await read('app.js'), /navigator\.share/);
});
