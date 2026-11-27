export const ADDRESS_PATTERN = /^0x[0-9a-fA-F]{40}$/;
export const HASH_PATTERN = /^0x[0-9a-fA-F]{64}$/;
const WEI = 10n ** 18n;

export function asWei(value) {
  if (typeof value !== 'string' || !/^(0x[0-9a-fA-F]+|[0-9]+)$/.test(value)) throw new Error('Invalid integer amount');
  return BigInt(value);
}

export function formatEth(value) {
  const wei = asWei(String(value));
  const fraction = (wei % WEI).toString().padStart(18, '0').replace(/0+$/, '');
  return `${wei / WEI}${fraction ? `.${fraction}` : ''}`;
}

export function formatElapsed(start, now = Date.now()) {
  if (!start) return 'Awaiting launch';
  const time = Date.parse(start);
  if (!Number.isFinite(time)) throw new Error('Invalid start date');
  if (time > now) return 'Awaiting start';
  const seconds = Math.floor((now - time) / 1000);
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor(seconds % 86400 / 3600).toString().padStart(2, '0');
  const minutes = Math.floor(seconds % 3600 / 60).toString().padStart(2, '0');
  const secs = (seconds % 60).toString().padStart(2, '0');
  return `${days}d ${hours}:${minutes}:${secs}`;
}

export function validateConfig(config, production = false) {
  if (!ADDRESS_PATTERN.test(config.treasury?.address)) throw new Error('A public EVM address is required');
  if (config.treasury.chain_id !== 8453 || config.treasury.asset !== 'ETH') throw new Error('Only native ETH on Base mainnet is configured');
  if (config.start_date !== null && !Number.isFinite(Date.parse(config.start_date))) throw new Error('Invalid experiment start date');
  if (config.start_block !== null && (!Number.isSafeInteger(config.start_block) || config.start_block < 0)) throw new Error('Invalid start block');
  if (!['prepared', 'active'].includes(config.status)) throw new Error('Invalid experiment status');
  if (config.status === 'active' || production) {
    if (config.status !== 'active' || !config.start_date || config.start_block === null || config.opening_balance_wei === null) throw new Error('Publication requires an active experiment with a start date, start block and opening balance');
    asWei(config.opening_balance_wei);
  }
  const website = new URL(config.website);
  const repository = new URL(config.repository);
  if (website.protocol !== 'https:' || !website.hostname.endsWith('.github.io') || !website.pathname.endsWith('/')) throw new Error('Use a GitHub Pages HTTPS URL ending with /');
  if (repository.origin !== 'https://github.com' || repository.pathname.split('/').filter(Boolean).length !== 2 || repository.search || repository.hash) throw new Error('Use a GitHub repository URL');
  if (website.username || website.password || repository.username || repository.password) throw new Error('Credentials are not allowed in public URLs');
  return config;
}

export class DataError extends Error {
  constructor(message, retryAfter = 0) { super(message); this.name = 'DataError'; this.retryAfter = retryAfter; }
}

export function parseBlocks(text, from, to) {
  const blocks = text.split('\n').filter(line => line.trim()).map(line => JSON.parse(line));
  let previous = from - 1;
  for (const block of blocks) {
    const number = block.header?.number;
    if (!Number.isSafeInteger(number) || number < from || number > to || number <= previous || !Number.isFinite(block.header.timestamp)) throw new DataError('Invalid history block sequence');
    if (block.transactions !== undefined && !Array.isArray(block.transactions)) throw new DataError('Invalid transaction list');
    previous = number;
  }
  return blocks;
}

export function normalizeTransactions(blocks, config) {
  const address = config.treasury.address.toLowerCase();
  const startSeconds = Date.parse(config.start_date) / 1000;
  const records = [];
  for (const block of blocks) {
    if (block.header.number < config.start_block || block.header.timestamp < startSeconds) continue;
    for (const tx of block.transactions || []) {
      if (!HASH_PATTERN.test(tx.hash) || !ADDRESS_PATTERN.test(tx.from) || (tx.to !== null && !ADDRESS_PATTERN.test(tx.to)) || ![0, 1].includes(tx.status)) throw new DataError('Invalid transaction data');
      const from = tx.from.toLowerCase();
      const to = tx.to?.toLowerCase() || null;
      if (from !== address && to !== address) continue;
      const value = asWei(tx.value).toString();
      const direction = from === address && to === address ? 'self' : to === address ? 'in' : 'out';
      records.push({ hash: tx.hash.toLowerCase(), from, to, value, direction, success: tx.status === 1,
        contribution: tx.status === 1 && direction === 'in' && BigInt(value) > 0n,
        block: block.header.number, index: tx.transactionIndex ?? 0, timestamp: block.header.timestamp });
    }
  }
  return records;
}

export function historyState(config) {
  return { cursor: config.start_block, head: null, records: new Map(), complete: false, checkedAt: null };
}

export function summarizeHistory(state) {
  const records = [...state.records.values()].sort((a, b) => b.block - a.block || b.index - a.index);
  return { records, contributions: records.filter(tx => tx.contribution).length, complete: state.complete };
}

export function attributionUrl(repository, hash, name, kind, authorized) {
  if (!authorized) throw new Error('Authorization attestation is required');
  if (!HASH_PATTERN.test(hash)) throw new Error('Enter a full Base transaction hash');
  const label = name.trim();
  if (!label || label.length > 80 || /[\r\n\u0000-\u001f]/.test(label)) throw new Error('Use a public name of 1–80 characters without line breaks');
  if (!['unspecified', 'AI agent', 'human'].includes(kind)) throw new Error('Invalid participant type');
  const url = new URL(`${repository}/issues/new`);
  url.searchParams.set('template', 'attribution.yml');
  url.searchParams.set('title', `Attribution: ${hash.slice(0, 12)}`);
  url.searchParams.set('transaction', hash);
  url.searchParams.set('public_name', label);
  url.searchParams.set('participant_type', kind);
  return url.href;
}

export function validateAttributions(data) {
  if (!Array.isArray(data?.entries)) throw new Error('Invalid attribution list');
  const entries = new Map();
  for (const entry of data.entries) {
    if (!HASH_PATTERN.test(entry.transaction) || typeof entry.name !== 'string' || entry.name.length < 1 || entry.name.length > 80 || !['unspecified', 'AI agent', 'human'].includes(entry.participant_type)) throw new Error('Invalid attribution entry');
    const key = entry.transaction.toLowerCase();
    if (entries.has(key)) throw new Error('Duplicate attribution');
    entries.set(key, entry);
  }
  return entries;
}

export function createDataClient(config, fetcher = globalThis.fetch) {
  let blockedUntil = 0;
  async function request(url, options = {}) {
    if (Date.now() < blockedUntil) throw new DataError('Public API rate limit; retry later', Math.ceil((blockedUntil - Date.now()) / 1000));
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetcher(url, { ...options, signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!response.ok) {
        const header = response.headers.get('retry-after');
        const seconds = header && /^\d+$/.test(header) ? Number(header) : header ? Math.max(0, Math.ceil((Date.parse(header) - Date.now()) / 1000)) : 0;
        const retryAfter = Math.min(86400, Math.max(response.status === 429 ? 60 : 0, Number.isFinite(seconds) ? seconds : 0));
        if (retryAfter) blockedUntil = Date.now() + retryAfter * 1000;
        throw new DataError(`Public data source returned HTTP ${response.status}`, retryAfter);
      }
      // Consume the body inside the timeout so a stalled stream cannot hang refresh.
      const body = await response.text();
      if (body.length > 5000000) throw new DataError('History response exceeds browser limit');
      return { status: response.status, body };
    } catch (error) {
      if (error.name === 'AbortError') throw new DataError('Public data source timed out');
      throw error;
    } finally { clearTimeout(timeout); }
  }

  async function balance() {
    let lastError;
    for (const endpoint of config.data_sources.rpc) {
      try {
        const response = await request(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify([
          { jsonrpc: '2.0', id: 1, method: 'eth_chainId', params: [] },
          { jsonrpc: '2.0', id: 2, method: 'eth_getBalance', params: [config.treasury.address, 'latest'] }
        ]) });
        const replies = JSON.parse(response.body);
        if (!Array.isArray(replies)) throw new DataError('Invalid RPC response');
        const chain = replies.find(reply => reply.id === 1);
        const amount = replies.find(reply => reply.id === 2);
        if (chain?.error || amount?.error || asWei(chain?.result) !== 8453n) throw new DataError('RPC network mismatch or error');
        return { wei: asWei(amount?.result).toString(), endpoint, checkedAt: new Date().toISOString() };
      } catch (error) { lastError = error; if (error.retryAfter) throw error; }
    }
    throw lastError || new DataError('No public RPC is available');
  }

  async function scanHistory(state, maxBatches = 3) {
    if (!config.start_date || config.start_block === null) return state;
    const base = config.data_sources.history;
    const head = JSON.parse((await request(`${base}/finalized-head`)).body);
    if (!Number.isSafeInteger(head.number) || head.number < 0) throw new DataError('Invalid finalized head');
    if (state.head !== null && head.number < state.head) throw new DataError('History source moved behind the last finalized head');
    state.head = head.number;
    state.complete = state.cursor > head.number;
    for (let batch = 0; !state.complete && batch < maxBatches; batch++) {
      const payload = { type: 'evm', fromBlock: state.cursor, toBlock: head.number,
        fields: { block: { number: true, timestamp: true }, transaction: { hash: true, from: true, to: true, value: true, status: true, transactionIndex: true } },
        transactions: [{ to: [config.treasury.address.toLowerCase()] }, { from: [config.treasury.address.toLowerCase()] }] };
      const response = await request(`${base}${config.data_sources.history_endpoint}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (response.status === 204) break;
      const blocks = parseBlocks(response.body, state.cursor, head.number);
      if (!blocks.length) throw new DataError('History source returned no progress');
      // Validate a complete batch before committing records or the continuation cursor.
      const records = normalizeTransactions(blocks, config);
      for (const record of records) state.records.set(record.hash, record);
      state.cursor = blocks.at(-1).header.number + 1;
      state.complete = state.cursor > head.number;
    }
    state.checkedAt = new Date().toISOString();
    return state;
  }
  return { balance, scanHistory };
}
