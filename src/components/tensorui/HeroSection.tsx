import { ArrowUpRight, BookOpen, CheckCircle2, MoveHorizontal, Play, ShieldCheck, Sparkles } from "lucide-react";
import { useCallback, useRef, useState } from "react";

interface HeroSectionProps {
	onLaunchSandbox: () => void;
	onOpenGlossary: () => void;
}

export function HeroSection({ onLaunchSandbox, onOpenGlossary }: HeroSectionProps) {
	const [splitPct, setSplitPct] = useState(52);
	const stageRef = useRef<HTMLDivElement>(null);
	const draggingRef = useRef(false);

	const updateSplitFromClientX = useCallback((clientX: number) => {
		const el = stageRef.current;
		if (!el) return;
		const rect = el.getBoundingClientRect();
		const pct = ((clientX - rect.left) / Math.max(1, rect.width)) * 100;
		setSplitPct(Math.round(Math.max(14, Math.min(86, pct))));
	}, []);

	return (
		<section id="top" className="border-b border-white/[0.08] py-12 sm:py-16 lg:flex lg:min-h-[calc(100svh-64px)] lg:items-center lg:py-12">
			<div className="mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
				{/* Left 5 cols: Value Proposition & Plain-Language Explanation */}
				<div className="pp-enter flex flex-col items-start lg:col-span-5">
					<span className="inline-flex items-center gap-2 rounded-full border border-[#00e5ff]/30 bg-[#00e5ff]/10 px-3 py-1 text-[12px] font-medium text-[#00e5ff]">
						<Sparkles className="size-3.5" aria-hidden="true" />
						Proof of Intelligence: AI Ideathon · 赛道一 构建子网（Build a Subnet）
					</span>

					<h1 className="font-headline mt-5 text-[clamp(2rem,3.4vw,3.15rem)] font-bold leading-[1.12] text-[#f8fafc]">
						面向 AI 大厂与企业的“设计稿 → 零 Bug 前端”可验证数据子网
					</h1>

					<p className="mt-4 text-[15px] leading-relaxed text-[#94a3b8]">
						Cursor、v0 与大模型厂商急需可衡量、可验证的“设计稿 → 零 Bug 前端代码”评测集与 RLHF 数据。PixelProof 基于{" "}
						<strong className="font-semibold text-[#e2e8f0]">Bittensor 开放竞争网络</strong>，由全球贡献者（Miner）竞速交付代码，验证者（Validator）以{" "}
						<span className="font-mono-num text-[#00e5ff]">Playwright + Agent 原生 ego-lite 协议</span> 12 秒完成客观评分与链上激励分配，同时向企业开放高还原生成 API。
					</p>

					{/* 3-Column Monospace KPI Strip */}
					<div className="mt-7 grid w-full grid-cols-3 divide-x divide-white/[0.08] rounded-[10px] border border-white/[0.08] bg-[#0d1016]">
						<div className="px-2.5 py-3 sm:px-4 sm:py-3.5">
							<div className="font-mono-num text-xl font-bold text-[#00e5ff] sm:text-2xl">&lt; 12s</div>
							<div className="mt-1 text-[11px] text-[#94a3b8] sm:text-[12px]">双引擎自动出分</div>
						</div>
						<div className="px-2.5 py-3 sm:px-4 sm:py-3.5">
							<div className="font-mono-num text-xl font-bold text-[#10b981] sm:text-2xl">99.2%</div>
							<div className="mt-1 text-[11px] text-[#94a3b8] sm:text-[12px]">Top Miner 还原度</div>
						</div>
						<div className="px-2.5 py-3 sm:px-4 sm:py-3.5">
							<div className="font-mono-num text-xl font-bold text-[#f8fafc] sm:text-2xl">148万+</div>
							<div className="mt-1 text-[11px] text-[#94a3b8] sm:text-[12px]">可验证 RLHF 样本</div>
						</div>
					</div>

					{/* Dual CTAs */}
					<div className="mt-7 flex flex-wrap items-center gap-3">
						<button
							type="button"
							onClick={onLaunchSandbox}
							className="wb-press inline-flex items-center gap-2 rounded-[8px] bg-[#00e5ff] px-5 py-2.5 text-[14px] font-semibold text-[#041216] transition-colors duration-150 hover:bg-[#38efff]"
						>
							<Play className="size-4 fill-current" aria-hidden="true" />
							<span>启动实时验证沙盒</span>
						</button>

						<button
							type="button"
							onClick={onOpenGlossary}
							className="wb-press inline-flex items-center gap-2 rounded-[8px] border border-white/[0.16] bg-[#0d1016] px-4 py-2.5 text-[14px] font-medium text-[#e2e8f0] transition-colors duration-150 hover:border-white/30 hover:bg-white/[0.06]"
						>
							<BookOpen className="size-4 text-[#00e5ff]" aria-hidden="true" />
							<span>评委速览 &amp; 核心关键词</span>
							<ArrowUpRight className="size-3.5 text-[#94a3b8]" aria-hidden="true" />
						</button>
					</div>
				</div>

				{/* Right 7 cols: Interactive Draggable Split-Screen Laser Comparator */}
				<div className="pp-enter lg:col-span-7" style={{ animationDelay: "60ms" }}>
					<div className="overflow-hidden rounded-[12px] border border-white/[0.1] bg-[#0d1016]">
						{/* Comparator Top Chrome */}
						<div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0a0c10] px-4 py-2.5">
							<div className="flex items-center gap-2">
								<span className="font-mono-num text-[12px] text-[#94a3b8]">用例:</span>
								<span className="font-mono-num text-[12px] font-semibold text-[#f8fafc]">
									金融 Onboarding / KYC 设计稿
								</span>
							</div>
							<div className="flex items-center gap-2 text-[12px] text-[#94a3b8]">
								<MoveHorizontal className="size-3.5 text-[#00e5ff]" aria-hidden="true" />
								<span>左右拖动扫描线对比</span>
								<span className="font-mono-num rounded bg-white/[0.06] px-1.5 py-0.5 text-[#00e5ff]">
									{splitPct}%
								</span>
							</div>
						</div>

						{/* Split-Screen Stage */}
						<div
							ref={stageRef}
							onPointerDown={(e) => {
								draggingRef.current = true;
								(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
								updateSplitFromClientX(e.clientX);
							}}
							onPointerMove={(e) => {
								if (!draggingRef.current) return;
								updateSplitFromClientX(e.clientX);
							}}
							onPointerUp={() => {
								draggingRef.current = false;
							}}
							className="relative h-[370px] select-none overflow-hidden bg-[#07080a] cursor-ew-resize sm:h-[395px]"
						>
							{/* Right Base Layer: Live Miner Generated UI */}
							<div className="absolute inset-0 flex items-center justify-center p-3 sm:p-8">
								<div className="w-full max-w-[440px] rounded-[12px] border border-white/[0.12] bg-[#111622] p-3.5 sm:p-5">
									<div className="flex items-center justify-between gap-2">
										<div className="min-w-0">
											<span className="text-[12px] font-medium text-[#10b981]">Miner UID #14 · 实时渲染页面</span>
											<h2 className="font-headline mt-0.5 truncate text-base font-bold text-[#f8fafc] sm:text-lg">
												NovaVault 金融开户页
											</h2>
										</div>
										<span className="font-mono-num shrink-0 whitespace-nowrap rounded-full border border-[#10b981]/40 bg-[#10b981]/10 px-2.5 py-1 text-[11.5px] font-semibold text-[#10b981] sm:text-[12px]">
											APY 4.85%
										</span>
									</div>

									<div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3">
										<div className="rounded-[8px] border border-white/[0.08] bg-[#0a0e16] p-2.5 sm:p-3">
											<div className="text-[11.5px] text-[#94a3b8] sm:text-[12px]">WCAG 2.1 AA</div>
											<div className="font-mono-num mt-1 flex items-center gap-1.5 text-[13px] font-semibold text-[#f8fafc] sm:text-sm">
												<ShieldCheck className="size-4 shrink-0 text-[#10b981]" aria-hidden="true" />
												<span>12.4:1 通过</span>
											</div>
										</div>
										<div className="rounded-[8px] border border-white/[0.08] bg-[#0a0e16] p-2.5 sm:p-3">
											<div className="text-[11.5px] text-[#94a3b8] sm:text-[12px]">RLHF 样本库</div>
											<div className="font-mono-num mt-1 text-[13px] font-semibold text-[#00e5ff] sm:text-sm">
												#1482910
											</div>
										</div>
									</div>

									<div className="mt-4 rounded-[8px] border border-white/[0.08] bg-[#0a0e16] p-2.5 text-[12px] text-[#cbd5e1] sm:p-3">
										<div className="flex items-center justify-between gap-2">
											<span className="truncate">TC-01 异常拦截</span>
											<span className="font-mono-num shrink-0 text-[#10b981]">138****8000 · PASS</span>
										</div>
										<div className="mt-2 flex items-center justify-between gap-2 text-[#94a3b8]">
											<span className="inline-flex items-center gap-1.5 truncate">
												<CheckCircle2 className="size-3.5 shrink-0 text-[#10b981]" aria-hidden="true" />
												<span>无 Dark Pattern</span>
											</span>
											<span className="font-mono-num shrink-0 text-[#10b981]">0 碰撞</span>
										</div>
									</div>

									<div className="mt-4 flex items-center justify-between gap-3">
										<span className="font-mono-num text-[12px] text-[#94a3b8]">Miner UID #14 · 头部贡献者</span>
										<span className="shrink-0 rounded-[7px] bg-[#00e5ff] px-3.5 py-2 text-[12px] font-bold text-[#041216] sm:px-4">
											确认并提交开户
										</span>
									</div>
								</div>
							</div>

							{/* Left Clipped Layer: Original Figma Design Blueprint */}
							<div
								className="absolute inset-0 flex items-center justify-center bg-[#090c12] p-3 sm:p-8"
								style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
							>
								<div className="relative w-full max-w-[440px] rounded-[12px] border border-dashed border-[#00e5ff]/60 bg-[#0b1019] p-3.5 sm:p-5">
									<div className="flex items-center justify-between gap-2">
										<div className="min-w-0">
											<span className="font-mono-num text-[12px] text-[#00e5ff]">Figma Design Spec（原始设计稿）</span>
											<div className="font-headline mt-0.5 truncate text-base font-bold text-[#e2e8f0] sm:text-lg">
												NovaVault 金融开户页
											</div>
										</div>
										<span className="font-mono-num shrink-0 whitespace-nowrap rounded-full border border-dashed border-[#00e5ff]/60 px-2.5 py-1 text-[11.5px] text-[#00e5ff] sm:text-[12px]">
											APY 4.85%
										</span>
									</div>

									<div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3">
										<div className="rounded-[8px] border border-dashed border-white/25 p-2.5 sm:p-3">
											<div className="font-mono-num text-[11.5px] text-[#94a3b8] sm:text-[12px]">规范: 对比度</div>
											<div className="font-mono-num mt-1 text-[13px] text-[#00e5ff] sm:text-sm">WCAG ≥ 4.5:1</div>
										</div>
										<div className="rounded-[8px] border border-dashed border-white/25 p-2.5 sm:p-3">
											<div className="font-mono-num text-[11.5px] text-[#94a3b8] sm:text-[12px]">规范: 动态参数</div>
											<div className="font-mono-num mt-1 text-[13px] text-[#cbd5e1] sm:text-sm">TC-05 防贴图</div>
										</div>
									</div>

									<div className="mt-4 rounded-[8px] border border-dashed border-white/25 p-2.5 text-[12px] text-[#94a3b8] sm:p-3">
										<div className="flex items-center justify-between gap-2">
											<span className="truncate">规则: 异常输入拦截</span>
											<span className="font-mono-num shrink-0 text-[#00e5ff]">Gap 12px</span>
										</div>
										<div className="mt-2 flex items-center justify-between gap-2 font-mono-num text-[12px]">
											<span className="truncate">适配: 390px 零溢出</span>
											<span className="shrink-0 text-[#00e5ff]">Pad 20px</span>
										</div>
									</div>

									<div className="mt-4 flex items-center justify-between gap-3">
										<span className="font-mono-num text-[12px] text-[#64748b]">Design Spec #01</span>
										<span className="shrink-0 rounded-[7px] border border-dashed border-[#00e5ff] px-3.5 py-2 text-[12px] font-semibold text-[#00e5ff] sm:px-4">
											确认并提交开户
										</span>
									</div>
								</div>
							</div>

							{/* Glowing Cyan Laser Scanline */}
							<div
								className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-[#00e5ff]"
								style={{
									left: `${splitPct}%`,
									boxShadow: "0 0 18px rgba(0, 229, 255, 0.85)",
								}}
							>
								<div className="absolute top-1/2 -left-3.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-full border border-[#00e5ff] bg-[#07080a] text-[#00e5ff]">
									<MoveHorizontal className="size-3.5" aria-hidden="true" />
								</div>
							</div>

							{/* Floating Telemetry HUD */}
							<div className="pointer-events-none absolute bottom-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full border border-white/[0.14] bg-[#07080a]/95 px-4 py-1.5 font-mono-num text-[12px] text-[#e2e8f0]">
								SSIM <strong className="text-[#10b981]">98.7%</strong>
								<span className="mx-2 text-white/20">|</span>
								Console Errors: <strong className="text-[#10b981]">0</strong>
								<span className="mx-2 text-white/20">|</span>
								Score: <strong className="text-[#00e5ff]">96.4</strong>
							</div>
						</div>

						{/* Accessible Range Slider Bar */}
						<div className="flex items-center gap-3 border-t border-white/[0.08] bg-[#0a0c10] px-4 py-2">
							<label htmlFor="hero-laser-slider" className="font-mono-num text-[12px] text-[#94a3b8]">
								扫描对比
							</label>
							<input
								id="hero-laser-slider"
								type="range"
								min={14}
								max={86}
								value={splitPct}
								onChange={(e) => setSplitPct(Number(e.target.value))}
								className="h-1.5 flex-1 cursor-pointer accent-[#00e5ff]"
							/>
							<span className="font-mono-num text-[12px] text-[#cbd5e1]">Design Spec ↔ Miner 渲染</span>
						</div>
					</div>
				</div>
			</div>
		</section>
	);
}
