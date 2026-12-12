import fs from "node:fs";
import path from "node:path";

export function paidApiPaused(root: string): boolean {
  return ["1", "true"].includes((process.env.FIREFLY_PAID_API_PAUSED || "").toLowerCase()) ||
    fs.existsSync(path.join(root, "outputs/paid-api-paused.flag"));
}

export const paidPauseMessage = "Paid API requests are paused locally. Existing books and cached audio remain available.";
