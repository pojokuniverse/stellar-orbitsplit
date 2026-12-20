// End-to-end demo: an "AI agent" hits a paywalled API, gets a 402 invoice,
// pays it on Stellar testnet, and unlocks the premium payload.
// Prereq: server running (npm start) with RECEIVER_PUBLIC_KEY set.
import { Keypair } from "@stellar/stellar-sdk";
import { fundWithFriendbot, payInvoice } from "../src/stellar.js";

const BASE = process.env.BASE_URL || "http://localhost:4021";
const j = async (res) => ({ status: res.status, body: await res.json() });

console.log("1) Agent requests premium resource (no payment yet)...");
const first = await j(await fetch(`${BASE}/api/premium`));
console.log("   ->", first.status, first.body.error);
const inv = first.body.invoice;
console.log(`   Invoice ${inv.id}: pay ${inv.amount} XLM to ${inv.destination} memo "${inv.memo}"`);

console.log("2) Agent creates + funds its own testnet wallet (Friendbot)...");
const agent = Keypair.random();
await fundWithFriendbot(agent.publicKey());
console.log("   Agent wallet:", agent.publicKey());

console.log("3) Agent pays the invoice on-chain...");
const tx = await payInvoice({ secret: agent.secret(), destination: inv.destination, amount: inv.amount, memo: inv.memo });
console.log("   Tx hash:", tx.hash);
console.log(`   Explorer: https://stellar.expert/explorer/testnet/tx/${tx.hash}`);

console.log("4) Agent retries with the invoice id...");
for (let i = 0; i < 10; i++) {
  const retry = await j(await fetch(`${BASE}/api/premium?invoice=${inv.id}`));
  if (retry.status === 200) {
    console.log("   -> 200 UNLOCKED:", retry.body.data);
    console.log("   Verified payer:", retry.body.payer);
    process.exit(0);
  }
  console.log(`   -> ${retry.status} not settled yet, waiting...`);
  await new Promise((r) => setTimeout(r, 3000));
}
console.error("Demo failed: invoice never settled");
process.exit(1);
