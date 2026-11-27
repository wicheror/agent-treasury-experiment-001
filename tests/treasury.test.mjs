import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { formatEth, formatElapsed, asWei, validateConfig, parseBlocks, normalizeTransactions, historyState, summarizeHistory, createDataClient, attributionUrl, validateAttributions } from '../treasury.js';

const draft = JSON.parse(await readFile(new URL('../experiment.json', import.meta.url), 'utf8'));
const config = { ...draft, status: 'active', start_date: '2026-11-27T00:00:00.000Z', start_block: 100, opening_balance_wei: '0' };
const address = config.treasury.address.toLowerCase();
const other = '0x1111111111111111111111111111111111111111';
const hash = digit => `0x${String(digit).repeat(64)}`;
const tx = (digit, overrides = {}) => ({ hash: hash(digit), from: other, to: address, value: '1000000000000000000', status: 1, transactionIndex: 0, ...overrides });
const block = (number, transactions = [], timestamp = 1795737600) => ({ header: { number, timestamp }, transactions });
const response = (body, status = 200, headers = {}) => ({ ok: status >= 200 && status < 300, status, headers: new Headers(headers), text: async () => typeof body === 'string' ? body : JSON.stringify(body) });
const rpcBalance = wei => [{ id: 2, result: `0x${BigInt(wei).toString(16)}` }, { id: 1, result: '0x2105' }];

test('ETH formatting is exact at one wei and above Number precision', () => {
  assert.equal(formatEth('0'), '0');
  assert.equal(formatEth('1'), '0.000000000000000001');
  assert.equal(formatEth('1000000000000000001'), '1.000000000000000001');
  assert.equal(formatEth('999999999999999999999999999'), '999999999.999999999999999999');
  assert.equal(formatEth('0xde0b6b3a7640000'), '1');
});
test('integer parser rejects missing, floating and negative amounts', () => {
  for (const invalid of [null, 1, '', '-1', '1.1', 'NaN']) assert.throws(() => asWei(invalid));
});
test('clock handles launch, days and future start without negative elapsed time', () => {
  assert.equal(formatElapsed(null), 'Awaiting launch');
  assert.equal(formatElapsed(config.start_date, Date.parse(config.start_date) + 90061000), '1d 01:01:01');
  assert.equal(formatElapsed(config.start_date, Date.parse(config.start_date) - 1), 'Awaiting start');
});
test('production refuses an unlaunched treasury and a wrong network', () => {
  const prepared = { ...draft, status: 'prepared', start_date: null, start_block: null, opening_balance_wei: null };
  assert.doesNotThrow(() => validateConfig(prepared));
  assert.throws(() => validateConfig(prepared, true), /Publication requires/);
  assert.doesNotThrow(() => validateConfig(config, true));
  assert.throws(() => validateConfig({ ...config, treasury: { ...config.treasury, chain_id: 1 } }), /Base/);
  assert.throws(() => validateConfig({ ...config, treasury: { ...config.treasury, address: 'bc1invalid' } }));
});
test('counter excludes failed, zero-value, self and prelaunch transfers', () => {
  const records = normalizeTransactions([
    block(99, [tx('a')]), block(100, [tx('b')], 1795737599),
    block(101, [tx('1'), tx('2', { value: '0' }), tx('3', { status: 0 }), tx('4', { from: address }), tx('5', { from: address, to: other })])
  ], config);
  assert.equal(records.length, 5);
  assert.equal(records.filter(row => row.contribution).length, 1);
  assert.equal(records.find(row => row.hash === hash('4')).direction, 'self');
  assert.equal(records.find(row => row.hash === hash('5')).direction, 'out');
});
test('address matching is case insensitive and unrelated transactions are ignored', () => {
  const records = normalizeTransactions([block(100, [tx('1', { to: config.treasury.address }), tx('2', { to: other })])], config);
  assert.equal(records.length, 1);
  assert.equal(records[0].contribution, true);
});
test('malformed transaction data cannot create a contribution', () => {
  for (const bad of [{ status: '1' }, { value: '-1' }, { hash: 'bad' }, { from: 'bad' }]) assert.throws(() => normalizeTransactions([block(100, [tx('a', bad)])], config));
});
test('NDJSON parses boundaries and rejects out-of-range or reversed blocks', () => {
  assert.equal(parseBlocks(JSON.stringify(block(100)) + '\n' + JSON.stringify(block(110)) + '\n', 100, 110).length, 2);
  assert.throws(() => parseBlocks(JSON.stringify(block(99)), 100, 110));
  assert.throws(() => parseBlocks(JSON.stringify(block(110)) + '\n' + JSON.stringify(block(100)), 100, 110));
  assert.throws(() => parseBlocks('{broken', 100, 110));
});
test('RPC batch replies can arrive out of order without losing wei precision', async () => {
  const client = createDataClient(config, async () => response(rpcBalance('1000000000000000001')));
  assert.equal((await client.balance()).wei, '1000000000000000001');
});
test('RPC failure falls back to another free endpoint and checks its chain ID', async () => {
  const calls = [];
  const client = createDataClient(config, async url => { calls.push(url); return calls.length === 1 ? response('unavailable', 503) : response(rpcBalance('1')); });
  assert.equal((await client.balance()).wei, '1');
  assert.equal(calls[1], config.data_sources.rpc[1]);
  const wrong = createDataClient(config, async () => response([{ id: 1, result: '0x1' }, { id: 2, result: '0x0' }]));
  await assert.rejects(wrong.balance(), /mismatch/);
});
test('RPC errors and malformed responses are not displayed as zero', async () => {
  for (const data of [{}, [{ id: 1, result: '0x2105' }, { id: 2, error: { code: -1 } }]]) {
    await assert.rejects(createDataClient(config, async () => response(data)).balance());
  }
});
test('429 Retry-After is honored without retrying or a paid fallback', async () => {
  let calls = 0;
  const client = createDataClient(config, async () => { calls++; return response('rate limit', 429, { 'retry-after': '120' }); });
  await assert.rejects(client.balance(), error => error.retryAfter === 120);
  await assert.rejects(client.balance(), error => error.retryAfter > 0);
  assert.equal(calls, 1);
});
test('finalized history resumes partial responses and counts each hash once', async () => {
  const ranges = [];
  let query = 0;
  const client = createDataClient(config, async (url, options) => {
    if (url.endsWith('/finalized-head')) return response({ number: 110 });
    assert.ok(url.endsWith('/finalized-stream'));
    const body = JSON.parse(options.body); ranges.push([body.fromBlock, body.toBlock]); query++;
    return response(query === 1 ? [block(100, [tx('1')]), block(105)].map(JSON.stringify).join('\n') : [block(106, [tx('1')]), block(110, [tx('2')])].map(JSON.stringify).join('\n'));
  });
  const state = historyState(config);
  await client.scanHistory(state);
  assert.deepEqual(ranges, [[100, 110], [106, 110]]);
  assert.equal(state.complete, true);
  assert.equal(summarizeHistory(state).contributions, 2);
  assert.equal(summarizeHistory(state).records[0].hash, hash('2'));
});
test('a scan batch limit leaves the counter visibly partial and resumable', async () => {
  const state = historyState(config);
  const client = createDataClient(config, async url => url.endsWith('/finalized-head') ? response({ number: 110 }) : response(JSON.stringify(block(100, [tx('1')]))));
  await client.scanHistory(state, 1);
  assert.equal(state.complete, false);
  assert.equal(state.cursor, 101);
  assert.equal(summarizeHistory(state).contributions, 1);
});
test('invalid batch is atomic: no record or cursor is committed', async () => {
  const state = historyState(config);
  const client = createDataClient(config, async url => url.endsWith('/finalized-head') ? response({ number: 110 }) : response([block(100, [tx('1')]), block(110, [tx('2', { value: 'bad' })])].map(JSON.stringify).join('\n')));
  await assert.rejects(client.scanHistory(state));
  assert.equal(state.cursor, 100);
  assert.equal(state.records.size, 0);
});
test('history with no matches can still complete using boundary blocks', async () => {
  const state = historyState(config);
  const client = createDataClient(config, async url => url.endsWith('/finalized-head') ? response({ number: 110 }) : response(JSON.stringify(block(110))));
  await client.scanHistory(state);
  assert.equal(state.complete, true);
  assert.equal(summarizeHistory(state).contributions, 0);
});
test('204 and no-progress responses never imply completion below the head', async () => {
  for (const body of [response('', 204), response('')]) {
    const state = historyState(config);
    const client = createDataClient(config, async url => url.endsWith('/finalized-head') ? response({ number: 110 }) : body);
    try { await client.scanHistory(state); } catch {}
    assert.equal(state.complete, false); assert.equal(state.cursor, 100);
  }
});
test('prelaunch history never calls an API or invents a counter', async () => {
  const prepared = { ...config, start_date: null, start_block: null };
  let calls = 0;
  await createDataClient(prepared, async () => { calls++; }).scanHistory(historyState(prepared));
  assert.equal(calls, 0);
});
test('later refresh catches new finalized transactions without reloading prior ranges', async () => {
  let head = 100;
  const state = historyState(config);
  const starts = [];
  const client = createDataClient(config, async (url, options) => {
    if (url.endsWith('/finalized-head')) return response({ number: head });
    const start = JSON.parse(options.body).fromBlock; starts.push(start);
    return response(JSON.stringify(block(head, [tx(head === 100 ? '1' : '2')])));
  });
  await client.scanHistory(state); head = 105; await client.scanHistory(state);
  assert.deepEqual(starts, [100, 101]); assert.equal(summarizeHistory(state).contributions, 2);
});
test('attribution requests are encoded URLs and require authorization attestation', () => {
  const name = '<script>alert(1)</script> & #';
  const url = new URL(attributionUrl(config.repository, hash('a'), name, 'AI agent', true));
  assert.equal(url.origin, 'https://github.com');
  assert.equal(url.searchParams.get('public_name'), name);
  assert.equal(url.searchParams.get('template'), 'attribution.yml');
  assert.throws(() => attributionUrl(config.repository, hash('a'), 'name', 'human', false));
  assert.throws(() => attributionUrl(config.repository, 'bad', 'name', 'human', true));
  assert.throws(() => attributionUrl(config.repository, hash('a'), 'new\nline', 'human', true));
});
test('attribution data rejects duplicate hashes and invalid labels', () => {
  const entry = { transaction: hash('a'), name: 'Agent label', participant_type: 'AI agent' };
  assert.equal(validateAttributions({ entries: [entry] }).size, 1);
  assert.throws(() => validateAttributions({ entries: [entry, entry] }));
  assert.throws(() => validateAttributions({ entries: [{ ...entry, name: 'x'.repeat(81) }] }));
});
