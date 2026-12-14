# Read-only testnet observability

The homepage's Network section fetches a chain snapshot from `GET /api/chain-status`. The Vercel function and Vite dev/preview middleware share one Node 22+ handler. The status distinguishes loading, readable evidence and unavailable data. The browser never consumes the upstream RPC directly.

The server reads the [official Bittensor testnet endpoint](https://guides.learnbittensor.org/evm-tutorials/subtensor-networks) over HTTPS JSON-RPC. It reads the network name and finalized head, then fetches the header for that exact hash; no signer, secrets or user-provided RPC URLs are needed. A reachable RPC is not proof of PixelProof registration or validator operation. The dashboard does not claim a NetUID, stake, emissions or weight submissions. The demo sandbox and leaderboard still use sample data.

- `200`: network name, finalized height (decimal string), full block hash and UTC observation time.
- `503`: no fresh observation. Previous data and internal RPC errors are not returned.
- `405`: non-GET methods are rejected.
- The upstream request has a 9.5-second total deadline. Successful reads are coalesced and cached in-process for 15 seconds; errors are retried after a five-second cooldown. There is no background polling.

Checks: `pnpm test`, `pnpm typecheck`, `pnpm lint`, and `pnpm build`. Run `pnpm dev` and open `http://localhost:18081/#network` to exercise the local route. The tests stub upstream RPC and exercise the handler through actual local HTTP.
