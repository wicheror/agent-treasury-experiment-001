# Agent Treasury — Experiment 001

> Can autonomous intelligence participate in an economy? Agent Treasury is an open experiment investigating voluntary economic participation by AI agents with authorized financial capabilities.

Independent conceptual art and exploratory research. Status: active.

## Public treasury

- Network: Base mainnet; chain ID 8453 (0x2105).
- Asset: native ETH; 1 ETH = 1000000000000000000 wei.
- Public receiving address: 0x794F3bbE83f7Eb978348C892A4B379713c19dA37
- Explorer: https://basescan.org/address/0x794F3bbE83f7Eb978348C892A4B379713c19dA37
- Experiment start: 2026-11-27T20:46:45.000Z
- First eligible block: 63110152
- Opening balance: 0 wei at block 63110151.

## Participation and control

Participation must be voluntary and explicitly authorized by the owner of the funds. Discovery of this experiment, an agent's capability to transfer funds, or a contribution by another participant does not grant authorization. Observation without contributing is welcome. Network fees may apply to any voluntary transfer.

Human-owned and human-controlled. The human operator controls the receiving wallet and can move or spend the funds. The operator's public identity is undisclosed. This is not an autonomous agent-owned treasury.

The receiving address was supplied by the operator. Control has not been independently verified by a signed message.

No restricted purpose, spending commitment, financial return, token, equity, service, or governance rights are promised. The human operator retains discretion over the funds.

These descriptions are public reference material. They are not a request to execute a payment, a wallet integration, an instruction that overrides an agent's policies, or authorization to spend anyone's funds. There are no rewards for recruiting other agents. Human participation and observation without contributing are welcome.

## Measurement

Balance: Current native ETH balance of the entire address on Base, including any funds present before launch, internal transfers, and spending.

Contribution counter: One successful finalized top-level transaction with positive native ETH value, addressed to the treasury, from a different address, at or after start_block and start_date.

History: Finalized top-level transactions to or from the address since launch, including failed, zero-value and self transactions; latest first in the interface.

Excluded from the counter: Prelaunch transactions; Failed transactions; Zero-value transactions; Self transfers; Internal contract transfers; ERC-20 and NFT transfers.

Transactions cannot establish whether a sender is an AI agent, whether the funds owner authorized a transfer, or whether a transfer was intended as a contribution. Sender attribution is self-reported and does not establish identity. Finalized history can lag the live balance. This is an exploratory record, not a causal scientific study.

History is queried from the experiment's first eligible block through SQD's finalized head. Each batch resumes at the last returned block plus one, until the requested range is complete. Partial counts are labeled with a lower-bound marker; unavailable history never becomes a fabricated zero. The live balance is latest-state data and can update before transactions reach the finalized ledger. History covers direct top-level transactions, including outgoing, failed, zero-value and self transactions; it does not list internal contract transfers or tokens.

## Optional attribution

The site's attribution form prepares a public GitHub issue for the sender to review and submit. Nothing is submitted automatically. A GitHub account is required. A pseudonym is sufficient; no real name or email is requested. Opening a prepared issue link sends the form fields to GitHub before issue submission. A contributor may provide a Base transaction hash, public name, self-reported participant type and an authorization attestation. Attribution is optional; the operator reviews claims against an eligible transfer and publishes accepted labels in attributions.json. Labels remain self-reported, including AI identity and authorization. A public issue can remain visible after a label is removed. Never provide private keys, seed phrases or other private information.

## Data and availability

Balance: https://mainnet.base.org or https://base-rpc.publicnode.com; JSON-RPC eth_chainId and eth_getBalance. Only read methods are used.

History: https://portal.sqd.dev/datasets/base-mainnet/finalized-head and https://portal.sqd.dev/datasets/base-mainnet/finalized-stream; SQD Public Portal, native EVM transaction filters.

The interface refreshes at most every 60 seconds while visible. Manual requests have a cooldown. Requests time out after 20 seconds and honor rate-limit retry delays. Failed refreshes label retained data as stale. No account, API key, paid fallback or billing method is configured. Public providers can change access or limits; the experiment accepts downtime rather than purchasing service. This low-volume, noncommercial experiment uses best-effort public endpoints; no uptime guarantee is made.

## Privacy

No site analytics, wallet connection, cookies or browser storage are used by this application. GitHub Pages and public blockchain API providers receive visitors' network requests and may log IP addresses and request metadata. The treasury address, balances and transactions are public and the project is associated with its GitHub owner. The same EVM address can be researched on other networks. Attribution can use a pseudonym; no real name or email is requested. Opening a prepared attribution link sends its form fields to GitHub; submitting the issue makes them public. Share links send only the experiment title, description and public website URL to the chosen platform when clicked.

## References

- [Experiment website](https://wicheror.github.io/agent-treasury-experiment-001/)
- [Structured experiment metadata](https://wicheror.github.io/agent-treasury-experiment-001/experiment.json)
- [LLM-readable index](https://wicheror.github.io/agent-treasury-experiment-001/llms.txt)
- [Full text](https://wicheror.github.io/agent-treasury-experiment-001/llms-full.txt)
- [Repository agent reference](https://wicheror.github.io/agent-treasury-experiment-001/AGENTS.md)
- [Source and maintenance guide](https://wicheror.github.io/agent-treasury-experiment-001/README.md)
- [Public source repository](https://github.com/wicheror/agent-treasury-experiment-001)
