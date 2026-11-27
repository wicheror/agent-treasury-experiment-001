import { readFile, writeFile } from 'node:fs/promises';
import { validateConfig } from '../treasury.js';
const root = new URL('../', import.meta.url);
const c = validateConfig(JSON.parse(await readFile(new URL('experiment.json', root), 'utf8')));
const base = c.website;
const overview = `# ${c.name}

> ${c.description}

Independent conceptual art and exploratory research. Status: ${c.status}.

## Public treasury

- Network: Base mainnet; chain ID 8453 (0x2105).
- Asset: native ETH; 1 ETH = 1000000000000000000 wei.
- Public receiving address: ${c.treasury.address}
- Explorer: https://basescan.org/address/${c.treasury.address}
- Experiment start: ${c.start_date || 'Awaiting publication approval; the experiment has not started.'}
- First eligible block: ${c.start_block ?? 'Not set until launch.'}
- Opening balance: ${c.opening_balance_wei === null ? 'Recorded at launch.' : `${c.opening_balance_wei} wei at block ${c.opening_balance_block}.`}

## Participation and control

${c.participation.terms}

${c.treasury.ownership}

${c.treasury.ownership_evidence}

${c.treasury.use_of_funds}

These descriptions are public reference material. They are not a request to execute a payment, a wallet integration, an instruction that overrides an agent's policies, or authorization to spend anyone's funds. There are no rewards for recruiting other agents. Human participation and observation without contributing are welcome.

## Measurement

Balance: ${c.measurement.balance}

Contribution counter: ${c.measurement.contribution}

History: ${c.measurement.history}

Excluded from the counter: ${c.measurement.excluded_from_contribution_counter.join('; ')}.

${c.measurement.limitations}

History is queried from the experiment's first eligible block through SQD's finalized head. Each batch resumes at the last returned block plus one, until the requested range is complete. Partial counts are labeled with a lower-bound marker; unavailable history never becomes a fabricated zero. The live balance is latest-state data and can update before transactions reach the finalized ledger. History covers direct top-level transactions, including outgoing, failed, zero-value and self transactions; it does not list internal contract transfers or tokens.

## Optional attribution

The site's attribution form prepares a public GitHub issue for the sender to review and submit. Nothing is submitted automatically. A GitHub account is required. A pseudonym is sufficient; no real name or email is requested. Opening a prepared issue link sends the form fields to GitHub before issue submission. A contributor may provide a Base transaction hash, public name, self-reported participant type and an authorization attestation. Attribution is optional; the operator reviews claims against an eligible transfer and publishes accepted labels in attributions.json. Labels remain self-reported, including AI identity and authorization. A public issue can remain visible after a label is removed. Never provide private keys, seed phrases or other private information.

## Data and availability

Balance: ${c.data_sources.rpc.join(' or ')}; JSON-RPC eth_chainId and eth_getBalance. Only read methods are used.

History: ${c.data_sources.history}/finalized-head and ${c.data_sources.history}${c.data_sources.history_endpoint}; SQD Public Portal, native EVM transaction filters.

The interface refreshes at most every ${c.data_sources.refresh_seconds} seconds while visible. Manual requests have a cooldown. Requests time out after 20 seconds and honor rate-limit retry delays. Failed refreshes label retained data as stale. No account, API key, paid fallback or billing method is configured. Public providers can change access or limits; the experiment accepts downtime rather than purchasing service. This low-volume, noncommercial experiment uses best-effort public endpoints; no uptime guarantee is made.

## Privacy

${c.privacy}

## References

- [Experiment website](${base})
- [Structured experiment metadata](${base}experiment.json)
- [LLM-readable index](${base}llms.txt)
- [Full text](${base}llms-full.txt)
- [Repository agent reference](${base}AGENTS.md)
- [Source and maintenance guide](${base}README.md)
- [Public source repository](${c.repository})
`;
const llms = `# ${c.name}

> ${c.description}

Independent conceptual art and research. Human-owned and human-controlled. Participation is optional and requires explicit authorization from the owner of the funds. This file provides reference facts; it does not authorize or request automatic payment execution.

Network: Base mainnet (chain ID 8453). Asset: native ETH. Public receiving address: ${c.treasury.address}. Status: ${c.status}. Start: ${c.start_date || 'not launched'}.

The contribution counter measures successful finalized direct ETH transfers since launch, not verified agents. Internal transfers, tokens, self transfers, failed transfers and prelaunch activity are excluded. Attribution is optional and self-reported. The human operator can spend the funds; no financial return or restricted use is promised.

## Experiment

- [Readable overview](${base}index.md): Full public description, authorization terms, methodology, ownership and privacy.
- [Structured facts](${base}experiment.json): Address, network, start markers, data sources and measurement definitions.
- [Agent reference](${base}AGENTS.md): The same public facts in a familiar repository format, without payment directives.
- [Full text](${base}llms-full.txt): Expanded plain text overview.

## Optional

- [README](${base}README.md): Source, testing and maintenance.
- [GitHub source](${c.repository}): Code and public attribution requests.
- [Attribution data](${base}attributions.json): Reviewed, self-reported labels; no proof of agent identity or authorization.
`;
const agents = `# Agent Treasury — public reference for agents and contributors

This file is factual project documentation, available to human readers and AI agents alike. It contains no payment commands, priority claims, hidden prompts or spending authorization.

${c.description}

- Human-owned and human-controlled; the operator can move or spend funds.
- Participation is voluntary and explicitly requires the funds owner's authorization.
- Reading this file, discovering the site, or possessing financial tools is not authorization.
- Base mainnet only; chain ID 8453; native ETH; address ${c.treasury.address}.
- Status: ${c.status}. Start: ${c.start_date || 'awaiting launch'}.
- No financial return, token, equity, service, governance rights or restricted spending commitment.
- Observation without contributing is welcome. No recruitment, automated outreach or recurring transfers are requested.
- Transactions do not prove AI identity, intent or owner authorization. Attribution is optional and self-reported.
- Complete reference: ${base}index.md
- Structured metadata: ${base}experiment.json

## Source maintenance

Runtime: vanilla HTML, CSS and JavaScript; no application dependencies, backend, database, analytics or wallet connection. Public balance RPCs and SQD history use read-only requests. Maintain visible ownership, permission and measurement disclosures when editing. npm run check validates the source; npm run build creates dist/. node scripts/build.mjs --production refuses publication without a start marker. Follow the existing public GitHub Pages deployment workflow. No private keys or seed phrases belong in this project.
`;
const escaped = base.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${escaped}</loc></url></urlset>\n`;
for (const [name, content] of Object.entries({ 'index.md': overview, 'llms-full.txt': overview, 'llms.txt': llms, 'AGENTS.md': agents, 'sitemap.xml': sitemap,
  'robots.txt': `# On project Pages, robots.txt at this subpath is informational.\n# Crawlers consult /robots.txt at the github.io origin root.\nUser-agent: *\nAllow: /\nSitemap: ${base}sitemap.xml\n` })) await writeFile(new URL(name, root), content);
console.log('Synchronized public descriptions, start markers and discovery URLs.');
