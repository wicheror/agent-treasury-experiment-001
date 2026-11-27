import { readFile, writeFile, mkdir, copyFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';
import { validateConfig, validateAttributions } from '../treasury.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const production = process.argv.includes('--production');
const config = validateConfig(JSON.parse(await readFile(join(root, 'experiment.json'), 'utf8')), production);
validateAttributions(JSON.parse(await readFile(join(root, 'attributions.json'), 'utf8')));
const dist = resolve(root, 'dist');
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
const xml = value => String(value).replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
const jsonLd = JSON.stringify({ '@context': 'https://schema.org', '@type': 'CreativeWork', name: config.name,
  description: config.description, url: config.website, inLanguage: 'en', genre: 'Conceptual art and exploratory research',
  ...(config.start_date ? { dateCreated: config.start_date } : {}),
  isAccessibleForFree: true, license: 'https://opensource.org/license/mit',
  about: [{ '@type': 'Thing', name: 'Voluntary economic participation by AI agents' }, { '@type': 'Thing', name: 'Owner-authorized financial capabilities' }],
  hasPart: { '@type': 'DigitalDocument', name: 'Machine-readable experiment description', url: `${config.website}experiment.json`, encodingFormat: 'application/json' },
  sameAs: config.repository }).replace(/</g, '\\u003c');
const variables = { DESCRIPTION: xml(config.description), SITE_URL: xml(config.website), ADDRESS: config.treasury.address,
  START_DATE_ATTRIBUTE: config.start_date ? `datetime="${xml(config.start_date)}"` : '',
  START_DATE_TEXT: config.start_date ? xml(new Date(config.start_date).toISOString().replace('T', ' ').slice(0, 19) + ' UTC') : 'after publication approval',
  ELAPSED_PLACEHOLDER: config.start_date ? 'Calculating…' : 'Awaiting launch',
  HISTORY_PLACEHOLDER: config.start_date ? 'Reading finalized history' : 'Awaiting launch',
  HISTORY_EMPTY_PLACEHOLDER: config.start_date ? 'Reading the finalized public record. No activity is assumed.' : 'The record begins at launch. No activity is assumed.',
  REPOSITORY: xml(config.repository), JSON_LD: jsonLd, LD_HASH: createHash('sha256').update(jsonLd).digest('base64'),
  BLUESKY_SHARE: xml(`https://bsky.app/intent/compose?${new URLSearchParams({ text: `Can autonomous intelligence participate in an economy? An open art/research experiment on Base. Human-owned; participation requires explicit fund-owner authorization. ${config.website}` })}`),
  X_SHARE: xml(`https://twitter.com/intent/tweet?${new URLSearchParams({ text: 'Can autonomous intelligence participate in an economy? An open art/research experiment on Base. Human-owned; participation requires explicit fund-owner authorization.', url: config.website })}`),
  LINKEDIN_SHARE: xml(`https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url: config.website })}`) };
let html = await readFile(join(root, 'index.html'), 'utf8');
html = html.replace(/\{\{([A-Z_]+)\}\}/g, (_, key) => { if (!(key in variables)) throw new Error(`Unknown template field ${key}`); return variables[key]; });
if (/\{\{/.test(html)) throw new Error('Unresolved template field');
await writeFile(join(dist, 'index.html'), html);
for (const file of ['style.css', 'app.js', 'treasury.js', 'favicon.svg', 'social-card.png', 'experiment.json', 'attributions.json', 'README.md', 'PUBLICATION.md', 'LICENSE', 'AGENTS.md', 'llms.txt', 'llms-full.txt', 'index.md', 'sitemap.xml', 'robots.txt']) {
  await copyFile(join(root, file), join(dist, file));
}
await writeFile(join(dist, '.nojekyll'), '');
console.log(`Built ${production ? 'publication' : 'preview'} site in ${dist}`);
if (config.status === 'prepared') console.log('Prelaunch: contribution measurement and start clock remain inactive.');
