// Create + fund a testnet receiver account, write .env.local (gitignored).
import { Keypair } from "@stellar/stellar-sdk";
import { writeFile } from "node:fs/promises";
import { fundWithFriendbot } from "../src/stellar.js";

const kp = Keypair.random();
console.log("Receiver public key:", kp.publicKey());
await fundWithFriendbot(kp.publicKey());
await writeFile(new URL("../.env.local", import.meta.url),
  `RECEIVER_PUBLIC_KEY=${kp.publicKey()}\nRECEIVER_SECRET=${kp.secret()}\nPRICE_XLM=1\nPORT=4021\n`);
console.log("Funded via Friendbot. Wrote .env.local (never commit it).");
console.log(`Explorer: https://stellar.expert/explorer/testnet/account/${kp.publicKey()}`);
