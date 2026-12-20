# 🛰️ OrbitSplit — pay-per-call API paywall for AI agents on Stellar

Built for **Stellar Hacks: Full Orbit** (open theme, deadline 29 Dec 2026 20:00 UTC).

AI agents can't hold credit cards, but they can hold a Stellar wallet.
OrbitSplit is an x402-style paywall: an agent requests a premium API resource,
the server answers **HTTP 402** with a memo-coded invoice, the agent pays in XLM
on Stellar, and the retry unlocks the payload. Settlement is verified directly
against Horizon — no custodian, no accounts, no API keys to leak.

## How it works

1. `GET /api/premium` → `402` + invoice `{ id, amount, destination, memo }`
   (memo = invoice id, e.g. `os-e84f57d6eea7ac87`, within Stellar's 28-byte limit).
2. Agent pays `amount` XLM to `destination` with that text memo.
3. `GET /api/premium?invoice=<id>` → server scans Horizon payments to the
   receiver, matches memo + amount + asset, marks the invoice paid, returns `200`
   with the payload, payer address, tx hash and explorer link.
4. Invoices expire after 15 minutes; underpayment / wrong memo / wrong
   destination never settle (unit-tested).

## Live testnet proof

- Receiver account: `GBGDTG27ITHRORBOVDMAJJFVPSEN74XIFRUY4VKTC4OONKONLYF36SPP`
  ([explorer](https://stellar.expert/explorer/testnet/account/GBGDTG27ITHRORBOVDMAJJFVPSEN74XIFRUY4VKTC4OONKONLYF36SPP))
- Demo payment tx: `1508cd6135b521ac2a14e90ab75b7826e4a7691d8375b1c60a90e1f830a7116c`
  ([explorer](https://stellar.expert/explorer/testnet/tx/1508cd6135b521ac2a14e90ab75b7826e4a7691d8375b1c60a90e1f830a7116c))
  — 1 XLM, memo `os-e84f57d6eea7ac87`, unlocked the premium payload end-to-end.

## Run it

```bash
npm install
npm run setup     # create + Friendbot-fund a testnet receiver, writes .env.local
set -a; . ./.env.local; set +a
npm start         # http://localhost:4021
npm run demo      # in a second terminal: full agent flow, pays on testnet
npm test          # invoice matching unit tests
```

## API

| Route | Description |
|---|---|
| `GET /` | Landing page / manual try-out |
| `GET /health` | Network, receiver, price |
| `GET /api/premium` | 402 + new invoice |
| `GET /api/premium?invoice=<id>` | 200 payload if paid, else 402 |
| `POST /invoice {amount}` | Create custom-amount invoice |
| `GET /invoice/<id>` | Invoice status (refreshes from Horizon) |

## Why Stellar

~5 second finality and sub-cent fees make per-call micropayments viable;
text memos give free, on-chain invoice matching; Friendbot makes agent
onboarding instant on testnet. The same flow works on mainnet by swapping
`HORIZON_URL` / network passphrase, and invoices can be denominated in USDC
via issued assets.

## Roadmap (post-hackathon)

- Soroban escrow for pay-on-delivery agent tasks
- USDC pricing + SEP-7 payment links / QR for human payers
- Split payouts: one invoice, many recipients (the "split" in OrbitSplit)
- Persistent invoice store + webhook on settlement

## License

MIT
