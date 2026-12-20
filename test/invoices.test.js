import { test } from "node:test";
import assert from "node:assert/strict";
import { InvoiceStore } from "../src/invoices.js";

const DEST = "GDESTINATIONAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
const pay = (over = {}) => ({
  type: "payment", to: DEST, from: "GPAYER", amount: "1.0000000",
  asset_type: "native", transaction_hash: "abc123", memo: null, ...over,
});

test("create assigns memo id within Stellar 28-byte limit", () => {
  const s = new InvoiceStore({ destination: DEST });
  const inv = s.create({ amount: 1 });
  assert.match(inv.id, /^os-[0-9a-f]{16}$/);
  assert.ok(Buffer.byteLength(inv.memo) <= 28);
  assert.equal(inv.status, "pending");
});

test("settle requires memo + amount + destination match", () => {
  const s = new InvoiceStore({ destination: DEST });
  const inv = s.create({ amount: 2 });
  assert.equal(s.settle(inv.id, [pay({ memo: "wrong", amount: "5" })]).status, "pending");
  assert.equal(s.settle(inv.id, [pay({ memo: inv.memo, amount: "1" })]).status, "pending");
  assert.equal(s.settle(inv.id, [pay({ memo: inv.memo, amount: "2", to: "GOTHER" })]).status, "pending");
  const done = s.settle(inv.id, [pay({ memo: inv.memo, amount: "2.5" })]);
  assert.equal(done.status, "paid");
  assert.equal(done.txHash, "abc123");
  assert.equal(done.payer, "GPAYER");
});

test("expired invoice is marked expired", () => {
  const s = new InvoiceStore({ destination: DEST, ttlMs: -1 });
  const inv = s.create({ amount: 1 });
  assert.equal(s.get(inv.id).status, "expired");
});
