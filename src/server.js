import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { InvoiceStore } from "./invoices.js";
import { paymentsTo, HORIZON_URL } from "./stellar.js";

const PORT = process.env.PORT || 4021;
const DESTINATION = process.env.RECEIVER_PUBLIC_KEY;
if (!DESTINATION) {
  console.error("Set RECEIVER_PUBLIC_KEY (see .env.example / scripts/setup.mjs)");
  process.exit(1);
}
const store = new InvoiceStore({ destination: DESTINATION });
const PRICE_XLM = process.env.PRICE_XLM || "1";

const json = (res, code, body) => {
  res.writeHead(code, { "content-type": "application/json" });
  res.end(JSON.stringify(body, null, 2));
};
const readBody = (req) => new Promise((resolve) => {
  let data = "";
  req.on("data", (c) => (data += c));
  req.on("end", () => { try { resolve(JSON.parse(data || "{}")); } catch { resolve({}); } });
});

async function refresh(inv) {
  if (inv && inv.status === "pending") {
    store.settle(inv.id, await paymentsTo(DESTINATION));
  }
  return store.get(inv?.id);
}

const app = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  try {
    if (url.pathname === "/" && req.method === "GET") {
      const html = await readFile(new URL("../public/index.html", import.meta.url), "utf8");
      res.writeHead(200, { "content-type": "text/html" });
      return res.end(html);
    }
    if (url.pathname === "/health") {
      return json(res, 200, { ok: true, network: "testnet", horizon: HORIZON_URL, receiver: DESTINATION, priceXlm: PRICE_XLM });
    }
    // 1) Agent asks for a premium resource -> 402 + invoice (x402-style flow).
    if (url.pathname === "/api/premium" && req.method === "GET") {
      const invoiceId = url.searchParams.get("invoice");
      if (invoiceId) {
        const inv = await refresh(store.get(invoiceId));
        if (inv?.status === "paid") {
          return json(res, 200, {
            data: "Premium payload unlocked: Stellar settles in ~5s for a fraction of a cent.",
            invoice: inv.id, txHash: inv.txHash, payer: inv.payer,
            explorer: `https://stellar.expert/explorer/testnet/tx/${inv.txHash}`,
          });
        }
        return json(res, 402, { error: "invoice not paid yet", invoice: inv });
      }
      const inv = store.create({ amount: PRICE_XLM, resource: "/api/premium" });
      return json(res, 402, {
        error: "payment required",
        invoice: inv,
        howToPay: `Send ${inv.amount} XLM to ${inv.destination} with text memo "${inv.memo}" on Stellar testnet, then retry /api/premium?invoice=${inv.id}`,
      });
    }
    // 2) Explicit invoice creation (custom amount) + status polling.
    if (url.pathname === "/invoice" && req.method === "POST") {
      const body = await readBody(req);
      return json(res, 201, store.create({ amount: body.amount ?? PRICE_XLM, resource: body.resource }));
    }
    const m = url.pathname.match(/^\/invoice\/(os-[0-9a-f]+)$/);
    if (m && req.method === "GET") {
      const inv = store.get(m[1]);
      if (!inv) return json(res, 404, { error: "unknown invoice" });
      return json(res, 200, await refresh(inv));
    }
    return json(res, 404, { error: "not found" });
  } catch (err) {
    return json(res, 500, { error: String(err.message || err) });
  }
});

app.listen(PORT, () => console.log(`OrbitSplit listening on http://localhost:${PORT} receiver=${DESTINATION}`));
