import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { createChainStatusHandler, queryTestnet } from "../server/chain-status.mjs";

const hash = "0x" + "a".repeat(64);
const snapshot = { chain: "Test fixture", finalizedBlock: "42", finalizedHash: hash };

function rpc(replies) {
  const requests = [];
  return {
    requests,
    async request(url, { method, redirect, body, signal }) {
      assert.equal(url, "https://test.chain.opentensor.ai");
      assert.equal(method, "POST");
      assert.equal(redirect, "error");
      const request = JSON.parse(body);
      requests.push(request);
      const reply = replies[request.method];
      if (reply === undefined) {
        await new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason), { once: true }));
      }
      return Response.json({ jsonrpc: "2.0", id: request.id, ...reply });
    },
  };
}

test("pins the height query to the exact finalized hash", async () => {
  const client = rpc({
    system_chain: { result: "Test fixture" },
    chain_getFinalizedHead: { result: hash },
    chain_getHeader: { result: { number: "0x2a" } },
  });
  assert.deepEqual(await queryTestnet(client), snapshot);
  assert.deepEqual(client.requests[2].params, [hash]);
});

test("does not turn malformed responses or timeouts into data", async () => {
  await assert.rejects(queryTestnet(rpc({ system_chain: { result: "Test fixture" }, chain_getFinalizedHead: { result: "bad" } })), /Invalid finalized head/);
  const keepAlive = setTimeout(() => {}, 100);
  try { await assert.rejects(queryTestnet({ ...rpc({}), timeoutMs: 5 }), { name: "TimeoutError" }); }
  finally { clearTimeout(keepAlive); }
});

test("rejects oversized or mismatched HTTP RPC responses", async () => {
  await assert.rejects(queryTestnet({ request: async () => new Response(" ".repeat(17_000)) }), /Oversized RPC/);
  await assert.rejects(queryTestnet({ request: async () => Response.json({jsonrpc: "2.0", id: 99, result: hash}) }), /Invalid RPC response/);
});

async function serve(t, handler) {
  const server = createServer(handler);
  t.after(() => new Promise((done) => server.close(done)));
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  return "http://127.0.0.1:" + server.address().port + "/api/chain-status";
}

test("HTTP endpoint coalesces concurrent reads, expires snapshots and returns no stale data on failure", async (t) => {
  let calls = 0;
  let time = 100_000;
  const handler = createChainStatusHandler({
    now: () => time,
    probe: async () => {
      calls++;
      await new Promise((resolve) => setTimeout(resolve, 35));
      if (calls > 1) throw new Error("private upstream details");
      return snapshot;
    },
  });
  const url = await serve(t, handler);
  const [first, second] = await Promise.all([fetch(url), fetch(url)]);
  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.equal(first.headers.get("cache-control"), "no-store");
  const observed = await first.json();
  assert.deepEqual(observed, await second.json());
  assert.equal(observed.scope, "chain-only");
  assert.equal(observed.finalizedBlock, "42");
  assert.equal(calls, 1);
  assert.equal((await fetch(url)).status, 200);
  assert.equal(calls, 1);
  time += 15_001;
  const unavailable = await fetch(url);
  assert.equal(unavailable.status, 503);
  assert.deepEqual(await unavailable.json(), {
    version: 1, network: "bittensor-testnet", scope: "chain-only",
    status: "unavailable", observedAt: new Date(time).toISOString(),
  });
  assert.equal((await fetch(url)).status, 503);
  assert.equal(calls, 2);
});

test("rejects writes without touching the chain", async (t) => {
  let calls = 0;
  const url = await serve(t, createChainStatusHandler({ probe: () => { calls++; return snapshot; } }));
  const rejected = await fetch(url, { method: "POST" });
  assert.equal(rejected.status, 405);
  assert.equal(rejected.headers.get("allow"), "GET");
  assert.equal(calls, 0);
});
