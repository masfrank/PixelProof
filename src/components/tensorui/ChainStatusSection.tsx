import { useEffect, useState } from "react";

type Snapshot = {
	chain: string;
	finalizedBlock: string;
	finalizedHash: string;
	observedAt: string;
};
type Status = { kind: "loading" } | { kind: "unavailable" } | { kind: "reachable"; data: Snapshot };

function isSnapshot(value: unknown): value is Snapshot {
	if (!value || typeof value !== "object") return false;
	const data = value as Record<string, unknown>;
	return data.version === 1 && data.network === "bittensor-testnet" &&
		data.scope === "chain-only" && data.status === "reachable" &&
		typeof data.chain === "string" && data.chain.trim().length > 0 &&
		typeof data.finalizedBlock === "string" && /^\d{1,20}$/.test(data.finalizedBlock) &&
		typeof data.finalizedHash === "string" && /^0x[0-9a-f]{64}$/i.test(data.finalizedHash) &&
		typeof data.observedAt === "string" && Number.isFinite(Date.parse(data.observedAt));
}

export function ChainStatusSection() {
	const [status, setStatus] = useState<Status>({ kind: "loading" });
	const [attempt, setAttempt] = useState(0);
	useEffect(() => {
		const controller = new AbortController();
		const timer = window.setTimeout(() => {
			controller.abort();
			setStatus({ kind: "unavailable" });
		}, 11_500);
		async function load() {
			try {
				const res = await fetch("/api/chain-status", {
					signal: controller.signal,
					headers: { Accept: "application/json" },
					cache: "no-store",
				});
				const result: unknown = res.ok ? await res.json() : null;
				if (!controller.signal.aborted) {
					setStatus(isSnapshot(result) ? { kind: "reachable", data: result } : { kind: "unavailable" });
				}
			} catch {
				if (!controller.signal.aborted) setStatus({ kind: "unavailable" });
			} finally {
				window.clearTimeout(timer);
			}
		}
		void load();
		return () => { window.clearTimeout(timer); controller.abort(); };
	}, [attempt]);

	return (
		<section id="network" aria-labelledby="chain-status-title" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-10 sm:px-6">
			<div className="rounded-xl border border-white/15 bg-[#0b0d10] p-5 sm:p-7">
				<div className="flex flex-wrap items-start justify-between gap-3">
					<div>
						<p className="font-mono text-xs tracking-widest text-[#72e7ee]">NETWORK / 01</p>
						<h2 id="chain-status-title" className="mt-2 text-xl font-semibold text-white">Bittensor 测试网观测</h2>
					</div>
					<button type="button" disabled={status.kind === "loading"}
						className="rounded-md border border-white/25 px-3 py-2 text-sm text-white focus-visible:outline focus-visible:outline-cyan-300 disabled:opacity-60"
						onClick={() => { setStatus({ kind: "loading" }); setAttempt((n) => n + 1); }}>
						刷新快照
					</button>
				</div>
				<div className="mt-4 text-sm text-slate-200" role="status" aria-live="polite">
					{status.kind === "loading" && <p>正在读取官方测试网 RPC…</p>}
					{status.kind === "unavailable" && <p>暂未取得链上快照，不显示估算数据。</p>}
					{status.kind === "reachable" && (
						<dl className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
							<div>
								<dt className="text-slate-400">网络 / 已最终确认区块</dt>
								<dd className="mt-1 font-mono">{status.data.chain} / #{status.data.finalizedBlock}</dd>
							</div>
							<div>
								<dt className="text-slate-400">区块哈希</dt>
								<dd className="mt-1 break-all font-mono text-xs">{status.data.finalizedHash}</dd>
							</div>
							<div>
								<dt className="text-slate-400">采集时间（UTC）</dt>
								<dd className="mt-1"><time dateTime={status.data.observedAt}>{status.data.observedAt}</time></dd>
							</div>
						</dl>
					)}
				</div>
				<p className="mt-4 border-t border-white/10 pt-4 text-sm text-slate-300">
					这里只确认测试网本身的状态，不代表 PixelProof 已注册 NetUID、运行验证者或提交链上权重。
				</p>
			</div>
		</section>
	);
}
