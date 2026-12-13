import { BookOpen, Menu, Play, X } from "lucide-react";
import { useEffect, useState } from "react";

interface TensorNavbarProps {
	onRunDemo: () => void;
	onOpenGlossary: () => void;
}

export function TensorNavbar({ onRunDemo, onOpenGlossary }: TensorNavbarProps) {
	const [blockHeight, setBlockHeight] = useState(4892104);
	const [epochRemain, setEpochRemain] = useState(8.4);
	const [mobileOpen, setMobileOpen] = useState(false);

	useEffect(() => {
		const timer = window.setInterval(() => {
			setEpochRemain((prev) => {
				const next = Number((prev - 0.2).toFixed(1));
				if (next <= 0) {
					setBlockHeight((b) => b + 1);
					return 12.0;
				}
				return next;
			});
		}, 200);
		return () => window.clearInterval(timer);
	}, []);

	const progressPct = Math.max(0, Math.min(100, ((12 - epochRemain) / 12) * 100));

	const navLinks = [
		{ href: "#sandbox", label: "验证沙盒" },
		{ href: "#consensus", label: "激励与架构" },
		{ href: "#leaderboard", label: "Metagraph 榜" },
		{ href: "#commercial", label: "商业闭环" },
	];

	return (
		<header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#07080a]/90 backdrop-blur-md">
			<div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
				{/* Left: Brand Mark + Testnet Badge */}
				<div className="flex min-w-0 items-center gap-2 sm:gap-3">
					<a href="#top" className="flex shrink-0 items-center gap-2 text-[#f8fafc] no-underline whitespace-nowrap">
						<span className="grid size-8 shrink-0 place-items-center rounded-[8px] border border-[#00e5ff]/40 bg-[#00e5ff]/10 text-[#00e5ff]">
							<svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
								<rect x="3" y="3" width="18" height="18" rx="3" />
								<path d="M8 9h8M12 9v7" strokeLinecap="round" />
							</svg>
						</span>
						<span className="font-headline whitespace-nowrap text-[15px] font-bold tracking-tight sm:text-base">
							PixelProof
						</span>
					</a>
					<span className="font-mono-num hidden shrink-0 rounded-[6px] border border-white/[0.12] bg-white/[0.04] px-2 py-0.5 text-[12px] text-[#00e5ff] sm:inline-flex">
						Build a Subnet · 数据服务子网
					</span>
				</div>

				{/* Center: Navigation Links */}
				<nav aria-label="主导航" className="hidden items-center gap-6 lg:flex">
					{navLinks.map((item) => (
						<a
							key={item.href}
							href={item.href}
							className="text-[13px] font-medium text-[#94a3b8] transition-colors duration-150 hover:text-[#f8fafc]"
						>
							{item.label}
						</a>
					))}
					<button
						type="button"
						onClick={onOpenGlossary}
						className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#94a3b8] transition-colors duration-150 hover:text-[#00e5ff]"
					>
						<BookOpen className="size-3.5" aria-hidden="true" />
						<span>方案与评委速览</span>
					</button>
				</nav>

				{/* Right: Live 12s Bittensor Block Ticker & CTA */}
				<div className="flex items-center gap-2.5">
					<div
						className="hidden items-center gap-3 rounded-[8px] border border-white/[0.08] bg-[#0d1016] px-3 py-1.5 md:flex"
						title="Bittensor 每 12 秒出块，验证者按 Epoch 汇总权重"
					>
						<span className="inline-flex items-center gap-1.5 text-[12px] font-mono-num text-[#cbd5e1]">
							<span className="size-2 rounded-full bg-[#10b981]" aria-hidden="true" />
							Block #{blockHeight.toLocaleString("en-US")}
						</span>
						<span className="h-3.5 w-px bg-white/10" aria-hidden="true" />
						<div className="flex items-center gap-2">
							<span className="font-mono-num text-[12px] text-[#94a3b8]">
								Epoch 12s: <strong className="text-[#00e5ff]">{epochRemain.toFixed(1)}s</strong>
							</span>
							<span className="h-1.5 w-14 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
								<span
									className="block h-full bg-[#00e5ff] transition-[width] duration-150"
									style={{ width: `${progressPct}%` }}
								/>
							</span>
						</div>
					</div>

					<button
						type="button"
						onClick={onRunDemo}
						className="wb-press inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[8px] border border-[#00e5ff]/50 bg-[#00e5ff]/10 px-2.5 py-1.5 text-[12px] font-semibold text-[#00e5ff] transition-colors duration-150 hover:bg-[#00e5ff]/20 sm:px-3.5 sm:py-2 sm:text-[13px]"
					>
						<Play className="size-3.5 shrink-0" aria-hidden="true" />
						<span className="sm:hidden">运行验证</span>
						<span className="hidden sm:inline">运行双引擎验证</span>
					</button>

					<button
						type="button"
						onClick={() => setMobileOpen((v) => !v)}
						aria-label={mobileOpen ? "关闭导航菜单" : "打开导航菜单"}
						aria-expanded={mobileOpen}
						className="inline-flex size-9 items-center justify-center rounded-[8px] border border-white/[0.1] text-[#cbd5e1] lg:hidden"
					>
						{mobileOpen ? <X className="size-4" /> : <Menu className="size-4" />}
					</button>
				</div>
			</div>

			{/* Mobile Nav Drawer */}
			{mobileOpen ? (
				<div className="border-t border-white/[0.08] bg-[#0a0c10] px-4 py-3 lg:hidden">
					<div className="flex flex-col gap-2">
						{navLinks.map((item) => (
							<a
								key={item.href}
								href={item.href}
								onClick={() => setMobileOpen(false)}
								className="rounded-[6px] px-2.5 py-2 text-[13px] font-medium text-[#cbd5e1] hover:bg-white/[0.05]"
							>
								{item.label}
							</a>
						))}
						<button
							type="button"
							onClick={() => {
								setMobileOpen(false);
								onOpenGlossary();
							}}
							className="flex items-center gap-2 rounded-[6px] px-2.5 py-2 text-left text-[13px] font-medium text-[#00e5ff] hover:bg-white/[0.05]"
						>
							<BookOpen className="size-4" />
							<span>方案与评委速览</span>
						</button>
					</div>
				</div>
			) : null}
		</header>
	);
}
