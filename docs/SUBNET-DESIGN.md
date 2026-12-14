# PixelProof subnet design

## Commodity and participants

A result consists of a runnable frontend artifact plus benchmark evidence for a declared design and user journey. A task needs explicit viewport dimensions, a versioned reference, and state transitions observable to an independent validator. A miner competes on the quality of its delivered implementation. A validator runs the same evaluation contract and uses the measured result to inform its candidate weights. Bittensor consensus and emissions are on-chain mechanisms, not something the browser demo approximates or claims to run.

## Contract proposed for a network deployment

| Direction | Fields |
| --- | --- |
| Validator to miner | `challenge_id`, `task_version`, reference digest, viewport contract, interaction specification, response deadline and size ceiling |
| Miner to validator | `challenge_id`, artifact digest and size, content type, bounded artifact payload or approved content-addressed reference |
| Validator evidence | Artifact and reference digests, browser and policy version, bounded check results and screenshot digests for each viewport, scores and final gate decision |

The request contract and artifact format are proposals. The evaluator in this repository exercises one local task with hardcoded, trusted fixtures; it neither accepts network submissions nor signs anything.

## Evaluation policy

- Compare the initial screenshot independently from navigation and interaction. Palette, typography or layout changes affect the visual result; passing the visual comparison cannot substitute for a working flow.
- Recheck responsive overflow and gate required user states at both target viewports. A failed gate yields a zero score, with the underlying reasons retained.
- Use fresh synthetic task inputs, reproducible browser versions and deterministic browser settings in network workers. Do not store real identities, customer designs or confidential form values in public evidence.
- Keep weights separate from scores. A future validator would accumulate measurements, apply eligibility and smoothing, and submit proposed weights using the Bittensor SDK. The current prototype does none of those chain writes.

## Deployment boundaries

The public web app serves previously captured benchmark evidence and a read-only view of the official testnet RPC. No wallet, hotkey or private key is needed. A live network evaluator requires a separate worker with an immutable filesystem, an explicit resource budget and wall-clock deadline, controlled egress, a versioned browser image, bounded artifact parsing, and no access to signing keys. The signer, if added, must be separately isolated.

Use the [Bittensor subnet template](https://github.com/opentensor/bittensor-subnet-template) and [validator documentation](https://guides.learnbittensor.org/validators) for the network integration. A testnet acceptance run must capture a NetUID, a valid task dispatch, a real returned artifact, per-viewport evidence and the on-chain weight transaction or receipt. A loaded homepage alone is not that acceptance run.
