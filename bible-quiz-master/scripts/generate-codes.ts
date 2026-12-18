/**
 * npm run codes -- 50
 * Creates access codes signed with ACCESS_CODE_SECRET and saves them to codes/ (git-ignored).
 * Use the same secret here as on the live site, or the codes will not work there.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createCode, verifyCode } from "../src/lib/access";

const n = Number(process.argv.find((a) => /^\d+$/.test(a)) ?? 10);
if (!process.env.ACCESS_CODE_SECRET && !process.argv.includes("--dev")) {
  console.error("Set ACCESS_CODE_SECRET (the same value as on the live site), or pass --dev for test codes.");
  process.exit(1);
}
const codes = Array.from({ length: n }, createCode);
if (!codes.every(verifyCode)) throw new Error("Self-check failed");
const dir = path.resolve(__dirname, "../codes");
mkdirSync(dir, { recursive: true });
const file = path.join(dir, `codes-${new Date().toISOString().replace(/[:.]/g, "-")}.csv`);
writeFileSync(file, "code\n" + codes.join("\n") + "\n");
console.log(codes.slice(0, 5).join("\n") + (n > 5 ? `\n… and ${n - 5} more` : ""));
console.log(`\nSaved ${n} codes to ${path.relative(process.cwd(), file)} (keep this file private).`);
