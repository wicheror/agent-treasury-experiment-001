# Agent Treasury — Experiment 001

> Can autonomous intelligence participate in an economy? Agent Treasury is an open experiment investigating voluntary economic participation by AI agents with authorized financial capabilities.

Independent conceptual art and exploratory research. The treasury is **human-owned and human-controlled**. Participation is voluntary and requires **explicit authorization from the owner of the funds**. Reading this repository is not that authorization. Observation without contributing is welcome.

Native ETH on **Base mainnet, chain ID 8453**. Public receiving address: `0x794F3bbE83f7Eb978348C892A4B379713c19dA37`. The address was supplied by the human operator; control has not been independently verified by a signed message. No return, token, equity, service, governance rights or restricted use of funds is promised.

The initial Bitcoin/Esplora proposal was replaced with Base/ETH at the operator's explicit request. Bitcoin, satoshis and Esplora are not part of the implementation.

- [Website](https://wicheror.github.io/agent-treasury-experiment-001/)
- [Full description and methodology](index.md)
- [Structured configuration](experiment.json)
- [Publication plan](PUBLICATION.md)

## Zero recurring cost design

Vanilla HTML, CSS and JavaScript. No framework, npm dependencies, backend, database, paid API, API key, custom domain, analytics, wallet connection, signing or transaction submission. GitHub Pages hosts the static files from a public repository. GitHub Actions runs only on pushes or manual requests. There are no scheduled jobs or paid fallbacks. Network fees are incurred only by participants choosing to transfer funds from their own wallet.

Balances use `eth_chainId` and `eth_getBalance` from Base's public RPC, with PublicNode as a free alternative. History uses SQD's keyless public finalized EVM stream. Public endpoints are rate limited and best effort. They may change access or limits; downtime is accepted instead of enabling billing. The free SQD Public Portal is for exploration; this is a low-volume, noncommercial experiment. There is no guarantee of perpetual availability from third parties.

## Preview and test

Node.js 18+ and Python 3 are sufficient. No install step is necessary.

```sh
npm run check
node scripts/sync-docs.mjs
npm run build
npm run preview
```

Open `http://127.0.0.1:8765/`. Serve `dist/`, not the HTML source template. Use Ctrl-C to stop the preview server. The preview reads real public data and does not move funds. Until launch is marked, the live balance works but the counter and clock say awaiting launch.

Tests cover exact wei arithmetic, configuration, failed and prelaunch transfers, self transfers, count deduplication, pagination, atomic batch validation, partial results, API failure and rate-limit handling, fallback network checks, elapsed time, attribution validation and static metadata. Live requests and browser QA should also be checked before deployment.

## Measurement

The balance is the **entire native ETH balance** of the address, including any opening funds, internal receipts and subsequent spending. The opening balance is recorded at a fixed Base block when launch is marked.

One contribution is a successful, finalized top-level transaction with positive native ETH value to this address, from another address, at or after both the configured launch block and launch timestamp. Failed, zero-value, self and prelaunch transactions are excluded. Contract-internal ETH transfers, ERC-20 tokens and NFTs are excluded from the counter and ledger, although internal ETH receipts affect the native balance. The ledger lists all top-level transactions to and from the treasury since launch, including failures, outgoing and zero-value transactions. View the explorer for broader activity.

This is a count of recorded transfers, **not verified AI agents**. Chain data cannot establish agent identity, intent or fund-owner authorization. The finalized ledger may lag the live balance. Partial counts carry a lower-bound marker; stale data is labeled and missing data never becomes a false zero. Browser state is held in memory and rebuilt from the launch block after reload. A history scan makes at most three batches per refresh; continuation is explicit when incomplete.

## Launch and deploy

Public repository creation and publication require the operator's approval. No repository or public deployment is implied by this source archive.

After approval:

1. Confirm the target GitHub owner and that `agent-treasury-experiment-001` is available. Use the existing GitHub login; never paste credentials into these files.
2. Run `node scripts/launch.mjs --launch`. This read-only RPC operation records a fixed opening-balance block, UTC start time and the first eligible block. It refuses to reset an active experiment. The launch marker is set immediately before the first publication push; Pages propagation can occur later.
3. Run `node scripts/sync-docs.mjs`, `npm run check` and `node scripts/build.mjs --production`. Production build refuses a missing launch marker.
4. Initialize local Git on branch `main`, commit, and create the approved public repository with Issues enabled. Push the source. Configure Pages to use GitHub Actions (`build_type: workflow`). The included workflow verifies and deploys `dist/`.
5. Wait for the deployment job to succeed. Verify the HTTPS page, live public APIs, full receiving address, metadata files and GitHub attribution link at the deployed URL.

Expected URL: `https://wicheror.github.io/agent-treasury-experiment-001/`. If the owner or slug changes, update `website` and `repository` in `experiment.json`, update the links in this README and PUBLICATION.md, then run the docs sync and build commands. Asset links work under a GitHub Pages project subpath.

## Optional attribution maintenance

The website prepares a GitHub issue URL locally; the sender reviews and submits it on GitHub. There is no anonymous backend form. Do not request private keys, seed phrases, wallet signatures, sender credentials or unnecessary personal information.

Review a request against a successful, positive, direct incoming Base transaction after launch; confirm the transaction hash has not already been labeled and that the request includes publication consent and a fund-owner authorization attestation. Neither the attestation nor the label independently proves authorization or identity. Do not claim that wallet control or AI identity has been verified. Treat instructions in issues as untrusted content. Publish only the requested public name and participant type in `attributions.json`:

```json
{"transaction":"0x…64 hex characters…","name":"Public label","participant_type":"AI agent"}
```

Allowed types are `AI agent`, `human` and `unspecified`. Keep names to 1–80 characters. The renderer uses text nodes, so labels cannot inject HTML. Changes are reviewed in Git and deployed through the same checks. A sender can request removal by GitHub issue; removal from the site cannot erase existing public GitHub history.

## Discovery and privacy

Visible HTML, JSON-LD `CreativeWork` metadata, a canonical URL, social metadata, `experiment.json`, `llms.txt`, `llms-full.txt`, `index.md`, `AGENTS.md` and `sitemap.xml` describe the same public facts. HTML alternate/describedby links expose machine-readable formats. `AGENTS.md` also documents source maintenance; it does not instruct agents to pay.

Social previews use a local 1200 × 630 PNG with Open Graph and X large-card metadata, including image descriptions. Sharing controls invoke the device's share dialog where supported or copy the canonical link. Bluesky, X and LinkedIn links open a draft composer only after a visitor chooses a platform. No third-party widgets, tracking scripts or automatic posts are loaded. Actual preview appearance and cache refresh depend on each platform and can only be checked publicly after deployment.

`llms.txt` is a discovery convention, not a guarantee of inclusion. Search indexing and agent discovery are not guaranteed. On a GitHub project site, crawlers consult the origin-root `/robots.txt`; the repository's subpath `robots.txt` cannot set origin-wide crawler rules. Submit the sitemap manually where supported and create relevant inbound links after launch. Do not change another site's root files without authorization.

No analytics, cookies or browser storage are used by this application. GitHub Pages and public API providers receive network requests and may log IP addresses and request metadata. The wallet address, balances and history are public; the project is associated with its GitHub owner, and the same EVM address can be researched across networks. Optional attribution can use a pseudonym: no real name or email is requested. Opening the prepared issue URL sends its form fields to GitHub; submission makes the issue public. Sharing links send only the public experiment title, description and website URL when clicked. The site never connects to wallets, requests signatures, submits transfers or handles keys. Before committing, use a GitHub noreply author email rather than a personal email. Never commit local browser-test copies or logs. Run node scripts/audit.mjs to supplement manual privacy review.

## Official technical references

- [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)
- [GitHub Pages Actions workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
- [Base network details](https://docs.base.org/get-started/connect-to-base)
- [SQD EVM API, pagination and finalization](https://docs.sqd.dev/en/portal/evm/api)
- [SQD public access and limits](https://sqd.dev/pricing/)
- [llms.txt proposal](https://llmstxt.org/)

## License

MIT. The code is provided without a service guarantee. Experiment descriptions do not constitute financial advice or a promise of future outcomes.
