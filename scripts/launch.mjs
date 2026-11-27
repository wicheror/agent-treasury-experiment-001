import { readFile, writeFile } from 'node:fs/promises';
import { validateConfig } from '../treasury.js';

if (!process.argv.includes('--launch')) throw new Error('Use --launch only after the human operator approves publication.');
const configUrl = new URL('../experiment.json', import.meta.url);
const config = validateConfig(JSON.parse(await readFile(configUrl, 'utf8')));
if (config.status !== 'prepared') throw new Error('The experiment already has a start marker; it will not be reset.');
let snapshot;
for (const endpoint of config.data_sources.rpc) {
  try {
    async function rpc(method, params) {
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error(`RPC HTTP ${response.status}`);
      const json = await response.json();
      if (json.error || json.result === undefined) throw new Error('RPC error');
      return json.result;
    }
    if (BigInt(await rpc('eth_chainId', [])) !== 8453n) throw new Error('Wrong chain');
    const block = await rpc('eth_getBlockByNumber', ['latest', false]);
    const balance = await rpc('eth_getBalance', [config.treasury.address, block.number]);
    snapshot = { number: Number(BigInt(block.number)), hash: block.hash, balance: BigInt(balance).toString() };
    break;
  } catch (error) { console.error(`Public RPC unavailable: ${new URL(endpoint).hostname} (${error.message})`); }
}
if (!snapshot) throw new Error('A Base opening snapshot is required before launch. No files changed.');
config.status = 'active';
config.start_date = new Date(Math.floor(Date.now() / 1000) * 1000).toISOString();
config.start_block = snapshot.number + 1;
config.opening_balance_wei = snapshot.balance;
config.opening_balance_block = snapshot.number;
config.opening_balance_block_hash = snapshot.hash;
validateConfig(config, true);
await writeFile(configUrl, JSON.stringify(config, null, 2) + '\n');
console.log(`Launch marker: ${config.start_date}; first eligible Base block ${config.start_block}; opening balance ${snapshot.balance} wei.`);
console.log('Run node scripts/sync-docs.mjs, npm run check, and node scripts/build.mjs --production before committing and publishing.');
