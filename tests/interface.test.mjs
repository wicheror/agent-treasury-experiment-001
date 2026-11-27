import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import * as treasury from '../treasury.js';
const baseConfig = JSON.parse(await readFile(new URL('../experiment.json', import.meta.url), 'utf8'));
const config = { ...baseConfig, status: 'active', start_date: '2026-11-27T00:00:00.000Z', start_block: 100, opening_balance_wei: '0' };
const source = (await readFile(new URL('../app.js', import.meta.url), 'utf8')).replace(/^import .*;\n/, '');

// A small DOM substitute exercises the application flow and rendered state,
// especially late attribution loading after a failed history refresh.
class Node {
  constructor() { this.children = []; this.listeners = {}; this.dataset = {}; this.hidden = false; this._text = ''; }
  set textContent(value) { this._text = String(value); this.children = []; }
  get textContent() { return this._text + this.children.map(child => typeof child === 'string' ? child : child.textContent).join(''); }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this._text = ''; this.children = children; }
  addEventListener(event, listener) { this.listeners[event] = listener; }
}
const response = (data, status = 200) => ({ ok: status === 200, status, headers: new Headers(), text: async () => typeof data === 'string' ? data : JSON.stringify(data), json: async () => data });
async function app(historyResponse, navigator = {}) {
  const nodes = new Map();
  const element = id => { if (!nodes.has(id)) nodes.set(id, new Node()); return nodes.get(id); };
  element('receiving-address').textContent = config.treasury.address;
  const fetcher = async url => {
    if (url === './experiment.json') return response(config);
    if (url === './attributions.json') return response({ entries: [] });
    if (config.data_sources.rpc.includes(url)) return response([{ id: 1, result: '0x2105' }, { id: 2, result: '0x0' }]);
    if (url.endsWith('/finalized-head')) return response({ number: 110 });
    return historyResponse;
  };
  const document = { hidden: false, getElementById: element, addEventListener() {}, createElement: () => new Node(), createDocumentFragment: () => new Node() };
  const context = { ...treasury, createDataClient: c => treasury.createDataClient(c, fetcher), fetch: fetcher, document, navigator, console, URL, setInterval: () => 0 };
  await vm.runInNewContext(source, context);
  return { element };
}

test('history failure remains unknown after attribution labels finish loading', async () => {
  const { element } = await app(response('unavailable', 503));
  assert.equal(element('contribution-count').textContent, '—');
  assert.equal(element('counter-status').textContent, 'Contribution count unavailable');
  assert.match(element('transactions').textContent, /No zero count is assumed/);
  assert.equal(element('balance-eth').textContent, '0');
  assert.equal(element('connection-status').textContent, 'Partial data');
});
test('rendered ledger shows received, sent and failed transactions with an accurate count', async () => {
  const address = config.treasury.address.toLowerCase();
  const other = '0x1111111111111111111111111111111111111111';
  const transaction = (digit, overrides = {}) => ({ hash: `0x${digit.repeat(64)}`, from: other, to: address, value: '1', status: 1, transactionIndex: 0, ...overrides });
  const data = { header: { number: 110, timestamp: 1795737600 }, transactions: [transaction('a'), transaction('b', { from: address, to: other }), transaction('c', { status: 0 })] };
  const { element } = await app(response(JSON.stringify(data)));
  assert.equal(element('contribution-count').textContent, '1');
  assert.match(element('transactions').textContent, /Received/);
  assert.match(element('transactions').textContent, /Sent/);
  assert.match(element('transactions').textContent, /failed/);
  assert.match(element('transactions').textContent, /0\.000000000000000001/);
});
test('canceling native sharing neither posts nor silently copies a link', async () => {
  let copied = false, shared = null;
  const { element } = await app(response(JSON.stringify({ header: { number: 110, timestamp: 1795737600 } })), {
    clipboard: { writeText: async () => { copied = true; } },
    share: async value => { shared = value; const error = new Error('Canceled'); error.name = 'AbortError'; throw error; }
  });
  assert.equal(shared, null);
  await element('share-experiment').listeners.click();
  assert.equal(shared.url, config.website);
  assert.equal(copied, false);
  assert.equal(element('share-status').textContent, 'Share dialog closed.');
});
