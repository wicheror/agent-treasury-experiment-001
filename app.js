import { createDataClient, validateConfig, formatEth, formatElapsed, historyState, summarizeHistory, attributionUrl, validateAttributions } from './treasury.js';

const $ = id => document.getElementById(id);
let config, client, history, labels = new Map(), busy = false, nextRefresh = 0, visibleRows = 15, lastBalance = null, historyError = false;
const time = iso => new Date(iso).toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
const shortHash = hash => `${hash.slice(0, 10)}…${hash.slice(-6)}`;

function status(text, state) { $('connection-status').textContent = text; $('connection-status').dataset.state = state; }
function emptyRow(message) {
  const row = document.createElement('tr');
  const cell = document.createElement('td');
  cell.colSpan = 4; cell.className = 'empty-state'; cell.textContent = message;
  row.append(cell); $('transactions').replaceChildren(row);
}

function renderHistory() {
  if (!config.start_date) return;
  if (historyError && history.checkedAt === null && history.records.size === 0) {
    $('contribution-count').textContent = '—';
    $('counter-status').textContent = 'Contribution count unavailable';
    $('history-status').textContent = 'History unavailable · retry later';
    emptyRow('Transaction history is unavailable. No zero count is assumed.');
    return;
  }
  const summary = summarizeHistory(history);
  $('contribution-count').textContent = `${summary.complete ? '' : '≥ '}${summary.contributions}`;
  $('counter-status').textContent = summary.complete ? 'Finalized direct ETH transfers' : 'Partial count · indexing history';
  $('history-status').textContent = summary.complete ? 'Finalized · newest first' : 'Indexing · partial record';
  $('history-range').textContent = history.head === null ? 'Finalized history via SQD Public Portal' : `Indexed through block ${Math.min(history.cursor - 1, history.head).toLocaleString('en-US')} · finalized head ${history.head.toLocaleString('en-US')}`;
  $('continue-scan').hidden = summary.complete;
  $('load-more').hidden = summary.records.length <= visibleRows;
  if (historyError) {
    $('counter-status').textContent = 'Stale / partial count · history unavailable';
    $('history-status').textContent = 'History unavailable · retry later';
  }
  if (!summary.records.length) { emptyRow(summary.complete ? 'No qualifying transaction history since launch. The question remains open.' : 'No transactions in the indexed range yet. Indexing is incomplete.'); return; }
  const fragment = document.createDocumentFragment();
  for (const tx of summary.records.slice(0, visibleRows)) {
    const row = document.createElement('tr');
    const transaction = document.createElement('td');
    const link = document.createElement('a');
    link.href = `${config.treasury.explorer}/tx/${tx.hash}`; link.textContent = shortHash(tx.hash); link.title = tx.hash; link.target = '_blank'; link.rel = 'noopener noreferrer';
    const date = document.createElement('time'); date.className = 'row-date'; date.dateTime = new Date(tx.timestamp * 1000).toISOString(); date.textContent = time(date.dateTime);
    transaction.append(link, date);
    const direction = document.createElement('td'); direction.className = `direction-${tx.direction}`;
    direction.textContent = `${tx.direction === 'in' ? 'Received' : tx.direction === 'out' ? 'Sent' : 'Self'}${tx.success ? '' : ' · failed'}`;
    const amount = document.createElement('td'); amount.textContent = formatEth(tx.value);
    const attribution = document.createElement('td');
    const label = tx.contribution ? labels.get(tx.hash) : null;
    attribution.textContent = label ? label.name : tx.contribution ? 'Unattributed' : '—';
    if (label) { const detail = document.createElement('span'); detail.className = 'row-date'; detail.textContent = `${label.participant_type} · self-reported`; attribution.append(detail); }
    row.append(transaction, direction, amount, attribution); fragment.append(row);
  }
  $('transactions').replaceChildren(fragment);
}

async function refresh() {
  if (busy || !client || Date.now() < nextRefresh || document.hidden) return;
  busy = true; $('refresh').disabled = true; $('continue-scan').disabled = true;
  nextRefresh = Date.now() + 15000;
  status('Reading chain', 'loading');
  const results = await Promise.allSettled([client.balance(), config.start_date ? client.scanHistory(history) : Promise.resolve(null)]);
  const balance = results[0];
  if (balance.status === 'fulfilled') {
    lastBalance = balance.value;
    $('balance-eth').textContent = formatEth(lastBalance.wei);
    $('balance-wei').textContent = BigInt(lastBalance.wei).toLocaleString('en-US');
    $('balance-status').textContent = `Last read ${time(lastBalance.checkedAt)} · ${new URL(lastBalance.endpoint).hostname}`;
  } else {
    $('balance-status').textContent = lastBalance ? `Stale balance · last read ${time(lastBalance.checkedAt)}` : 'Balance unavailable. Retry or verify on Basescan.';
  }
  const failed = results.filter(result => result.status === 'rejected');
  if (config.start_date) {
    historyError = results[1].status === 'rejected';
    renderHistory();
  }
  if (failed.length) {
    const retryAfter = Math.max(60, ...failed.map(result => result.reason.retryAfter || 0));
    nextRefresh = Date.now() + retryAfter * 1000;
    status(balance.status === 'fulfilled' ? 'Partial data' : 'Data unavailable', 'error');
  } else status(config.start_date ? history.complete ? 'Live balance / finalized ledger' : 'Indexing history' : 'Live balance / prelaunch', 'live');
  busy = false; $('refresh').disabled = false; $('continue-scan').disabled = false;
}

$('refresh').addEventListener('click', () => {
  if (Date.now() < nextRefresh) { status(`Retry in ${Math.ceil((nextRefresh - Date.now()) / 1000)}s`, 'loading'); return; }
  refresh();
});
$('continue-scan').addEventListener('click', () => {
  if (Date.now() < nextRefresh) { status(`Retry in ${Math.ceil((nextRefresh - Date.now()) / 1000)}s`, 'loading'); return; }
  refresh();
});
$('load-more').addEventListener('click', () => { visibleRows += 15; renderHistory(); });
$('copy-address').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('receiving-address').textContent); $('copy-status').textContent = 'Address copied. Use Base mainnet, chain 8453.'; }
  catch { const range = document.createRange(); range.selectNodeContents($('receiving-address')); const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range); $('copy-status').textContent = 'Copy is unavailable. The full address is selected for manual copying.'; }
});
async function copySiteLink() {
  const url = config?.website || document.querySelector('link[rel="canonical"]').href;
  try { await navigator.clipboard.writeText(url); $('share-status').textContent = 'Experiment link copied.'; }
  catch { $('share-status').textContent = `Copy this public link: ${url}`; }
}
$('copy-link').addEventListener('click', copySiteLink);
$('share-experiment').addEventListener('click', async () => {
  const url = config?.website || document.querySelector('link[rel="canonical"]').href;
  if (!navigator.share) { await copySiteLink(); return; }
  try {
    await navigator.share({ title: 'Agent Treasury — Experiment 001', text: 'Can autonomous intelligence participate in an economy? Human-owned; voluntary participation requires explicit fund-owner authorization.', url });
    $('share-status').textContent = 'Share dialog completed.';
  } catch (error) {
    if (error.name === 'AbortError') $('share-status').textContent = 'Share dialog closed.';
    else await copySiteLink();
  }
});
$('attribution-form').addEventListener('input', () => { $('attribution-link').hidden = true; });
$('attribution-form').addEventListener('submit', event => {
  event.preventDefault();
  try {
    if (!config) throw new Error('Experiment metadata is unavailable; try again after refresh');
    $('attribution-link').href = attributionUrl(config.repository, $('tx-hash').value.trim(), $('sender-name').value, $('sender-kind').value, $('authorization').checked);
    $('attribution-link').hidden = false; $('attribution-status').textContent = 'Request prepared locally. Review and submit it on GitHub; nothing has been sent.';
  } catch (error) { $('attribution-status').textContent = error.message; }
});

async function init() {
  try {
    const response = await fetch('./experiment.json');
    if (!response.ok) throw new Error('Metadata unavailable');
    config = validateConfig(await response.json());
    // The static address is also present in HTML for crawlers and no-JS readers.
    if ($('receiving-address').textContent !== config.treasury.address) throw new Error('Address and metadata do not match');
    history = historyState(config); client = createDataClient(config);
    if (config.start_date) {
      $('start-date').dateTime = config.start_date; $('start-date').textContent = time(config.start_date);
      $('elapsed').textContent = formatElapsed(config.start_date);
      setInterval(() => { $('elapsed').textContent = formatElapsed(config.start_date); }, 1000);
    }
    await refresh();
    try {
      const labelsResponse = await fetch('./attributions.json');
      if (!labelsResponse.ok) throw new Error('Attributions unavailable');
      labels = validateAttributions(await labelsResponse.json()); renderHistory();
    } catch { $('attribution-status').textContent = 'Published labels are unavailable. The transaction record is unaffected.'; }
    setInterval(refresh, config.data_sources.refresh_seconds * 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  } catch (error) {
    status('Configuration unavailable', 'error');
    $('balance-status').textContent = 'Live data could not start. The public address and protocol remain available.';
    $('history-status').textContent = 'Metadata unavailable';
  }
}
init();
