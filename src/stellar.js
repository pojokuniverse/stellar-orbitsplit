import { Horizon, Keypair, TransactionBuilder, Networks, Operation, Asset, Memo, BASE_FEE } from "@stellar/stellar-sdk";

export const HORIZON_URL = process.env.HORIZON_URL || "https://horizon-testnet.stellar.org";
export const NETWORK_PASSPHRASE = process.env.NETWORK_PASSPHRASE || Networks.TESTNET;
export const server = new Horizon.Server(HORIZON_URL);

export async function fundWithFriendbot(publicKey) {
  const res = await fetch(`https://friendbot.stellar.org?addr=${encodeURIComponent(publicKey)}`);
  if (!res.ok) throw new Error(`friendbot failed: ${res.status}`);
  return res.json();
}

// Fetch recent payments to an account, enriched with each transaction memo.
export async function paymentsTo(accountId, limit = 50) {
  const page = await server.payments().forAccount(accountId).order("desc").limit(limit).call();
  const out = [];
  for (const p of page.records) {
    let memo = null;
    try {
      const tx = await p.transaction();
      memo = tx.memo_type === "text" ? tx.memo : null;
    } catch { /* memo stays null */ }
    out.push({ ...p, memo });
  }
  return out;
}

export async function payInvoice({ secret, destination, amount, memo }) {
  const kp = Keypair.fromSecret(secret);
  const account = await server.loadAccount(kp.publicKey());
  const tx = new TransactionBuilder(account, { fee: BASE_FEE, networkPassphrase: NETWORK_PASSPHRASE })
    .addOperation(Operation.payment({ destination, asset: Asset.native(), amount: String(amount) }))
    .addMemo(Memo.text(memo))
    .setTimeout(120)
    .build();
  tx.sign(kp);
  // Direct fetch submit: SDK default 60s timeout is too tight on slow links.
  const res = await fetch(`${HORIZON_URL}/transactions`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ tx: tx.toXDR() }),
    signal: AbortSignal.timeout(180000),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`submit failed ${res.status}: ${JSON.stringify(body.extras?.result_codes || body)}`);
  return body;
}
