import { ArrowRight, Compass, FolderKanban, Hash, Moon, RefreshCw, Search, Sun } from "lucide-react";
import { LayoutGroup, m } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { TERMINOLOGY } from "../config/brand";
import { useStore } from "../data/store";
import { cx } from "../lib/format";
import { SPRING_TAB } from "../lib/motion";
import { useDialogController } from "./ui";

interface PaletteItem {
	id: string;
	group: "节点直达" | "快捷操作" | "页面" | "业务分组";
	title: string;
	sub?: string;
	meta?: string;
	to?: string;
	onSelect?: () => void;
}

const PAGES: Array<{ title: string; sub: string; to: string; keywords: string }> = [
	{ title: "总览", sub: "核心指标 · 业务分组汇总 · 待处理异常", to: "/", keywords: "overview dashboard 总览 首页" },
	{ title: "节点台账", sub: "按分组与健康状态筛选并核查业务节点", to: "/entities", keywords: "entities 台账 节点 列表" },
	{ title: "规则中心", sub: "阈值配置、生效历史与规则试算沙盒", to: "/rules", keywords: "rules 规则 阈值 试算" },
	{ title: "助手工作台", sub: "AI 运营助手 · 知识库检索 · 人机协同确认", to: "/copilot", keywords: "copilot agent 助手 智能体" },
	{ title: "系统设置", sub: "主题配色、字段口径、模型网关与运维监控", to: "/settings", keywords: "settings 设置 主题 配色 密码" },
];

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
	const navigate = useNavigate();
	const { groups, toggleTheme, reload, resolvedTheme } = useStore();
	const dialogRef = useRef<HTMLDialogElement>(null);
	const inputRef = useRef<HTMLInputElement>(null);
	const listRef = useRef<HTMLDivElement>(null);
	const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
	const [query, setQuery] = useState("");
	const [activeIdx, setActiveIdx] = useState(0);

	const handleDialogClose = useCallback(() => {
		setQuery("");
		setActiveIdx(0);
		onClose();
	}, [onClose]);

	const rendered = useDialogController(dialogRef, open, handleDialogClose);

	useEffect(() => {
		if (!open) return;
		const id = window.requestAnimationFrame(() => inputRef.current?.focus());
		return () => window.cancelAnimationFrame(id);
	}, [open]);

	const { items, totalMatches } = useMemo(() => {
		const q = query.trim();
		const needle = q.toLowerCase();
		const list: PaletteItem[] = [];

		if (/^[A-Za-z0-9_-]{4,}$/.test(q) && /\d/.test(q)) {
			list.push({
				id: `entity-detail-${q}`,
				group: "节点直达",
				title: `查看${TERMINOLOGY.entitySingular} ${q} 详情`,
				sub: "查看 14 日指标走势、异常事件与规则命中",
				meta: "节点 ID",
				to: `/entities/${encodeURIComponent(q)}`,
			});
			list.push({
				id: `entity-search-${q}`,
				group: "节点直达",
				title: `在台账中搜索 ${q}`,
				sub: "定位该节点最新指标与状态",
				to: `/entities?keyword=${encodeURIComponent(q)}`,
			});
		}

		if (needle) {
			const themeKw = "主题 浅色 深色 夜晚 外观 theme dark light toggle";
			if (themeKw.includes(needle)) {
				list.push({
					id: "action-toggle-theme",
					group: "快捷操作",
					title: resolvedTheme === "night" ? "切换到浅色主题" : "切换到深色主题",
					sub: `当前：${resolvedTheme === "night" ? "深色" : "浅色"}`,
					onSelect: () => toggleTheme(),
				});
			}
			const reloadKw = "刷新 重载 重新拉取 数据 refresh reload";
			if (reloadKw.includes(needle)) {
				list.push({
					id: "action-reload",
					group: "快捷操作",
					title: "重新拉取全局数据",
					sub: "同步最新业务分组、异常统计与数据日期",
					onSelect: () => void reload(),
				});
			}
		}

		for (const p of PAGES) {
			if (!needle || p.title.toLowerCase().includes(needle) || p.keywords.toLowerCase().includes(needle)) {
				list.push({
					id: `page-${p.to}`,
					group: "页面",
					title: p.title,
					sub: p.sub,
					to: p.to,
				});
			}
		}

		for (const g of groups) {
			if (!needle || g.group_name.toLowerCase().includes(needle) || g.group_id.toLowerCase().includes(needle)) {
				list.push({
					id: `group-${g.group_id}`,
					group: "业务分组",
					title: g.group_name,
					sub: `查看该分组下全部${TERMINOLOGY.entityPlural}`,
					meta: `${g.entity_count} 个`,
					to: `/entities?group_id=${encodeURIComponent(g.group_id)}`,
				});
			}
		}

		return {
			items: list.slice(0, 16),
			totalMatches: list.length,
		};
	}, [query, groups, resolvedTheme, toggleTheme, reload]);

	const safeActive = items.length ? Math.min(activeIdx, items.length - 1) : 0;

	useEffect(() => {
		itemRefs.current.length = items.length;
		if (!open) return;
		if (safeActive === 0) {
			listRef.current?.scrollTo({ top: 0 });
		} else {
			itemRefs.current[safeActive]?.scrollIntoView({ block: "nearest" });
		}
	}, [open, safeActive, items.length]);

	const closeAndReset = () => {
		setQuery("");
		setActiveIdx(0);
		onClose();
	};

	const go = (item: PaletteItem | undefined) => {
		if (!item) return;
		if (item.onSelect) item.onSelect();
		else if (item.to) navigate(item.to);
		closeAndReset();
	};

	const renderIcon = (item: PaletteItem) => {
		if (item.group === "节点直达") return <Hash className="size-3.5 text-primary" />;
		if (item.group === "快捷操作") {
			if (item.id === "action-reload") return <RefreshCw className="size-3.5 text-primary" />;
			return resolvedTheme === "night" ? <Sun className="size-3.5 text-warn" /> : <Moon className="size-3.5 text-primary" />;
		}
		if (item.group === "页面") return <Compass className="size-3.5 text-quiet" />;
		return <FolderKanban className="size-3.5 text-primary" />;
	};

	return (
		<dialog
			ref={dialogRef}
			{...({ closedby: "any" } as Record<string, string>)}
			aria-label="全局快速跳转"
			onKeyDown={(e) => {
				if (e.nativeEvent.isComposing || e.keyCode === 229) return;
				if (e.key === "ArrowDown") {
					e.preventDefault();
					setActiveIdx((i) => (items.length ? (i + 1) % items.length : 0));
				} else if (e.key === "ArrowUp") {
					e.preventDefault();
					setActiveIdx((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
				} else if (e.key === "Enter") {
					e.preventDefault();
					go(items[safeActive]);
				}
			}}
			className="wb-dialog mx-auto mt-[10vh] mb-auto w-[min(92vw,560px)] overflow-hidden rounded-[8px] border border-rule bg-panel p-0 text-ink shadow-[0_24px_72px_color-mix(in_oklab,var(--color-ink)_22%,transparent)]"
		>
			{rendered ? (
				<div>
					<div className="flex items-center gap-2.5 border-b border-rule px-4 py-3">
						<Search className="size-4 shrink-0 text-primary" aria-hidden="true" />
						<input
							ref={inputRef}
							aria-label="搜索页面、业务分组或节点 ID"
							value={query}
							onChange={(e) => {
								setQuery(e.target.value);
								setActiveIdx(0);
							}}
							placeholder="搜索页面、业务分组或节点 ID…"
							className="w-full bg-transparent text-body text-ink outline-none placeholder:text-faint"
						/>
						<button
							type="button"
							onClick={closeAndReset}
							className="tnum shrink-0 rounded-[4px] border border-rule bg-raised px-2 py-0.5 text-sm text-quiet transition-colors duration-[var(--dur-fast)] hover:text-ink active:scale-[0.95] motion-reduce:active:scale-100"
						>
							Esc
						</button>
					</div>

					<LayoutGroup id="command-palette">
						<div ref={listRef} className="max-h-[380px] overflow-auto py-1.5">
							{items.length === 0 ? (
								<div className="px-4 py-8 text-center text-sm text-quiet">
									未找到匹配项；输入节点编号（如 ent-101）可直接打开详情。
								</div>
							) : (
								items.map((item, idx) => {
									const active = idx === safeActive;
									const prevGroup = idx > 0 ? items[idx - 1].group : null;
									const showGroup = prevGroup !== item.group;
									return (
										<div key={item.id}>
											{showGroup ? (
												<div className={cx("px-4 pt-2 pb-1 text-sm font-medium text-quiet", idx > 0 && "mt-1 border-t border-rule-soft")}>
													{item.group}
												</div>
											) : null}
											<button
												ref={(el) => {
													itemRefs.current[idx] = el;
												}}
												type="button"
												onMouseEnter={() => setActiveIdx(idx)}
												onClick={() => go(item)}
												className={cx(
													"relative flex w-full items-center gap-3 px-4 py-2 text-left transition-colors duration-[var(--dur-fast)]",
													active ? "text-ink" : "text-muted hover:bg-raised/60",
												)}
											>
												{active ? (
													<m.span
														layoutId="palette-active-bg"
														transition={SPRING_TAB}
														aria-hidden="true"
														className="pointer-events-none absolute inset-0 bg-selected"
													/>
												) : null}
												<span className="relative z-10 grid size-7 shrink-0 place-items-center rounded-[5px] border border-rule bg-raised/60">
													{renderIcon(item)}
												</span>
												<span className="relative z-10 min-w-0 flex-1">
													<span className="block truncate text-body font-medium text-ink" title={item.title}>
														{item.title}
													</span>
													{item.sub ? (
														<span className="mt-0.5 block truncate text-sm text-quiet" title={item.sub}>
															{item.sub}
														</span>
													) : null}
												</span>
												{item.meta ? <span className="relative z-10 num shrink-0 text-sm text-quiet">{item.meta}</span> : null}
												<ArrowRight
													className={cx(
														"relative z-10 size-3.5 shrink-0 transition-[color,transform] duration-[var(--dur-fast)] ease-[var(--ease-out-expo)]",
														active ? "translate-x-0.5 text-primary" : "text-faint",
													)}
												/>
											</button>
										</div>
									);
								})
							)}
						</div>
					</LayoutGroup>

					{totalMatches > items.length ? (
						<div className="border-t border-rule-soft bg-raised/20 px-4 py-1.5 text-xs text-quiet">
							已显示前 {items.length} 项（共命中 {totalMatches} 项，继续输入可缩小范围）
						</div>
					) : null}

					<div className="flex items-center justify-between border-t border-rule bg-raised/30 px-4 py-2 text-sm text-quiet">
						<span>↑ ↓ 选择 · Enter 跳转</span>
						<span>输入节点 ID 可直接打开详情</span>
					</div>
				</div>
			) : null}
		</dialog>
	);
}
