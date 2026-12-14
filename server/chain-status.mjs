const TESTNET_RPC = "https://test.chain.opentensor.ai";
const HASH = /^0x[0-9a-f]{64}$/i;
const BLOCK_NUMBER = /^0x[0-9a-f]{1,16}$/i;
const RPC_RESPONSE_LIMIT = 16_384;

async function readRpcBody(response) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Missing RPC body");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > RPC_RESPONSE_LIMIT) throw new Error("Oversized RPC response");
      text += decoder.decode(value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } catch (error) {
    void reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }
}

export async function queryTestnet({ request = fetch, timeoutMs = 9_500 } = {}) {
  const signal = AbortSignal.timeout(timeoutMs);
  async function call(id, method, params = []) {
    const response = await request(TESTNET_RPC, {
      method: "POST", redirect: "error", signal,
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
    });
    if (!response.ok) {
      void response.body?.cancel().catch(() => {});
      throw new Error("RPC HTTP failure");
    }
    const packet = await readRpcBody(response);
    if (packet?.jsonrpc !== "2.0" || packet.id !== id || packet.error) throw new Error("Invalid RPC response");
    return packet.result;
  }

  const [chain, head] = await Promise.all([call(1, "system_chain"), call(2, "chain_getFinalizedHead")]);
  if (typeof chain !== "string" || !chain.trim() || chain.length > 80) throw new Error("Invalid chain name");
  if (typeof head !== "string" || !HASH.test(head)) throw new Error("Invalid finalized head");
  const header = await call(3, "chain_getHeader", [head]);
  if (typeof header?.number !== "string" || !BLOCK_NUMBER.test(header.number)) throw new Error("Invalid block number");
  return { chain, finalizedBlock: BigInt(header.number).toString(), finalizedHash: head };
}

export function createChainStatusHandler({ probe = queryTestnet, now = Date.now } = {}) {
  let cached;
  let inFlight;
  return async function handler(req, res) {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    const respond = (status, body) => {
      res.statusCode = status;
      res.end(JSON.stringify(body));
    };
    if (req.method !== "GET") {
      res.setHeader("Allow", "GET");
      return respond(405, { error: "method_not_allowed" });
    }
    const base = { version: 1, network: "bittensor-testnet", scope: "chain-only" };
    if (!cached || cached.expiresAt <= now()) {
      inFlight ??= Promise.resolve().then(probe).then(
        (snapshot) => ({ ...base, status: "reachable", ...snapshot, observedAt: new Date(now()).toISOString() }),
        () => ({ ...base, status: "unavailable", observedAt: new Date(now()).toISOString() }),
      ).then((value) => {
        cached = { value, expiresAt: now() + (value.status === "reachable" ? 15_000 : 5_000) };
        return value;
      }).finally(() => { inFlight = undefined; });
      const fresh = await inFlight;
      return respond(fresh.status === "reachable" ? 200 : 503, fresh);
    }
    return respond(cached.value.status === "reachable" ? 200 : 503, cached.value);
  };
}
export const chainStatusHandler = createChainStatusHandler();
