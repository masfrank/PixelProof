<img src="public/brand/mark.svg" width="64" height="64" alt="" />

# PixelProof

**A Bittensor subnet prototype for verifiable design-to-code delivery.**

PixelProof evaluates whether a generated frontend both matches its design reference and completes the specified user journey. The proposed subnet commodity is a runnable frontend artifact paired with reproducible evaluation evidence: screenshots, interaction assertions and a score. A page that looks right but cannot complete the flow fails the benchmark gate.

中文简介：PixelProof 评估由设计稿生成的前端。矿工交付可运行页面，验证者重放交互并保存截图和断言。当前仓库包含本地评测、子网控制台与只读测试网观测；尚未部署独立子网。

[Benchmark evidence](public/benchmark-evidence.json) · [Validator design](docs/SUBNET-DESIGN.md) · [Chain status API](docs/CHAIN-STATUS.md)

## Release status

| Surface | Status |
| --- | --- |
| Subnet console | Displays the protocol, measured fixture evidence and testnet observation separately. |
| Validator benchmark | Runs in Chromium at desktop and mobile viewport sizes against repository-owned fixtures. |
| Testnet observation | An official Bittensor RPC is queried for the finalized block. The API reports unavailable if it cannot obtain a fresh snapshot. |
| Live miner protocol and metagraph | Designed, not deployed. No published NetUID, automated reward payments, or on-chain weight updates. |

The interactive prototype remains available inside the console as a labeled demo. Its simulated miner data and weights are not part of the Chromium benchmark or the chain snapshot.

## Reproduce the benchmark

Prerequisites: Node.js 22.12+ and pnpm. The benchmark also needs Chromium and its system libraries.

```bash
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
pnpm benchmark
pnpm verify
pnpm dev
```

Open `http://localhost:18081`. The Vite and Vercel app surfaces share the read-only `GET /api/chain-status` handler. On minimal Linux images, Playwright may also require system dependencies (`pnpm exec playwright install --with-deps chromium`).

`pnpm benchmark` writes `public/benchmark-evidence.json`. Set `PIXELPROOF_ARTIFACT_DIR` to a directory to retain the reference and candidate PNGs, `PIXELPROOF_EVIDENCE_FILE` to generate a report without changing the checked-in copy, or `PIXELPROOF_CHROMIUM` to select a compatible Chromium executable. Use the same browser build, viewport and OS fonts when comparing output across runs.

## What gets scored

The reference is a visual specification rendered from a repository-owned fixture. The two candidates share the initial layout. Only one reaches the required confirmation state.

| Check | Method |
| --- | --- |
| Initial appearance | Compare Chromium screenshots against the reference at **1440 × 900** and **390 × 844**. Report matched pixels; this is not SSIM or CLIP. |
| Initial consent | The consent control starts unchecked and submit is disabled. |
| Invalid input | Attempt a submit with invalid data and assert the expected error state. |
| Valid submission | Enter synthetic valid data and assert the confirmation state. |
| Responsive layout | Check horizontal overflow before and after interaction. |

Visual score is the mean pixel-match percentage. Interaction score is the fraction of passed checks on both viewports, expressed as a percentage. If any required check fails, the gate sets the final score to zero; otherwise the score is **55% visual + 45% interaction**. The JSON includes per-viewport checks and screenshot SHA-256 digests. It does not certify regulatory compliance or general frontend quality.

## Repository map

| Path | Purpose |
| --- | --- |
| `src/pages/TensorHomePage.tsx` | Public subnet console |
| `validator/` | Offline Chromium evaluator and trusted onboarding fixtures |
| `public/benchmark-evidence.json` | Captured benchmark run |
| `server/chain-status.mjs` | Read-only testnet adapter, timeouts and request coalescing |
| `api/chain-status.js` | Vercel function entry point |
| `tests/` | Chain adapter, HTTP contract and score-policy tests |

## Path to testnet

1. Define and version the miner request, artifact response and evaluation schema.
2. Evaluate untrusted submissions in separated, resource-limited workers with no credentials and no network access.
3. Connect miner discovery and validator scoring to the Bittensor SDK; track responses by hotkey and eligible UID.
4. Register on the public testnet, publish the NetUID and verify a signed weight update and observable chain receipt.

Run the local evaluator only against the included fixtures. It does not expose a public HTML submission endpoint or sandbox arbitrary miner code. See [Validator design](docs/SUBNET-DESIGN.md) for the trust boundaries and what the prototype does not implement.
