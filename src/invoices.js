import { randomBytes } from "node:crypto";

// In-memory invoice store. Each invoice gets a short memo id that the payer
// must attach to the Stellar payment; the memo is how we match an on-chain
// payment to an off-chain invoice without any custodian in the middle.
export class InvoiceStore {
  constructor({ destination, ttlMs = 15 * 60 * 1000 } = {}) {
    if (!destination) throw new Error("destination account required");
    this.destination = destination;
    this.ttlMs = ttlMs;
    this.invoices = new Map();
  }

  create({ amount, asset = "XLM", resource = "/api/premium" } = {}) {
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) throw new Error("amount must be > 0");
    // Stellar text memos are capped at 28 bytes; "os-" + 16 hex = 19 bytes.
    const id = "os-" + randomBytes(8).toString("hex");
    const invoice = {
      id,
      memo: id,
      amount: amt.toFixed(7),
      asset,
      resource,
      destination: this.destination,
      status: "pending",
      createdAt: Date.now(),
      expiresAt: Date.now() + this.ttlMs,
      txHash: null,
      payer: null,
    };
    this.invoices.set(id, invoice);
    return invoice;
  }

  get(id) {
    const inv = this.invoices.get(id);
    if (!inv) return null;
    if (inv.status === "pending" && Date.now() > inv.expiresAt) inv.status = "expired";
    return inv;
  }

  // payments: Horizon payment records for the destination account.
  // A payment settles the invoice iff memo, amount and asset all match.
  settle(id, payments) {
    const inv = this.get(id);
    if (!inv || inv.status === "paid") return inv;
    for (const p of payments) {
      if (p.type !== "payment") continue;
      if (p.to !== inv.destination) continue;
      if (p.memo !== inv.memo) continue;
      const assetOk = inv.asset === "XLM"
        ? p.asset_type === "native"
        : p.asset_code === inv.asset;
      if (!assetOk) continue;
      if (Number(p.amount) < Number(inv.amount)) continue;
      inv.status = "paid";
      inv.txHash = p.transaction_hash;
      inv.payer = p.from;
      inv.paidAt = Date.now();
      return inv;
    }
    return inv;
  }
}
