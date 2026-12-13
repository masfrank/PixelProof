import {
	AlertTriangle,
	CheckCircle2,
	Eye,
	Monitor,
	Play,
	RotateCcw,
	ShieldAlert,
	Shuffle,
	Smartphone,
	Terminal,
	XCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
	allocateYumaSoftmax,
	INITIAL_CHECKS,
	runMinerAuditInIframe,
	type AuditLogEntry,
	type CheckResult,
	type MinerAuditResult,
} from "../../data/tensorui/auditEngine";
import {
	buildMiner14Html,
	buildMiner203BuggyHtml,
	buildMiner203CheatHtml,
	buildMiner89Html,
	DEFAULT_PAYLOAD,
	getMinersMeta,
	MUTATED_PAYLOADS,
	TASK_PRESETS,
	type BadMinerMode,
	type DynamicPayload,
	type MinerMeta,
	type TaskPresetId,
} from "../../data/tensorui/miners";

interface LiveValidatorSandboxProps {
	externalTriggerCount: number;
}

export function LiveValidatorSandbox({ externalTriggerCount }: LiveValidatorSandboxProps) {
	const [selectedTaskId, setSelectedTaskId] = useState<TaskPresetId>("onboarding");
	const [badMode, setBadMode] = useState<BadMinerMode>("cheat");
	const [viewportMode, setViewportMode] = useState<"desktop" | "mobile">("desktop");
	const [payload, setPayload] = useState<DynamicPayload>(DEFAULT_PAYLOAD);
	const [selectedMinerId, setSelectedMinerId] = useState<MinerMeta["id"]>("miner-14");
	const [diagMode, setDiagMode] = useState<"heatmap" | "collision">("heatmap");
	const [isAuditing, setIsAuditing] = useState(false);

	const [checksByMiner, setChecksByMiner] = useState<Record<MinerMeta["id"], CheckResult[]>>({
		"miner-14": INITIAL_CHECKS.map((c) => ({ ...c })),
		"miner-89": INITIAL_CHECKS.map((c) => ({ ...c })),
		"miner-203": INITIAL_CHECKS.map((c) => ({ ...c })),
	});
	const [resultsByMiner, setResultsByMiner] = useState<Partial<Record<MinerMeta["id"], MinerAuditResult>>>({});
	const [logs, setLogs] = useState<AuditLogEntry[]>([
		{
			id: 1,
			timestamp: "16:50:00",
			level: "info",
			message: "Playwright + Agent 原生 ego-lite 协议双引擎已就绪。可先点「随机换公司名和利率」抓假贴图，再点「一键启动双引擎自动验收」。",
		},
	]);

	const iframeRefs = useRef<Record<MinerMeta["id"], HTMLIFrameElement | null>>({
		"miner-14": null,
		"miner-89": null,
		"miner-203": null,
	});
	const shellRefs = useRef<Record<MinerMeta["id"], HTMLDivElement | null>>({
		"miner-14": null,
		"miner-89": null,
		"miner-203": null,
	});
	const mutationIdxRef = useRef(0);
	const logCounterRef = useRef(2);
	const logBoxRef = useRef<HTMLDivElement>(null);

	const preset = useMemo(
		() => TASK_PRESETS.find((t) => t.id === selectedTaskId) ?? TASK_PRESETS[0],
		[selectedTaskId],
	);
	const minersMeta = useMemo(() => getMinersMeta(badMode), [badMode]);

	const srcDocs = useMemo(
		() => ({
			"miner-14": buildMiner14Html(DEFAULT_PAYLOAD, selectedTaskId),
			"miner-89": buildMiner89Html(DEFAULT_PAYLOAD, selectedTaskId),
			"miner-203":
				badMode === "cheat"
					? buildMiner203CheatHtml(selectedTaskId)
					: buildMiner203BuggyHtml(DEFAULT_PAYLOAD, selectedTaskId),
		}),
		[selectedTaskId, badMode],
	);

	const appendLog = useCallback((level: AuditLogEntry["level"], message: string) => {
		const ts = new Date().toTimeString().slice(0, 8);
		const id = logCounterRef.current++;
		setLogs((prev) => [...prev.slice(-40), { id, timestamp: ts, level, message }]);
	}, []);

	useEffect(() => {
		if (logBoxRef.current) {
			logBoxRef.current.scrollTop = logBoxRef.current.scrollHeight;
		}
	}, [logs]);

	const resetSandboxes = useCallback(
		(nextPayload: DynamicPayload = DEFAULT_PAYLOAD) => {
			setPayload(nextPayload);
			setResultsByMiner({});
			setChecksByMiner({
				"miner-14": INITIAL_CHECKS.map((c) => ({ ...c })),
				"miner-89": INITIAL_CHECKS.map((c) => ({ ...c })),
				"miner-203": INITIAL_CHECKS.map((c) => ({ ...c })),
			});
			// Reload iframes cleanly so repeated runs start from step 1
			for (const m of minersMeta) {
				const frame = iframeRefs.current[m.id];
				if (frame) {
					frame.srcdoc =
						m.id === "miner-14"
							? buildMiner14Html(nextPayload, selectedTaskId)
							: m.id === "miner-89"
								? buildMiner89Html(nextPayload, selectedTaskId)
								: badMode === "cheat"
									? buildMiner203CheatHtml(selectedTaskId)
									: buildMiner203BuggyHtml(nextPayload, selectedTaskId);
				}
			}
		},
		[minersMeta, selectedTaskId, badMode],
	);

	const handleManualMutate = useCallback(() => {
		if (isAuditing) return;
		const next = MUTATED_PAYLOADS[mutationIdxRef.current % MUTATED_PAYLOADS.length];
		mutationIdxRef.current += 1;
		setPayload(next);
		for (const m of minersMeta) {
			const win = iframeRefs.current[m.id]?.contentWindow as
				| (Window & { applyPayload?: (p: DynamicPayload) => void })
				| null;
			if (win && typeof win.applyPayload === "function") {
				win.applyPayload(next);
			}
		}
		appendLog(
			"warn",
			`已随机变异参数 -> ${next.brand} / ${next.apy} / ${next.disclaimerId}（注意看 UID #203 若为贴图模式将纹丝不动）`,
		);
	}, [isAuditing, minersMeta, appendLog]);

	const runFullAudit = useCallback(async () => {
		if (isAuditing) return;
		setIsAuditing(true);
		const mutated = MUTATED_PAYLOADS[mutationIdxRef.current % MUTATED_PAYLOADS.length];
		mutationIdxRef.current += 1;

		resetSandboxes(DEFAULT_PAYLOAD);
		await new Promise((r) => setTimeout(r, 260));

		setPayload(mutated);
		appendLog("info", `=== 评测启动 · 题目: ${preset.title} · 注入防作弊变量: ${mutated.brand} (${mutated.disclaimerId}) ===`);

		const rawResults: MinerAuditResult[] = [];
		for (const meta of minersMeta) {
			const iframe = iframeRefs.current[meta.id];
			if (!iframe) continue;
			try {
				const res = await runMinerAuditInIframe({
					meta,
					iframe,
					shellEl: shellRefs.current[meta.id],
					preset,
					mutatedPayload: mutated,
					viewportMode,
					onUpdateChecks: (updated) => {
						setChecksByMiner((prev) => ({ ...prev, [meta.id]: updated }));
					},
					onLog: appendLog,
				});
				rawResults.push(res);
			} catch (err) {
				appendLog("err", `${meta.uid} 沙盒执行异常: ${err instanceof Error ? err.message : String(err)}`);
			}
		}

		const weighted = allocateYumaSoftmax(rawResults, 6, 60);
		const map: Partial<Record<MinerMeta["id"], MinerAuditResult>> = {};
		for (const r of weighted) {
			map[r.meta.id] = r;
		}
		setResultsByMiner(map);

		appendLog(
			"ok",
			`=== 评测完成 · Yuma Softmax(β=6) 激励分布: ${weighted
				.map((r) => `${r.meta.uid}=${(r.taoWeight * 100).toFixed(1)}%`)
				.join(" | ")} ===`,
		);
		setIsAuditing(false);
	}, [isAuditing, resetSandboxes, preset, minersMeta, viewportMode, appendLog]);

	const prevTriggerRef = useRef(0);
	useEffect(() => {
		if (externalTriggerCount > prevTriggerRef.current) {
			prevTriggerRef.current = externalTriggerCount;
			void runFullAudit();
		}
	}, [externalTriggerCount, runFullAudit]);

	const selectedMeta = minersMeta.find((m) => m.id === selectedMinerId) ?? minersMeta[0];
	const selectedResult = resultsByMiner[selectedMinerId];
	const selectedChecks = checksByMiner[selectedMinerId];

	return (
		<section id="sandbox" className="border-b border-white/[0.08] py-14 sm:py-16">
			<div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
				{/* Section Header */}
				<div className="flex flex-wrap items-end justify-between gap-4">
					<div>
						<div className="font-mono-num text-[12px] font-semibold uppercase tracking-wider text-[#00e5ff]">
							01 / 现场演示 · 高质量数据是怎么筛出来的
						</div>
						<h2 className="font-headline mt-1.5 text-2xl font-bold text-[#f8fafc] sm:text-3xl">
							现场试玩：看 3 个 AI 交卷，如何只留下“零 Bug 好数据”
						</h2>
						<p className="mt-1.5 text-[14px] text-[#94a3b8]">
							用 Playwright 自动化脚本 + Agent 原生 ego-lite 协议模拟真实用户操作，自动填错号、切手机屏、抓出拿死图片糊弄的作弊 AI。
						</p>
					</div>
					<span className="font-mono-num rounded-[6px] border border-white/[0.1] bg-[#0d1016] px-3 py-1.5 text-[12px] text-[#94a3b8]">
						双引擎验证：Playwright + Agent 原生 ego-lite 协议
					</span>
				</div>

				{/* STEP 1: Task Selector */}
				<div className="mt-8">
					<div className="mb-3 flex items-center justify-between">
						<span className="font-mono-num text-[12px] font-semibold text-[#cbd5e1]">
							第一步 · 选一个常见网页案例
						</span>
						<div className="flex flex-wrap items-center gap-2 font-mono-num text-[12px] text-[#94a3b8]">
							<span>当前随机题目词:</span>
							<span className="rounded bg-[#0d1016] px-2 py-0.5 text-[#f59e0b] border border-white/[0.08]">
								{payload.brand}
							</span>
							<span className="rounded bg-[#0d1016] px-2 py-0.5 text-[#00e5ff] border border-white/[0.08]">
								{payload.apy}
							</span>
							<span className="rounded bg-[#0d1016] px-2 py-0.5 text-[#cbd5e1] border border-white/[0.08]">
								{payload.disclaimerId}
							</span>
						</div>
					</div>

					<div className="grid grid-cols-1 gap-3 md:grid-cols-3">
						{TASK_PRESETS.map((t) => {
							const active = t.id === selectedTaskId;
							return (
								<button
									key={t.id}
									type="button"
									disabled={isAuditing}
									onClick={() => {
										setSelectedTaskId(t.id);
										setPayload(DEFAULT_PAYLOAD);
										setResultsByMiner({});
										setChecksByMiner({
											"miner-14": INITIAL_CHECKS.map((c) => ({ ...c })),
											"miner-89": INITIAL_CHECKS.map((c) => ({ ...c })),
											"miner-203": INITIAL_CHECKS.map((c) => ({ ...c })),
										});
									}}
									className={`pp-card-lift rounded-[10px] border p-4 text-left ${
										active
											? "border-[#00e5ff]/70 bg-[#00e5ff]/[0.08]"
											: "border-white/[0.08] bg-[#0d1016] hover:border-white/20"
									}`}
								>
									<div className="flex items-center justify-between gap-2">
										<span className="font-mono-num text-[12px] font-semibold text-[#00e5ff]">
											{t.code}. {t.badge}
										</span>
										{active ? <span className="size-2 rounded-full bg-[#00e5ff]" aria-hidden="true" /> : null}
									</div>
									<div className="mt-1 font-headline text-[15px] font-bold text-[#f8fafc]">{t.title}</div>
									<div className="mt-1 text-[12.5px] text-[#94a3b8]">{t.subtitle}</div>
								</button>
							);
						})}
					</div>
				</div>

				{/* Action Control Bar */}
				<div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-white/[0.08] bg-[#0d1016] p-3">
					<div className="flex flex-wrap items-center gap-2">
						{/* Viewport Toggle */}
						<div className="inline-flex rounded-[7px] border border-white/[0.08] bg-[#07080a] p-0.5" role="group" aria-label="视口切换">
							<button
								type="button"
								onClick={() => setViewportMode("desktop")}
								className={`inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
									viewportMode === "desktop" ? "bg-white/10 text-[#f8fafc]" : "text-[#94a3b8] hover:text-[#f8fafc]"
								}`}
							>
								<Monitor className="size-3.5" aria-hidden="true" />
								电脑屏幕
							</button>
							<button
								type="button"
								onClick={() => setViewportMode("mobile")}
								className={`inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
									viewportMode === "mobile" ? "bg-white/10 text-[#f8fafc]" : "text-[#94a3b8] hover:text-[#f8fafc]"
								}`}
							>
								<Smartphone className="size-3.5" aria-hidden="true" />
								手机屏幕
							</button>
						</div>

						{/* Bad Miner Mode Switch */}
						<div className="inline-flex rounded-[7px] border border-white/[0.08] bg-[#07080a] p-0.5" role="group" aria-label="反面教材模式">
							<button
								type="button"
								disabled={isAuditing}
								onClick={() => {
									setBadMode("cheat");
									setPayload(DEFAULT_PAYLOAD);
									setResultsByMiner({});
									setChecksByMiner({
										"miner-14": INITIAL_CHECKS.map((c) => ({ ...c })),
										"miner-89": INITIAL_CHECKS.map((c) => ({ ...c })),
										"miner-203": INITIAL_CHECKS.map((c) => ({ ...c })),
									});
								}}
								className={`rounded-[5px] px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
									badMode === "cheat" ? "bg-[#f43f5e]/20 text-[#fda4af]" : "text-[#94a3b8] hover:text-[#f8fafc]"
								}`}
							>
								3号选手：拿图片糊弄
							</button>
							<button
								type="button"
								disabled={isAuditing}
								onClick={() => {
									setBadMode("buggy");
									setPayload(DEFAULT_PAYLOAD);
									setResultsByMiner({});
									setChecksByMiner({
										"miner-14": INITIAL_CHECKS.map((c) => ({ ...c })),
										"miner-89": INITIAL_CHECKS.map((c) => ({ ...c })),
										"miner-203": INITIAL_CHECKS.map((c) => ({ ...c })),
									});
								}}
								className={`rounded-[5px] px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
									badMode === "buggy" ? "bg-[#f43f5e]/20 text-[#fda4af]" : "text-[#94a3b8] hover:text-[#f8fafc]"
								}`}
							>
								3号选手：按钮被挡+填错不拦
							</button>
						</div>
					</div>

					<div className="flex flex-wrap items-center gap-2">
						<button
							type="button"
							disabled={isAuditing}
							onClick={handleManualMutate}
							className="wb-press inline-flex items-center gap-1.5 rounded-[7px] border border-[#f59e0b]/45 bg-[#f59e0b]/10 px-3 py-2 text-[12.5px] font-semibold text-[#fcd34d] transition-colors hover:bg-[#f59e0b]/20 disabled:opacity-50"
						>
							<Shuffle className="size-3.5" aria-hidden="true" />
							<span>随机换公司名和利率（抓假网页）</span>
						</button>

						<button
							type="button"
							disabled={isAuditing}
							onClick={() => {
								resetSandboxes(DEFAULT_PAYLOAD);
								appendLog("info", "已重置 3 位选手的测试沙盒。");
							}}
							className="inline-flex items-center gap-1.5 rounded-[7px] border border-white/[0.12] px-3 py-2 text-[12.5px] font-medium text-[#cbd5e1] hover:bg-white/[0.06] disabled:opacity-50"
						>
							<RotateCcw className="size-3.5" aria-hidden="true" />
							<span>重置</span>
						</button>

						<button
							type="button"
							disabled={isAuditing}
							onClick={() => void runFullAudit()}
							className="wb-press inline-flex items-center gap-1.5 rounded-[7px] bg-[#00e5ff] px-4 py-2 text-[13px] font-bold text-[#041216] transition-colors hover:bg-[#38efff] disabled:opacity-60"
						>
							{isAuditing ? (
								<span className="size-2 rounded-full bg-[#041216] animate-pulse" aria-hidden="true" />
							) : (
								<Play className="size-3.5 fill-current" aria-hidden="true" />
							)}
							<span>{isAuditing ? "Playwright + ego-lite 验收中..." : "一键启动双引擎自动验收"}</span>
						</button>
					</div>
				</div>

				{/* STEP 2: 3-Column Miner Arena */}
				<div className="mt-6">
					<div className="mb-3 flex items-center justify-between">
						<span className="font-mono-num text-[12px] font-semibold text-[#cbd5e1]">
							第二步 · 3 个 AI 选手同时交卷对比（点任意卡片查看体检单）
						</span>
					</div>

					<div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
						{minersMeta.map((m) => {
							const res = resultsByMiner[m.id];
							const isSelected = selectedMinerId === m.id;
							const isKilled = res && res.finalScore < 60;
							const isPass = res && res.finalScore >= 85;
							const borderCls = isSelected
								? "border-[#00e5ff] ring-1 ring-[#00e5ff]/40"
								: isKilled
									? "border-[#f43f5e]/60"
									: isPass
										? "border-[#10b981]/50"
										: "border-white/[0.08]";

							return (
								<article
									key={m.id}
									onClick={() => setSelectedMinerId(m.id)}
									className={`pp-card-lift flex cursor-pointer flex-col overflow-hidden rounded-[10px] border bg-[#0d1016] ${borderCls}`}
								>
									{/* Card Header */}
									<div className="flex items-start justify-between gap-2 border-b border-white/[0.08] bg-[#11151e] px-4 py-3">
										<div className="min-w-0">
											<div className="flex flex-wrap items-center gap-2">
												<span className="font-mono-num text-[12px] font-bold text-[#f8fafc]">{m.uid}</span>
												<span
													className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
														m.id === "miner-14"
															? "bg-[#10b981]/15 text-[#10b981]"
															: m.id === "miner-89"
																? "bg-[#f59e0b]/15 text-[#fcd34d]"
																: "bg-[#f43f5e]/15 text-[#fda4af]"
													}`}
												>
													{m.roleLabel}
												</span>
											</div>
											<div className="mt-1 text-[13.5px] font-semibold text-[#e2e8f0]">{m.name}</div>
											<p className="mt-0.5 text-[12px] text-[#94a3b8] line-clamp-1">{m.strategy}</p>
										</div>

										<div className="shrink-0 text-right">
											<div
												className={`font-mono-num text-xl font-bold ${
													!res
														? "text-[#94a3b8]"
														: res.finalScore >= 85
															? "text-[#10b981]"
															: res.finalScore >= 60
																? "text-[#f59e0b]"
																: "text-[#f43f5e]"
												}`}
											>
												{res ? res.finalScore.toFixed(1) : "--"}
											</div>
											<div className="font-mono-num text-[12px] text-[#94a3b8]">
												{res ? `τ ${(res.taoWeight * 100).toFixed(1)}%` : "待评测"}
											</div>
										</div>
									</div>

									{/* Sandbox Iframe Stage */}
									<div className="flex min-h-[340px] justify-center bg-[#06070a] p-3">
										<div
											ref={(el) => {
												shellRefs.current[m.id] = el;
											}}
											className={`h-[320px] w-full overflow-hidden rounded-[8px] border border-white/[0.1] bg-white ${
												viewportMode === "mobile" ? "is-mobile max-w-[360px]" : ""
											}`}
										>
											<iframe
												ref={(el) => {
													iframeRefs.current[m.id] = el;
												}}
												title={`${m.uid} ${m.name} Sandbox`}
												srcDoc={srcDocs[m.id]}
												className="h-full w-full border-0"
											/>
										</div>
									</div>

									{/* Card Footer Summary */}
									<div className="flex items-center justify-between border-t border-white/[0.08] px-4 py-2.5 font-mono-num text-[12px] text-[#94a3b8]">
										<span>像原图: {res ? `${res.ssimRaw.toFixed(1)}%` : "--"}</span>
										<span>
											按钮被挡: {res ? `${res.collisions} · 撑出屏幕: ${res.overflowPx}px` : "--"}
										</span>
									</div>
								</article>
							);
						})}
					</div>
				</div>

				{/* STEP 3: Objective Metrics Diagnostic Panel + Audit Log */}
				<div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
					{/* Diagnostic Panel */}
					<div className="rounded-[10px] border border-white/[0.08] bg-[#0d1016] p-5 lg:col-span-7">
						<div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5">
							<div>
								<span className="font-mono-num text-[12px] text-[#00e5ff]">
									第三步 · 考官详细体检单（Playwright + Agent 原生 ego-lite 协议）
								</span>
								<h3 className="font-headline mt-0.5 text-base font-bold text-[#f8fafc]">
									{selectedMeta.uid} · {selectedMeta.name}（{selectedMeta.modelStack}）
								</h3>
							</div>

							<div className="inline-flex rounded-[7px] border border-white/[0.08] bg-[#07080a] p-0.5">
								<button
									type="button"
									onClick={() => setDiagMode("heatmap")}
									className={`inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1.5 text-[12px] font-medium ${
										diagMode === "heatmap" ? "bg-[#00e5ff]/15 text-[#00e5ff]" : "text-[#94a3b8]"
									}`}
								>
									<Eye className="size-3.5" aria-hidden="true" />
									看像不像原图
								</button>
								<button
									type="button"
									onClick={() => setDiagMode("collision")}
									className={`inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1.5 text-[12px] font-medium ${
										diagMode === "collision" ? "bg-[#00e5ff]/15 text-[#00e5ff]" : "text-[#94a3b8]"
									}`}
								>
									<ShieldAlert className="size-3.5" aria-hidden="true" />
									看手机有没有挡住
								</button>
							</div>
						</div>

						{/* 2 Core Progress Bars + Diagnostic Visual Hint */}
						<div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
							<div className="space-y-3">
								<div>
									<div className="flex justify-between text-[12.5px]">
										<span className="text-[#cbd5e1]">长得像不像原图（SSIM / CLIP）</span>
										<span className="font-mono-num font-semibold text-[#10b981]">
											{selectedResult ? `${selectedResult.ssimRaw.toFixed(1)}%` : "待测"}
										</span>
									</div>
									<div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
										<div
											className="h-full bg-[#10b981] transition-[width] duration-300"
											style={{ width: `${selectedResult ? selectedResult.ssimRaw : 0}%` }}
										/>
									</div>
								</div>

								<div>
									<div className="flex justify-between text-[12.5px]">
										<span className="text-[#cbd5e1]">防坑合规过不过关（字清楚 + 不偷偷勾选）</span>
										<span className="font-mono-num font-semibold text-[#00e5ff]">
											{selectedResult ? `${selectedResult.sComp.toFixed(0)}%` : "待测"}
										</span>
									</div>
									<div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
										<div
											className="h-full bg-[#00e5ff] transition-[width] duration-300"
											style={{ width: `${selectedResult ? selectedResult.sComp : 0}%` }}
										/>
									</div>
								</div>

								<div className="grid grid-cols-2 gap-2.5 pt-1">
									<div className="rounded-[8px] border border-white/[0.08] bg-[#07080a] p-2.5">
										<div className="text-[12px] text-[#94a3b8]">网页打开速度</div>
										<div className="font-mono-num mt-0.5 text-sm font-bold text-[#f8fafc]">
											{selectedResult ? `${selectedResult.fcpSeconds.toFixed(1)} 秒打开` : "待测"}
										</div>
									</div>
									<div className="rounded-[8px] border border-white/[0.08] bg-[#07080a] p-2.5">
										<div className="text-[12px] text-[#94a3b8]">手机遮挡与零件数</div>
										<div className="font-mono-num mt-0.5 text-sm font-bold text-[#f8fafc]">
											{selectedResult
												? `${selectedResult.domNodes} 个 · ${selectedResult.collisions} 处挡住`
												: "待测"}
										</div>
									</div>
								</div>
							</div>

							{/* Right: Visual Mode Breakdown Card */}
							<div className="rounded-[8px] border border-white/[0.08] bg-[#07080a] p-3.5">
								<div className="flex items-center justify-between font-mono-num text-[12px] text-[#94a3b8]">
									<span>
										{diagMode === "heatmap"
											? "外观还原检查（像不像原图）"
											: "手机排版与防遮挡检查（ego-lite 实测）"}
									</span>
									<span className={selectedResult?.gate === 0 ? "text-[#f43f5e]" : "text-[#10b981]"}>
										{selectedResult
											? selectedResult.gate === 1
												? "真网页通过"
												: "抓到假图淘汰"
											: "待检查"}
									</span>
								</div>

								{/* Mode-specific metric summary bar */}
								<div className="mt-2.5 grid grid-cols-3 gap-2 rounded-[6px] border border-white/[0.06] bg-[#0c1017] p-2 font-mono-num text-[11.5px]">
									{diagMode === "heatmap" ? (
										<>
											<div>
												<div className="text-[#64748b]">像素还原</div>
												<div className="font-semibold text-[#10b981]">
													{selectedResult ? `${selectedResult.ssimRaw.toFixed(1)}%` : "--"}
												</div>
											</div>
											<div>
												<div className="text-[#64748b]">风格匹配</div>
												<div className="font-semibold text-[#00e5ff]">
													{selectedResult ? `${selectedResult.clipRaw.toFixed(1)}%` : "--"}
												</div>
											</div>
											<div>
												<div className="text-[#64748b]">视觉综合</div>
												<div className="font-semibold text-[#f8fafc]">
													{selectedResult ? `${selectedResult.sVis.toFixed(1)}分` : "--"}
												</div>
											</div>
										</>
									) : (
										<>
											<div>
												<div className="text-[#64748b]">网页零件</div>
												<div className="font-semibold text-[#f8fafc]">
													{selectedResult ? `${selectedResult.domNodes} 个` : "--"}
												</div>
											</div>
											<div>
												<div className="text-[#64748b]">手机撑出</div>
												<div
													className={`font-semibold ${
														selectedResult && selectedResult.overflowPx > 2 ? "text-[#f43f5e]" : "text-[#10b981]"
													}`}
												>
													{selectedResult ? `+${selectedResult.overflowPx}px` : "--"}
												</div>
											</div>
											<div>
												<div className="text-[#64748b]">按钮被挡</div>
												<div
													className={`font-semibold ${
														selectedResult && selectedResult.collisions > 0 ? "text-[#f43f5e]" : "text-[#10b981]"
													}`}
												>
													{selectedResult ? `${selectedResult.collisions} 处` : "--"}
												</div>
											</div>
										</>
									)}
								</div>

								<div className="mt-3 space-y-2">
									{selectedChecks.map((chk) => (
										<div key={chk.key} className="flex items-start justify-between gap-2 text-[12px]">
											<div className="flex items-start gap-2 min-w-0">
												{chk.state === "pass" ? (
													<CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-[#10b981]" aria-hidden="true" />
												) : chk.state === "fail" ? (
													<XCircle className="mt-0.5 size-3.5 shrink-0 text-[#f43f5e]" aria-hidden="true" />
												) : (
													<AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-[#64748b]" aria-hidden="true" />
												)}
												<div className="min-w-0">
													<div className="font-medium text-[#e2e8f0]">{chk.label}</div>
													<div className="font-mono-num text-[11.5px] text-[#94a3b8] break-words">{chk.detail}</div>
												</div>
											</div>
											<span
												className={`font-mono-num shrink-0 rounded px-1.5 py-0.5 text-[11px] font-semibold ${
													chk.state === "pass"
														? "bg-[#10b981]/15 text-[#10b981]"
														: chk.state === "fail"
															? "bg-[#f43f5e]/15 text-[#fda4af]"
															: chk.state === "running"
																? "bg-[#00e5ff]/15 text-[#00e5ff]"
																: "bg-white/[0.05] text-[#64748b]"
												}`}
											>
												{chk.state === "pass"
													? "通过"
													: chk.state === "fail"
														? "淘汰"
														: chk.state === "running"
															? "评测中"
															: "待测"}
											</span>
										</div>
									))}
								</div>
							</div>
						</div>
					</div>

					{/* Right 5 cols: Real-time Validator Audit Log */}
					<div className="flex flex-col overflow-hidden rounded-[10px] border border-white/[0.08] bg-[#040608] lg:col-span-5">
						<div className="flex items-center justify-between border-b border-white/[0.08] bg-[#0b0e14] px-4 py-3">
							<div className="flex items-center gap-2 font-mono-num text-[12px] font-semibold text-[#e2e8f0]">
								<Terminal className="size-3.5 text-[#00e5ff]" aria-hidden="true" />
								<span>Playwright + ego-lite 实时操作记录</span>
							</div>
							<button
								type="button"
								onClick={() => setLogs([])}
								className="font-mono-num text-[12px] text-[#94a3b8] hover:text-[#f8fafc]"
							>
								清空日志
							</button>
						</div>

						<div
							ref={logBoxRef}
							aria-live="polite"
							className="h-[290px] flex-1 space-y-1.5 overflow-y-auto p-4 font-mono-num text-[12px] leading-relaxed"
						>
							{logs.length === 0 ? (
								<div className="text-[#64748b]">日志已清空，点击「一键运行验证者全自动评测」开始记录。</div>
							) : (
								logs.map((item) => (
									<div key={item.id}>
										<span className="mr-2 text-[#64748b]">[{item.timestamp}]</span>
										<span
											className={
												item.level === "ok"
													? "text-[#10b981]"
													: item.level === "err"
														? "text-[#f43f5e]"
														: item.level === "warn"
															? "text-[#f59e0b]"
															: "text-[#38bdf8]"
											}
										>
											{item.message}
										</span>
									</div>
								))
							)}
						</div>
					</div>
				</div>
			</div>
		</section>
	);
}
