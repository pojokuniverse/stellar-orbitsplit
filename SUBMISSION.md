# OrbitSplit — DoraHacks submission draft (Stellar Hacks: Full Orbit)

Deadline: 29 Dec 2026 20:00 UTC / 30 Dec 2026 03:00 WIB. Pool $10,000, top 10: $400–3,000 in XLM.

## Project name
OrbitSplit

## One-liner
Pay-per-call API paywall for AI agents on Stellar: HTTP 402 + memo-coded XLM invoice, verified on Horizon, no custodian, no API keys.

## Description (paste-ready)
AI agents can't hold credit cards, but they can hold a Stellar wallet. OrbitSplit is an x402-style paywall for agent-to-API payments. An agent requests a premium resource and the server answers HTTP 402 with a memo-coded invoice (id, amount, destination, memo). The agent pays XLM on Stellar with that text memo, retries, and the server verifies settlement directly against Horizon — matching memo, amount, asset and destination — then unlocks the payload with the payer address, tx hash and explorer link. Invoices expire after 15 minutes; underpayment, wrong memo or wrong destination never settle (unit-tested, 3/3). Stellar's ~5 second finality and sub-cent fees make per-call micropayments viable, text memos give free on-chain invoice matching, and Friendbot makes agent onboarding instant on testnet. The same flow runs on mainnet by swapping the Horizon URL and network passphrase, and invoices can be denominated in USDC via issued assets.

## Live testnet proof
- Receiver: GBGDTG27ITHRORBOVDMAJJFVPSEN74XIFRUY4VKTC4OONKONLYF36SPP
- Demo payment: 1 XLM, memo os-e84f57d6eea7ac87, tx 1508cd6135b521ac2a14e90ab75b7826e4a7691d8375b1c60a90e1f830a7116c — payload unlocked end-to-end.
- Explorer: https://stellar.expert/explorer/testnet/tx/1508cd6135b521ac2a14e90ab75b7826e4a7691d8375b1c60a90e1f830a7116c

## Tech stack
Node.js (ES modules), @stellar/stellar-sdk, Horizon API, plain HTTP server, node:test.

## How to run
npm install && npm run setup && npm start, then npm run demo in a second terminal. npm test runs the invoice-matching unit tests.

## Roadmap
Soroban escrow for pay-on-delivery agent tasks; USDC pricing + SEP-7 payment links; split payouts (one invoice, many recipients — the "split" in OrbitSplit); persistent invoice store + settlement webhooks.

## Demo video script (2–3 min, screen recording)
- 0:00–0:20 — Problem: agents can't use cards/API keys leak. Show landing page (localhost:4021).
- 0:20–0:50 — Terminal: `npm start`, then `curl localhost:4021/api/premium` → HTTP 402 + invoice JSON. Point at memo = invoice id.
- 0:50–1:40 — Second terminal: `npm run demo` — agent pays 1 XLM on testnet, retry returns 200 + payload + tx hash.
- 1:40–2:10 — Open the tx on stellar.expert testnet explorer: amount, memo, receiver match the invoice.
- 2:10–2:40 — `npm test` 3/3, wrong-memo/underpayment never settle. Close: mainnet = swap Horizon URL; roadmap split payouts + Soroban escrow.

## Remaining before submit
1. Push repo public on GitHub (secret scan clean 20 Dec: only .env.example placeholder tracked, .env.local gitignored, tests 3/3).
2. Record the 2–3 min demo video from the script above, upload, paste link.
3. Paste this draft into the DoraHacks form, add repo + video links, submit before 30 Dec 03:00 WIB.

## Update 20 Dec 2026
- Fresh live demo run: invoice os-8d53c7010b99c75b, 1 XLM, tx 09e112f12ebae89c798c898bc6e103d2886d22573f82fe6a00f90873ec09c2b5, payload unlocked 200, tests 3/3. Log: demo-log-2026-12-20.txt
- Demo video recorded: orbitsplit-demo.mp4 (3:00, 1280x720) from script above with live run output.
