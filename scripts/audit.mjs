import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const checks = [
  ['private key block', /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ['GitHub credential', /\b(?:gh[pousr]_[A-Za-z0-9]{25,}|github_pat_[A-Za-z0-9_]{30,})\b/],
  ['API credential', /\b(?:sk-(?:proj-)?[A-Za-z0-9_-]{24,}|AKIA[A-Z0-9]{16})\b/],
  ['local personal directory', /\/(?:Users|home)\/[A-Za-z0-9._-]+\//],
  ['email address', /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i]
];
let files = 0, issues = [];
async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (['.git', 'node_modules'].includes(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) { await walk(path); continue; }
    if (!entry.isFile()) throw new Error('Publication tree must not contain symlinks');
    files++;
    if (/^\.env|\.(?:pem|key|p12|pfx)$/i.test(entry.name)) issues.push([relative(root, path), 'credential-like filename']);
    if (/\.(?:png|jpg|jpeg)$/i.test(entry.name)) continue;
    const content = await readFile(path, 'utf8');
    for (const [name, pattern] of checks) if (pattern.test(content)) issues.push([relative(root, path), name]);
  }
}
await walk(root);
if (issues.length) { for (const [file, type] of issues) console.error(`${file}: ${type}`); process.exitCode = 1; }
else console.log(`Checked ${files} source and generated files: no credential patterns, personal directories, email addresses or credential files found.`);
console.log('This pattern scan is supplementary; public wallet data, account association and external request handling require human review.');
