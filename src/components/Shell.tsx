import {
	Bot,
	ChevronLeft,
	ChevronRight,
	ChevronsUpDown,
	Layers,
	LayoutDashboard,
	LogOut,
	Menu,
	Moon,
	RotateCw,
	Search,
	Settings,
	SlidersHorizontal,
	Sparkles,
	Sun,
	X,
} from "lucide-react";
import { LayoutGroup, m } from "motion/react";
import { Suspense, lazy, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { BRAND_CONFIG, NAV_GROUPS, NAV_ITEMS, TERMINOLOGY, type NavItemConfig } from "../config/brand";
import { useStore } from "../data/store";
import { cx, num } from "../lib/format";
import { SPRING_TAB, T_FAST } from "../lib/motion";
import { prefetchRoute } from "../lib/routePreload";
import { CommandPalette } from "./CommandPalette";
import { TopLoadingBar } from "./MotionPrimitives";
import { useDialogController } from "./ui";

const LazyAgentDrawer = lazy(() =>
	import("./agent/AgentCopilot").then((mod) => ({ default: mod.AgentCopilot })),
);

const NAV_ICONS: Record<NavItemConfig["icon"], typeof LayoutDashboard> = {
	LayoutDashboard,
	Layers,
	SlidersHorizontal,
	Sparkles,
	Settings,
};

function BrandMark() {
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox="0 0 24 24"
			fill="none"
			aria-hidden="true"
			className="size-5 shrink-0 text-primary"
		>
			<rect x="2" y="2" width="20" height="20" rx="5" stroke="currentColor" strokeWidth="1.8" />
			<path d="M6.5 8.5h11M6.5 12.25h6.5M6.5 16h8.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
			<circle cx="16.75" cy="12.25" r="1.5" fill="currentColor" />
		</svg>
	);
}

export function Shell({ children }: { children: ReactNode }) {
	const {
		user,
		logout,
		groups,
		entityCount,
		dataDate,
		setDataDate,
		dataDates,
		canSeeAll,
		reload,
		loading,
		refreshing,
		alertStats,
		resolvedTheme,
		toggleTheme,
	} = useStore();
	const navigate = useNavigate();
	const location = useLocation();
	const [paletteOpen, setPaletteOpen] = useState(false);
	const [agentOpen, setAgentOpen] = useState(false);
	const [agentMounted, setAgentMounted] = useState(false);
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const [userMenuOpen, setUserMenuOpen] = useState(false);
	const mobileDrawerRef = useRef<HTMLDialogElement>(null);
	const userTriggerRef = useRef<HTMLButtonElement>(null);
	const userMenuRef = useRef<HTMLDivElement>(null);
	const mainRef = useRef<HTMLElement>(null);

	const mobileDrawerRendered = useDialogController(mobileDrawerRef, mobileMenuOpen, () => setMobileMenuOpen(false));

	const isCopilotRoute = location.pathname.startsWith("/copilot");

	useEffect(() => {
		setMobileMenuOpen(false);
		if (isCopilotRoute) setAgentOpen(false);
		mainRef.current?.scrollTo({ top: 0 });
	}, [location.pathname, isCopilotRoute]);

	useEffect(() => {
		if (agentOpen) setAgentMounted(true);
	}, [agentOpen]);

	const dataDateIdx = dataDates.indexOf(dataDate);
	const canStepOlder = dataDateIdx >= 0 && dataDateIdx < dataDates.length - 1;
	const canStepNewer = dataDateIdx > 0;

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
				e.preventDefault();
				setPaletteOpen((v) => !v);
				return;
			}
			if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "j") {
				e.preventDefault();
				if (isCopilotRoute) {
					const input = document.querySelector<HTMLTextAreaElement>('[data-testid="agent-composer-input"]');
					input?.focus();
				} else {
					setAgentOpen((v) => !v);
				}
				return;
			}
			if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing) {
				const target = e.target as HTMLElement | null;
				const tag = target?.tagName ?? "";
				if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) return;
				if (paletteOpen || agentOpen || mobileMenuOpen || document.querySelector("dialog[open]")) return;
				if (e.key === "[" && canStepOlder) {
					e.preventDefault();
					void setDataDate(dataDates[dataDateIdx + 1]);
				} else if (e.key === "]" && canStepNewer) {
					e.preventDefault();
					void setDataDate(dataDates[dataDateIdx - 1]);
				}
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [isCopilotRoute, paletteOpen, agentOpen, mobileMenuOpen, canStepOlder, canStepNewer, dataDates, dataDateIdx, setDataDate]);

	useEffect(() => {
		const menu = userMenuRef.current;
		if (!menu) return;
		const onToggle = (e: Event) => {
			const nextOpen = (e as ToggleEvent).newState === "open";
			setUserMenuOpen(nextOpen);
			if (nextOpen && !CSS.supports("position-area", "block-end")) {
				const btn = userTriggerRef.current;
				if (!btn) return;
				const rect = btn.getBoundingClientRect();
				const width = menu.offsetWidth || 256;
				menu.style.top = `${Math.round(rect.bottom + 6)}px`;
				menu.style.left = `${Math.max(12, Math.min(rect.right - width, window.innerWidth - width - 12))}px`;
			}
		};
		menu.addEventListener("toggle", onToggle);
		return () => menu.removeEventListener("toggle", onToggle);
	}, []);

	const closeUserMenu = () => {
		const menu = userMenuRef.current;
		if (!menu) return;
		try {
			if (menu.matches(":popover-open")) menu.hidePopover();
		} catch {
			/* ignore popover errors */
		}
	};

	const scopeLabel = canSeeAll ? `全部分组 · ${groups.length} 组` : (groups[0]?.group_name ?? "授权分组");
	const roleLabel = user?.role === "admin" ? "系统管理员" : user?.role === "manager" ? "业务主管" : "一线专员";

	if (!user) return null;

	return (
		<div className="flex h-full flex-col bg-surface text-ink">
			<a
				href="#main-content"
				className="visually-hidden fixed top-2 left-2 z-50 rounded-[5px] bg-primary px-3 py-1.5 text-sm font-medium text-primary-ink"
			>
				跳到主内容
			</a>

			<div className="wb-masthead-wrap">
				<header className="wb-masthead flex h-[52px] w-full items-center justify-between gap-2 border-b border-rule bg-rail/95 px-2.5 backdrop-blur-[6px] sm:px-4 xl:px-6 2xl:px-8">
					<div className="flex h-full min-w-0 flex-1 items-center gap-1.5 sm:gap-2 xl:gap-4">
						<button
							type="button"
							aria-label="打开导航菜单"
							onClick={() => setMobileMenuOpen(true)}
							className="wb-press inline-flex min-h-8 min-w-8 shrink-0 items-center justify-center rounded-[5px] text-ink hover:bg-raised lg:hidden"
						>
							<Menu className="size-4" />
						</button>

						<NavLink
							to="/"
							className="inline-flex shrink-0 items-center gap-1.5 rounded-[4px] py-1 pr-1 text-ink transition-opacity hover:opacity-85 sm:gap-2 xl:pr-2"
						>
							<BrandMark />
							<span className="text-[1.0625rem] leading-none font-semibold tracking-[-0.03em]">
								{BRAND_CONFIG.shortName}
							</span>
						</NavLink>

						<LayoutGroup id="desktop-top-nav">
							<nav
								aria-label="主导航"
								className="hidden h-full min-w-0 flex-1 items-center overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex xl:gap-0.5"
							>
								{NAV_ITEMS.map((item) => (
									<NavLink
										key={item.to}
										to={item.to}
										end={item.end}
										onMouseEnter={() => prefetchRoute(item.to)}
										onFocus={() => prefetchRoute(item.to)}
										className={({ isActive }) =>
											cx(
												"relative flex h-full shrink-0 items-center gap-1 px-1.5 text-xs whitespace-nowrap transition-colors duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] xl:gap-1.5 xl:px-2.5 xl:text-sm 2xl:px-3.5",
												isActive ? "font-semibold text-ink" : "text-muted hover:text-ink",
											)
										}
									>
										{({ isActive }) => (
											<>
												<span>{item.label}</span>
												{item.to === "/" && alertStats.open > 0 ? (
													<span className="tnum text-xs font-semibold text-negative xl:text-sm">
														{num(alertStats.open)}
													</span>
												) : null}
												{isActive ? (
													<m.span
														layoutId="desktop-top-nav-active"
														transition={SPRING_TAB}
														aria-hidden="true"
														className="pointer-events-none absolute inset-x-2 bottom-0 h-[2px] border-b-2 border-primary bg-primary"
													/>
												) : null}
											</>
										)}
									</NavLink>
								))}
							</nav>
						</LayoutGroup>
					</div>

					<div className="flex shrink-0 items-center gap-1 sm:gap-1.5 md:gap-2">
						{dataDates.length > 0 ? (
							<div className="flex items-center gap-0.5">
								<button
									type="button"
									aria-label="上一数据日"
									title="上一数据日 ([)"
									disabled={!canStepOlder}
									onClick={() => canStepOlder && void setDataDate(dataDates[dataDateIdx + 1])}
									className="wb-press hidden min-h-8 w-6 items-center justify-center rounded-[5px] border border-rule bg-panel text-quiet transition-colors hover:border-quiet hover:text-ink disabled:pointer-events-none disabled:opacity-40 md:inline-flex"
								>
									<ChevronLeft className="size-3.5" aria-hidden="true" />
								</button>
								<select
									aria-label="切换基准数据日"
									value={dataDate}
									onChange={(e) => setDataDate(e.target.value)}
									className="tnum min-h-8 max-w-[108px] cursor-pointer truncate rounded-[5px] border border-rule bg-panel px-1.5 text-xs font-medium text-ink outline-none transition-colors hover:border-quiet focus:border-primary sm:max-w-none sm:px-2 sm:text-sm"
								>
									{dataDates.map((d) => (
										<option key={d} value={d}>
											{d}
										</option>
									))}
								</select>
								<button
									type="button"
									aria-label="下一数据日"
									title="下一数据日 (])"
									disabled={!canStepNewer}
									onClick={() => canStepNewer && void setDataDate(dataDates[dataDateIdx - 1])}
									className="wb-press hidden min-h-8 w-6 items-center justify-center rounded-[5px] border border-rule bg-panel text-quiet transition-colors hover:border-quiet hover:text-ink disabled:pointer-events-none disabled:opacity-40 md:inline-flex"
								>
									<ChevronRight className="size-3.5" aria-hidden="true" />
								</button>
							</div>
						) : (
							<span className="tnum hidden text-sm text-quiet sm:inline">{dataDate}</span>
						)}

						<button
							type="button"
							aria-label={`${TERMINOLOGY.copilotLabel} (Ctrl+J)`}
							title={`${TERMINOLOGY.copilotLabel} (Ctrl+J)`}
							onClick={() => {
								if (isCopilotRoute) {
									document.querySelector<HTMLTextAreaElement>('[data-testid="agent-composer-input"]')?.focus();
								} else {
									setAgentOpen(true);
								}
							}}
							className="wb-press inline-flex min-h-8 items-center gap-1.5 rounded-[5px] border border-rule bg-panel px-2 text-sm text-ink transition-colors duration-[var(--dur-fast)] hover:border-primary hover:bg-primary-soft/50 sm:px-2.5"
						>
							<Bot className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
							<span className="hidden whitespace-nowrap sm:inline lg:hidden 2xl:inline">{TERMINOLOGY.copilotLabel}</span>
							<span className="tnum hidden text-xs whitespace-nowrap text-quiet 2xl:inline">Ctrl J</span>
						</button>

						<button
							type="button"
							aria-label="全局快速跳转 (Ctrl+K)"
							title="快速跳转 (Ctrl+K)"
							onClick={() => setPaletteOpen(true)}
							className="wb-press inline-flex min-h-8 items-center gap-1.5 rounded-[5px] border border-rule bg-panel px-2 text-sm text-muted transition-colors duration-[var(--dur-fast)] hover:border-quiet hover:text-ink sm:px-2.5"
						>
							<Search className="size-3.5 shrink-0" aria-hidden="true" />
							<span className="hidden whitespace-nowrap 2xl:inline">速查</span>
							<span className="tnum hidden text-xs whitespace-nowrap text-quiet 2xl:inline">Ctrl K</span>
						</button>

						<button
							type="button"
							aria-label={resolvedTheme === "night" ? "切换到浅色主题" : "切换到深色主题"}
							title={resolvedTheme === "night" ? "切换到浅色主题" : "切换到深色主题"}
							onClick={toggleTheme}
							className="wb-press hidden min-h-8 min-w-8 items-center justify-center rounded-[5px] border border-rule bg-panel text-muted transition-colors duration-[var(--dur-fast)] hover:border-quiet hover:text-ink xl:inline-flex"
						>
							{resolvedTheme === "night" ? (
								<Sun className="size-3.5 text-warn" aria-hidden="true" />
							) : (
								<Moon className="size-3.5 text-primary" aria-hidden="true" />
							)}
						</button>

						<button
							ref={userTriggerRef}
							type="button"
							popoverTarget="wb-user-menu"
							aria-haspopup="menu"
							aria-expanded={userMenuOpen}
							aria-label="账号与外观设置菜单"
							style={{ anchorName: "--wb-user-trigger" } as CSSProperties}
							className="wb-press inline-flex min-h-8 items-center gap-1 rounded-[5px] border border-rule bg-panel px-1.5 py-1 text-sm text-ink transition-colors duration-[var(--dur-fast)] hover:border-quiet sm:gap-2 sm:px-2"
						>
							<span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-semibold text-primary">
								{user.name.slice(0, 1)}
							</span>
							<span className="hidden max-w-[72px] truncate font-medium sm:inline 2xl:max-w-[84px]">{user.name}</span>
							<ChevronsUpDown className="size-3.5 shrink-0 text-quiet" aria-hidden="true" />
						</button>
					</div>
				</header>
				<TopLoadingBar active={loading || refreshing} className="absolute inset-x-0 bottom-0 z-30" />
			</div>

			<div
				ref={userMenuRef}
				id="wb-user-menu"
				popover="auto"
				role="menu"
				aria-label="账号与外观"
				style={{ positionAnchor: "--wb-user-trigger" } as CSSProperties}
				className="wb-popover-menu w-[264px] rounded-[8px] border border-rule bg-panel p-2 text-ink shadow-[0_16px_44px_color-mix(in_oklab,var(--color-ink)_16%,transparent)]"
			>
				<div className="border-b border-rule-soft px-2.5 py-2">
					<div className="flex items-center justify-between gap-2">
						<span className="truncate text-body font-semibold text-ink">{user.name}</span>
						<span className="shrink-0 text-sm text-quiet">{roleLabel}</span>
					</div>
					<div className="mt-1 truncate text-sm text-quiet">
						{scopeLabel} · {entityCount} 个节点
					</div>
				</div>

				<div className="mt-1.5 flex flex-col gap-0.5">
					<button
						type="button"
						role="menuitem"
						disabled={loading}
						onClick={() => {
							void reload();
							closeUserMenu();
						}}
						className="flex min-h-8 w-full items-center gap-2.5 rounded-[5px] px-2.5 text-left text-sm text-muted transition-colors hover:bg-raised hover:text-ink disabled:opacity-50"
					>
						<RotateCw className={cx("size-3.5 shrink-0", loading && "animate-spin")} strokeWidth={1.7} aria-hidden="true" />
						<span>重新拉取数据</span>
					</button>

					<button
						type="button"
						role="menuitem"
						onClick={() => {
							toggleTheme();
							closeUserMenu();
						}}
						className="flex min-h-8 w-full items-center justify-between gap-2 rounded-[5px] px-2.5 text-left text-sm text-muted transition-colors hover:bg-raised hover:text-ink"
					>
						<span className="flex items-center gap-2.5">
							{resolvedTheme === "night" ? (
								<Sun className="size-3.5 shrink-0 text-warn" aria-hidden="true" />
							) : (
								<Moon className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
							)}
							<span>{resolvedTheme === "night" ? "切换到浅色" : "切换到深色"}</span>
						</span>
					</button>

					<button
						type="button"
						role="menuitem"
						onClick={() => {
							closeUserMenu();
							navigate("/settings");
						}}
						className="flex min-h-8 w-full items-center gap-2.5 rounded-[5px] px-2.5 text-left text-sm text-muted transition-colors hover:bg-raised hover:text-ink"
					>
						<Settings className="size-3.5 shrink-0" strokeWidth={1.7} aria-hidden="true" />
						<span>系统设置与外观配色</span>
					</button>

					<div className="my-1 border-t border-rule-soft" role="separator" />

					<button
						type="button"
						role="menuitem"
						onClick={() => {
							closeUserMenu();
							logout();
							navigate("/login");
						}}
						className="flex min-h-8 w-full items-center gap-2.5 rounded-[5px] px-2.5 text-left text-sm text-negative transition-colors hover:bg-negative-soft"
					>
						<LogOut className="size-3.5 shrink-0" strokeWidth={1.7} aria-hidden="true" />
						<span>退出登录</span>
					</button>
				</div>
			</div>

			<dialog
				ref={mobileDrawerRef}
				{...({ closedby: "any" } as Record<string, string>)}
				aria-label="导航菜单"
				className="wb-drawer-left m-0 mr-auto h-dvh w-[min(82vw,288px)] overflow-hidden border-y-0 border-r border-l-0 border-rule bg-rail p-0 text-ink shadow-[16px_0_48px_color-mix(in_oklab,var(--color-ink)_18%,transparent)]"
			>
				{mobileDrawerRendered ? (
					<div className="flex h-full flex-col px-4 pt-4 pb-4">
						<div className="flex items-center justify-between px-1">
							<span className="inline-flex items-center gap-2">
								<BrandMark />
								<span className="text-[1.0625rem] leading-none font-semibold tracking-[-0.03em] text-ink">
									{BRAND_CONFIG.shortName}
								</span>
							</span>
							<button
								type="button"
								autoFocus
								aria-label="关闭导航菜单"
								onClick={() => setMobileMenuOpen(false)}
								className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-[5px] text-quiet transition-[color,background-color,transform] duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] hover:bg-raised hover:text-ink active:scale-[0.92] motion-reduce:active:scale-100"
							>
								<X className="size-4" />
							</button>
						</div>

						<div className="mt-4 border-y border-rule-soft px-1 py-2.5 text-sm">
							<div className="font-medium text-ink">{BRAND_CONFIG.name}</div>
							<div className="mt-0.5 text-quiet">
								{scopeLabel} · {entityCount} 个节点
							</div>
						</div>

						<div className="flex-1 overflow-auto">
							<LayoutGroup id="mobile-nav">
								<nav aria-label="移动端主导航" className="mt-4 flex flex-col gap-5">
									{NAV_GROUPS.map((g) => (
										<div key={g.group} className="flex flex-col gap-0.5">
											<div className="mb-1 px-2 text-sm font-medium text-quiet">{g.group}</div>
											{g.items.map((item) => {
												const Icon = NAV_ICONS[item.icon];
												return (
													<NavLink
														key={item.to}
														to={item.to}
														end={item.end}
														onClick={() => setMobileMenuOpen(false)}
														className={({ isActive }) =>
															cx(
																"relative flex min-h-9 items-center gap-2.5 rounded-[5px] px-2.5 py-1.5 text-body transition-colors duration-[var(--dur-fast)]",
																isActive ? "bg-selected font-semibold text-ink" : "text-muted hover:bg-raised hover:text-ink",
															)
														}
													>
														<Icon className="size-4 shrink-0" strokeWidth={1.7} aria-hidden="true" />
														<span className="truncate">{item.label}</span>
														{item.to === "/" && alertStats.open > 0 ? (
															<span className="tnum ml-auto text-sm font-semibold text-negative">
																{num(alertStats.open)}
															</span>
														) : null}
													</NavLink>
												);
											})}
										</div>
									))}
								</nav>
							</LayoutGroup>
						</div>

						<div className="mt-4 flex flex-col gap-2 border-t border-rule pt-3">
							<button
								type="button"
								onClick={toggleTheme}
								className="flex min-h-8 w-full items-center justify-between rounded-[5px] px-2 text-sm text-muted hover:bg-raised hover:text-ink"
							>
								<span className="flex items-center gap-2">
									{resolvedTheme === "night" ? (
										<Sun className="size-3.5 text-warn" aria-hidden="true" />
									) : (
										<Moon className="size-3.5 text-primary" aria-hidden="true" />
									)}
									<span>{resolvedTheme === "night" ? "浅色" : "深色"}</span>
								</span>
								<span className="text-sm text-quiet">切换</span>
							</button>
							<div className="flex items-center gap-2.5 px-1 pt-1">
								<span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary-soft text-sm font-semibold text-primary">
									{user.name.slice(0, 1)}
								</span>
								<span className="min-w-0 flex-1">
									<span className="block truncate text-body leading-5 font-medium text-ink">{user.name}</span>
									<span className="block truncate text-sm leading-4 text-quiet">{roleLabel}</span>
								</span>
								<button
									type="button"
									aria-label="退出登录"
									onClick={() => {
										logout();
										navigate("/login");
									}}
									className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-[5px] text-quiet hover:bg-negative-soft hover:text-negative"
								>
									<LogOut className="size-3.5" strokeWidth={1.7} />
								</button>
							</div>
						</div>
					</div>
				) : null}
			</dialog>

			<main
				id="main-content"
				ref={mainRef}
				tabIndex={-1}
				className={
					isCopilotRoute
						? "min-h-0 min-w-0 flex-1 overflow-hidden outline-none"
						: "wb-scroll-stable min-w-0 flex-1 overflow-auto outline-none"
				}
			>
				{isCopilotRoute ? (
					children
				) : (
					<div className="mx-auto min-h-full w-full max-w-[1560px] px-4 py-5 md:px-7 md:py-6 lg:px-10">
						<m.div key={location.pathname} initial={{ opacity: 0.92, y: 2 }} animate={{ opacity: 1, y: 0 }} transition={T_FAST}>
							{children}
						</m.div>
					</div>
				)}
			</main>

			<CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
			{agentMounted ? (
				<Suspense fallback={null}>
					<LazyAgentDrawer open={agentOpen} onClose={() => setAgentOpen(false)} />
				</Suspense>
			) : null}
		</div>
	);
}

export function PageHead({
	title,
	meta,
	children,
}: {
	title: string;
	meta?: ReactNode;
	children?: ReactNode;
}) {
	return (
		<div className="flex flex-wrap items-end justify-between gap-4">
			<div className="min-w-0">
				<h1 className="m-0 text-page leading-[1.15] font-semibold tracking-[-0.025em] text-ink md:text-[1.75rem]">
					{title}
				</h1>
				{meta ? (
					<div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted">
						{meta}
					</div>
				) : null}
			</div>
			{children}
		</div>
	);
}
