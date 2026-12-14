import { BookOpen, Menu, Play, X } from "lucide-react";
import { useState } from "react";

interface TensorNavbarProps {
	onRunDemo: () => void;
	onOpenGlossary: () => void;
}

export function TensorNavbar({ onRunDemo, onOpenGlossary }: TensorNavbarProps) {
	const [mobileOpen, setMobileOpen] = useState(false);

	const navLinks = [
		{ href: "#network", label: "测试网" },
		{ href: "#sandbox", label: "验证演示" },
		{ href: "#consensus", label: "激励与架构" },
		{ href: "#leaderboard", label: "模拟榜" },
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
						BUILD A SUBNET · PROTOTYPE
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

				{/* Right: status link and demo CTA */}
				<div className="flex items-center gap-2.5">
					<a href="#network" className="hidden rounded-md border border-white/15 px-2 py-1 font-mono text-xs text-cyan-200 md:inline-flex">TESTNET ↗</a>
					<button
						type="button"
						onClick={onRunDemo}
						className="wb-press inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[8px] border border-[#00e5ff]/50 bg-[#00e5ff]/10 px-2.5 py-1.5 text-[12px] font-semibold text-[#00e5ff] transition-colors duration-150 hover:bg-[#00e5ff]/20 sm:px-3.5 sm:py-2 sm:text-[13px]"
					>
						<Play className="size-3.5 shrink-0" aria-hidden="true" />
						<span className="sm:hidden">运行验证</span>
						<span className="hidden sm:inline">运行验证演示</span>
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
