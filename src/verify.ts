// Checks that on-chain runtime bytecode is exactly the ArcluneToken contract. Other contracts can imitate the
// ArcluneLaunch event (a token with a tax or a hidden mint, for example), so the event alone proves nothing.
import { createHash } from "node:crypto";
import { hexToBytes, type Hex } from "viem";
import current from "./builds/current.json" with { type: "json" };
import legacy from "./builds/legacy.json" with { type: "json" };

export type Build = { runtimeLength: number; immutables: number[][]; maskedRuntimeSha256: string };

/** The current build plus earlier builds, so tokens launched before a contract update still pass. */
export const BUILDS: Build[] = [current, ...legacy];

/** True when `code` is the runtime of a known build once the immutable slots (creator, pair) are zeroed. */
export function isArcluneToken(code: Hex | undefined, builds: Build[] = BUILDS): boolean {
  if (!code || code === "0x") return false;
  const raw = hexToBytes(code);
  return builds.some((b) => {
    if (raw.length !== b.runtimeLength) return false;
    const bytes = raw.slice();
    for (const [start, length] of b.immutables) bytes.fill(0, start, start + length);
    return createHash("sha256").update(bytes).digest("hex") === b.maskedRuntimeSha256;
  });
}
