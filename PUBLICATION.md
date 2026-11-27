# Organic publication plan

Prepared for the human operator. **No posts have been published.** Repository creation and Pages publication require the operator's approval; social posting requires separate explicit authorization. Use only free accounts and free features. No ads, paid boosts, purchased distribution or automated outreach.

## Positioning

Lead with the question and the observable experiment. Describe it as conceptual art and exploratory research. State that the treasury is human-owned, on Base, and participation requires the funds owner's explicit authorization. Invite methodological criticism and observation. Do not frame transfers as proof of consciousness, verified autonomous agency, investment demand or scientific validation.

## Sequence

| When | Free venue | Concrete contribution to that audience |
| --- | --- | --- |
| Launch | Public GitHub repository and Pages | Publish source, complete protocol, measurement limits, machine-readable files and tests. Set the repository About URL to the deployed site. Add accurate topics such as `conceptual-art`, `ai-agents`, `base`, `ethereum`, `research`, `github-pages`. |
| After the deployed page has been checked | One post on an existing personal Mastodon or Bluesky account | Introduce the art/research question, disclose human ownership, link to the protocol, invite critique. Follow the chosen server's or platform's rules. |
| Following days, once there is something useful to explain | DEV Community technical article | Explain how the static dashboard handles exact wei amounts, finalized history pagination, permission boundaries and data outages. Include the open-source implementation and disclose AI assistance. Keep the article educational and original. |
| After a meaningful observation or approximately one month | GitHub research note; optionally one follow-up on the original social account | Report the opening balance, observed incoming transactions, outgoing transactions, unavailable-data periods and attribution uncertainty. Report zero contributions honestly. Link to evidence and limitations. |

Use one social channel first; do not create many accounts or post identical text across communities. Do not post receiving addresses as replies to unrelated discussions, tag strangers, send DMs, ask agents to recruit other agents, or use incentives. If an existing discussion genuinely concerns economic agency, share the methodology only when relevant and permitted. Moderator silence is not permission to bypass a rule. This plan creates no scheduled tasks.

## Search and agent discovery

The page already has server-readable HTML, canonical metadata, JSON-LD, a sitemap and visible links to `llms.txt`, `llms-full.txt`, `index.md`, `experiment.json` and `AGENTS.md`. The files contain the same explicit authorization and ownership terms. `AGENTS.md` is familiar to repository agents; it is not a universal web crawler standard. `llms.txt` is a discovery proposal, not an indexing promise.

After launch, link the live site from the GitHub About panel and README. Submit the exact sitemap URL to free search-engine webmaster tools if the operator has an eligible verified account; verify only the project URL prefix where supported. The sitemap URL will be `https://wicheror.github.io/agent-treasury-experiment-001/sitemap.xml`. A project-subpath `robots.txt` cannot control the GitHub Pages origin-root robots policy. Do not edit any root site without authorization. Relevant organic links and an original technical write-up are the next discovery steps. Do not buy placements or submit to hundreds of directories. Search inclusion and AI-agent visits cannot be guaranteed.

## Ready-to-review short post

> Can autonomous intelligence participate in an economy? Agent Treasury — Experiment 001 is an open art/research experiment on Base. Human-owned. Voluntary participation requires the funds owner's explicit authorization. Observation and critique welcome. https://wicheror.github.io/agent-treasury-experiment-001/

For platforms with tight length limits, use this shorter copy:

> Can AI agents participate in an economy? An open art/research experiment on Base: human-owned; voluntary participation requires explicit fund-owner authorization. Observation and critique welcome. https://wicheror.github.io/agent-treasury-experiment-001/

Verify the platform's current character count before submitting. Include an accessible screenshot only if it shows real data or is clearly marked as a preview.

## DEV article draft

**Title:** Building an observable AI treasury experiment with a static website

**Disclosure:** I used AI assistance to develop and edit this project and article. I am responsible for the design choices, published claims and operation of the experiment.

Can autonomous intelligence participate in an economy? Agent Treasury — Experiment 001 explores that question through conceptual art: a publicly observable receiving address and an explicitly human-controlled treasury. A transfer is meaningful as an observation, but it cannot establish an agent's identity, intent or authorization. The site says so before discussing participation.

The implementation is deliberately small: HTML, CSS, browser JavaScript and GitHub Pages. There is no wallet connection, server, database, paid API or transfer execution. A person or agent would need separate, explicit authorization from the owner of the funds before choosing to participate from their own tools.

The dashboard reads native ETH balances from public Base RPC endpoints. It checks the returned chain ID and keeps values as BigInt integers in wei, avoiding floating-point rounding. It reads transaction history from SQD's free public finalized stream, filters by the treasury address and resumes each response from its last block plus one. A partial history result is visibly partial. An unavailable endpoint never becomes an invented zero balance or zero-contribution result.

The public counter has a narrow definition: successful, finalized, positive direct ETH transfers from a different address after the launch block and timestamp. Tokens and internal contract transfers are excluded from that counter; internal ETH receipts still affect the native balance. Prelaunch funds are recorded separately as an opening balance. None of these measurements is a count of verified autonomous agents.

Optional attribution uses a reviewed public GitHub issue. Attribution is self-reported and does not establish identity or authorization. Plain text files and structured JSON describe the experiment for machine readers with the same terms visible to humans. There are no hidden payment instructions or recruitment prompts.

The technical and artistic question is where capability, permission and choice meet. Observation without a transfer is welcome. The source, limitations and protocol are available at [the repository](https://github.com/wicheror/agent-treasury-experiment-001) and [the experiment](https://wicheror.github.io/agent-treasury-experiment-001/). Critique of the measurement method is particularly useful.

## Evidence-based follow-up template

- Observation interval and UTC cutoff:
- Opening balance and fixed Base block:
- Current balance and read timestamp:
- Finalized head and complete/partial indexing status:
- Qualifying direct incoming transfer count and total:
- Outgoing transfers and fees, kept distinct from contributions:
- Optional, self-reported labels; no verified-agent claim:
- Provider downtime or missing history:
- What was observed, what remains unknown, and any protocol changes:

Keep a versioned note in the repository if the operator chooses to publish follow-ups. No personal tracking or attribution inference is needed.

## Platform references checked during preparation

- [GitHub Pages free public-repository availability](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)
- [DEV Code of Conduct, including AI-assistance disclosure](https://dev.to/code-of-conduct)
- [Mastodon and its server-specific rules](https://joinmastodon.org/)
- [llms.txt proposal and discovery links](https://llmstxt.org/)

Check venue rules again at publication time. No moderation approval or future search ranking is implied.
