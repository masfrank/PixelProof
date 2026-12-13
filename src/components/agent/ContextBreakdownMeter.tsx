import { ChevronDown, Layers } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ApiMemoryState } from "../../api/agent";

export interface ContextBreakdownData {
	systemTokens: number;
	skillTokens: number;
	ragTokens: number;
	memoryTokens: number;
	conversationTokens: number;
	totalTokens: number;
	contextLimit: number;
	compressionThreshold: number;
	omState?: ApiMemoryState["observationalMemory"] | null;
}

function fmtSize(n: number): string {
	if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
	if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
	return String(Math.max(0, Math.round(n)));
}

export function ContextBreakdownMeter({
	data,
	placement = "top",
}: {
	data: ContextBreakdownData;
	placement?: "top" | "bottom";
}) {
	const [open, setOpen] = useState(false);
	const rootRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!open) return;
		const onMouseDown = (e: MouseEvent) => {
			if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
				setOpen(false);
			}
		};
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				e.stopPropagation();
				setOpen(false);
			}
		};
		document.addEventListener("mousedown", onMouseDown);
		document.addEventListener("keydown", onKeyDown, true);
		return () => {
			document.removeEventListener("mousedown", onMouseDown);
			document.removeEventListener("keydown", onKeyDown, true);
		};
	}, [open]);

	const total = Math.max(1, data.totalTokens);
	const limit = Math.max(4096, data.contextLimit);
	const usagePct = Math.min(100, Math.max(1, (data.totalTokens / limit) * 100));

	const om = data.omState;
	const omDisabled = om?.enabled === false;
	const pendingForThreshold =
		!omDisabled && om && (om.generationCount > 0 || om.pendingMessageTokens > 0)
			? om.pendingMessageTokens
			: data.conversationTokens;
	const thresholdPct = omDisabled
		? 0
		: Math.min(100, Math.round((pendingForThreshold / Math.max(1000, data.compressionThreshold)) * 100));

	const compState = omDisabled ? "disabled" : om?.compressionState || (thresholdPct >= 75 ? "approaching" : "normal");
	const compLabel =
		compState === "disabled"
			? "未开启自动精简"
			: compState === "reflecting"
				? "正在精简较早对话"
				: compState === "compressed"
					? "已自动精简较早对话"
					: compState === "approaching"
						? "即将自动精简较早对话"
						: "对话长度正常";

	const segments = [
		{ key: "system", label: "基础规则与工具说明", tokens: data.systemTokens, cls: "bg-primary" },
		{ key: "skill", label: "当前任务模板", tokens: data.skillTokens, cls: "bg-series-3" },
		{ key: "rag", label: "知识库参考资料", tokens: data.ragTokens, cls: "bg-positive" },
		{ key: "memory", label: "常用备注与对话备忘", tokens: data.memoryTokens, cls: "bg-warn" },
		{ key: "conv", label: "本轮对话记录", tokens: data.conversationTokens, cls: "bg-muted" },
	];

	const warnTone =
		compState === "compressed" || compState === "reflecting"
			? "text-positive"
			: compState === "approaching"
				? "text-warn"
				: "text-quiet";

	return (
		<div ref={rootRef} className="relative" data-testid="context-breakdown-meter">
			<button
				type="button"
				aria-expanded={open}
				onClick={() => setOpen((v) => !v)}
				className={`inline-flex items-center gap-1.5 rounded-[4px] px-2 py-0.5 text-table transition-colors hover:bg-raised hover:text-ink ${warnTone}`}
				title="查看对话长度占用"
			>
				<Layers className="size-3.5 shrink-0" aria-hidden="true" />
				<span>
					{compState === "compressed" || compState === "reflecting"
						? "已自动精简较早对话"
						: compState === "approaching"
							? `对话长度 ${usagePct.toFixed(0)}% · 即将精简`
							: `对话长度 ${usagePct.toFixed(0)}%`}
				</span>
				<ChevronDown className={`size-3 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
			</button>

			{open ? (
				<div
					data-testid="context-breakdown-popover"
					className={`absolute right-0 z-30 w-[min(296px,calc(100vw-2rem))] rounded-[6px] border border-rule bg-panel p-3 text-table shadow-lg ${
						placement === "top" ? "bottom-full mb-1.5" : "top-full mt-1.5"
					}`}
				>
					<div className="flex items-center justify-between gap-2 border-b border-rule-soft pb-2">
						<span className="font-semibold text-ink">对话长度占用</span>
						<span className="tnum text-table text-quiet">
							{fmtSize(data.totalTokens)} / {fmtSize(limit)} ({usagePct.toFixed(1)}%)
						</span>
					</div>

					<div className="mt-2 flex h-1.5 w-full overflow-hidden rounded-full bg-rule-soft">
						{segments.map((seg) => {
							const w = (seg.tokens / total) * Math.max(8, usagePct);
							if (seg.tokens <= 0) return null;
							return <span key={seg.key} className={`h-full ${seg.cls}`} style={{ width: `${Math.max(4, w)}%` }} />;
						})}
					</div>

					<div className="mt-2.5 flex flex-col gap-1.5">
						{segments.map((seg) => (
							<div key={seg.key} className="flex items-center justify-between gap-2 text-table">
								<span className="flex items-center gap-1.5 text-muted">
									<span className={`size-2 rounded-full ${seg.cls}`} aria-hidden="true" />
									{seg.label}
								</span>
								<span className="tnum font-medium text-ink">{fmtSize(seg.tokens)}</span>
							</div>
						))}
					</div>

					<div className="mt-2.5 border-t border-rule-soft pt-2 text-table">
						<div className="flex items-center justify-between text-muted">
							<span>长对话自动精简</span>
							<span className="tnum font-medium text-ink">
								{omDisabled
									? "已关闭"
									: compState === "compressed" || compState === "reflecting"
										? "已自动精简较早对话"
										: `${thresholdPct}%`}
							</span>
						</div>
						<div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-rule-soft">
							<div
								className={`h-full rounded-full transition-all ${
									omDisabled ? "bg-muted/40" : thresholdPct >= 85 ? "bg-warn" : "bg-primary"
								}`}
								style={{ width: omDisabled ? "0%" : `${Math.min(100, Math.max(3, thresholdPct))}%` }}
							/>
						</div>
						<div className="mt-1.5 flex items-center justify-between gap-2 text-table text-quiet">
							<span>{omDisabled ? "当前保留近期对话与我的常用备注" : "对话较长时自动保留关键结论与业务节点"}</span>
							<span className="shrink-0">{compLabel}</span>
						</div>
					</div>
				</div>
			) : null}
		</div>
	);
}
