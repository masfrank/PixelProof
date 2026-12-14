const TESTNET_RPC = "wss://test.finney.opentensor.ai:443";
const HASH = /^0x[0-9a-f]{64}$/i;
const BLOCK_NUMBER = /^0x[0-9a-f]{1,16}$/i;

export function queryTestnet({ connect = (url) => new WebSocket(url), timeoutMs = 4_500 } = {}) {
  return new Promise((resolve, reject) => {
    const socket = connect(TESTNET_RPC);
    let head;
    let chain;
    let height;
    let done = false;
    const timer = setTimeout(() => finish(new Error("RPC timeout")), timeoutMs);
    function finish(error, snapshot) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try { socket.close(); } catch { /* A failed connection may already be closed. */ }
      if (error) reject(error);
      else resolve(snapshot);
    }
    function send(id, method, params = []) {
      socket.send(JSON.stringify({ jsonrpc: "2.0", id, method, params }));
    }
    socket.addEventListener("open", () => {
      if (done) return;
      try {
        send(1, "system_chain");
        send(2, "chain_getFinalizedHead");
      } catch (error) { finish(error); }
    }, { once: true });
    socket.addEventListener("error", () => finish(new Error("RPC connection failed")), { once: true });
    socket.addEventListener("close", () => finish(new Error("RPC closed before snapshot")), { once: true });
    socket.addEventListener("message", ({ data }) => {
      if (done) return;
      try {
        if (typeof data !== "string" || data.length > 16_384) throw new Error("Invalid RPC message");
        const { jsonrpc, id, result, error } = JSON.parse(data);
        if (![1, 2, 3].includes(id)) return;
        if (jsonrpc !== "2.0" || error) throw new Error("Invalid RPC response");
        if (id === 1) {
          if (typeof result !== "string" || !result.trim() || result.length > 80) throw new Error("Invalid chain name");
          chain = result;
        } else if (id === 2) {
          if (head || typeof result !== "string" || !HASH.test(result)) throw new Error("Invalid finalized head");
          head = result;
          send(3, "chain_getHeader", [head]);
        } else {
          if (!head || typeof result?.number !== "string" || !BLOCK_NUMBER.test(result.number)) throw new Error("Invalid block number");
          height = BigInt(result.number).toString();
        }
        if (chain !== undefined && head !== undefined && height !== undefined) {
          finish(null, { chain, finalizedBlock: height, finalizedHash: head });
        }
      } catch (error) { finish(error); }
    });
  });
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
