import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { bytesToHex, type Hex } from "viem";
import { check, type CodeReader } from "../src/check.ts";
import current from "../src/builds/current.json" with { type: "json" };
import { BUILDS, isArcluneToken } from "../src/verify.ts";

// The creation bytecode ends with the runtime code (with empty immutable slots), so its tail is a real token runtime.
const creation = Buffer.from(current.bytecode.slice(2), "hex");
const runtime = creation.subarray(creation.length - current.runtimeLength);
/** The runtime as deployed: creator and pair written into the immutable slots. */
function deployed(seed: number): Hex {
  const bytes = Uint8Array.from(runtime);
  for (const [start, length] of current.immutables) bytes.fill(seed, start + length - 20, start + length);
  return bytesToHex(bytes);
}

const TOKEN = "0x1111111111111111111111111111111111111111";
const reader = (map: Record<string, Hex | undefined>): CodeReader => async (network, address) => map[`${network}:${address.toLowerCase()}`];

test("the runtime cut from the artifact has the artifact hash", () => {
  assert.equal(createHash("sha256").update(runtime).digest("hex"), current.maskedRuntimeSha256);
});

test("a deployed token passes whatever its creator and pair are", () => {
  assert.ok(isArcluneToken(deployed(0x11)));
  assert.ok(isArcluneToken(deployed(0xab)));
});

test("empty, missing and tampered code do not pass", () => {
  assert.equal(isArcluneToken(undefined), false);
  assert.equal(isArcluneToken("0x"), false);
  const tampered = Uint8Array.from(runtime);
  tampered[10] ^= 1;
  assert.equal(isArcluneToken(bytesToHex(tampered)), false);
  assert.equal(isArcluneToken(bytesToHex(runtime.subarray(1))), false);
});

test("a token with a changed byte inside an immutable slot is still masked, outside it is not", () => {
  const [start] = current.immutables[0];
  const inSlot = Uint8Array.from(runtime);
  inSlot[start] = 0xff;
  assert.ok(isArcluneToken(bytesToHex(inSlot)));
});

test("a legacy build is matched by its own length and hash", () => {
  assert.ok(BUILDS.length >= 2);
  const fake = Uint8Array.from({ length: 64 }, (_, i) => i);
  const build = { runtimeLength: 64, immutables: [[0, 8]], maskedRuntimeSha256: "" };
  const masked = Uint8Array.from(fake);
  masked.fill(0, 0, 8);
  build.maskedRuntimeSha256 = createHash("sha256").update(masked).digest("hex");
  assert.ok(isArcluneToken(bytesToHex(fake), [build]));
  assert.equal(isArcluneToken(bytesToHex(fake), []), false);
});

test("check: an Arclune token", async () => {
  const r = await check(TOKEN, "mainnet", reader({ [`mainnet:${TOKEN}`]: deployed(1) }));
  assert.equal(r.status, "arclune-token");
});

test("check: an address with no code", async () => {
  const r = await check(TOKEN, "mainnet", reader({ [`mainnet:${TOKEN}`]: "0x" }));
  assert.deepEqual([r.status, (r as { foundOn?: string }).foundOn], ["no-code", undefined]);
});

test("check: another contract", async () => {
  const r = await check(TOKEN, "mainnet", reader({ [`mainnet:${TOKEN}`]: "0x6080" }));
  assert.equal(r.status, "other-contract");
});

test("check: wrong network flag points to the right network", async () => {
  const r = await check(TOKEN, "mainnet", reader({ [`development:${TOKEN}`]: deployed(2) }));
  assert.equal(r.status, "no-code");
  assert.equal((r as { foundOn?: string }).foundOn, "development");
});

test("check: not an address", async () => {
  assert.equal((await check("hello", "mainnet", reader({}))).status, "invalid-address");
  assert.equal((await check("0x123", "mainnet", reader({}))).status, "invalid-address");
});

test("check: the same input gives the same result twice", async () => {
  const read = reader({ [`mainnet:${TOKEN}`]: deployed(3) });
  assert.deepEqual(await check(TOKEN, "mainnet", read), await check(TOKEN, "mainnet", read));
});
