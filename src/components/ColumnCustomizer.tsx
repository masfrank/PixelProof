import { useMemo, useState } from "react";
import {
	ArrowDown,
	ArrowUp,
	BookmarkPlus,
	Check,
	Columns3,
	Lock,
	RotateCcw,
	Search,
	Trash2,
	X,
} from "lucide-react";
import type { ApiFieldMetaItem, ApiFieldPresetItem, ApiSavedViewPreset, ViewScope } from "../api/domain";
import { cx } from "../lib/format";
import { Button, Checkbox, Drawer, Segmented } from "./ui";

const SCOPE_TITLES: Record<ViewScope, string> = {
	entity_ledger: "节点台账自定义列",
	overview_groups: "分组汇总自定义列",
	alert_queue: "异常队列自定义列",
	daily_metrics: "每日指标自定义列",
};

export interface ColumnCustomizerProps {
	open: boolean;
	onClose: () => void;
	scope: ViewScope;
	fields: ApiFieldMetaItem[];
	presets: ApiFieldPresetItem[];
	defaultCols: string[];
	visibleCols: string[];
	activePreset: string;
	density?: "comfortable" | "compact";
	onApplyCols: (
		cols: string[],
		meta?: { preset?: string; density?: "comfortable" | "compact" },
	) => void;
	onDensityChange?: (d: "comfortable" | "compact") => void;
	savedViews?: ApiSavedViewPreset[];
	onSaveView?: (name: string) => void;
	onApplySavedView?: (view: ApiSavedViewPreset) => void;
	onDeleteSavedView?: (id: string) => void;
}

const GROUP_ORDER = ["core", "efficiency", "window", "target", "dimension", "id"];

export function ColumnCustomizer({
	open,
	onClose,
	scope,
	fields,
	presets,
	defaultCols,
	visibleCols,
	activePreset,
	density = "comfortable",
	onApplyCols,
	onDensityChange,
	savedViews = [],
	onSaveView,
	onApplySavedView,
	onDeleteSavedView,
}: ColumnCustomizerProps) {
	const [query, setQuery] = useState("");
	const [newViewName, setNewViewName] = useState("");
	const [savingOpen, setSavingOpen] = useState(false);

	const fieldMap = useMemo(() => {
		const m = new Map<string, ApiFieldMetaItem>();
		for (const f of fields) m.set(f.field_key, f);
		return m;
	}, [fields]);

	const selectedSet = useMemo(() => new Set(visibleCols), [visibleCols]);

	const groupedFields = useMemo(() => {
		const q = query.trim().toLowerCase();
		const byGroup = new Map<string, { label: string; items: ApiFieldMetaItem[] }>();
		for (const f of fields) {
			if (q) {
				const hay = `${f.display_name} ${f.field_key} ${f.formula_desc ?? ""} ${f.group_label}`.toLowerCase();
				if (!hay.includes(q)) continue;
			}
			const cur = byGroup.get(f.group_key);
			if (cur) {
				cur.items.push(f);
			} else {
				byGroup.set(f.group_key, { label: f.group_label || f.group_key, items: [f] });
			}
		}
		return Array.from(byGroup.entries()).sort((a, b) => {
			const ia = GROUP_ORDER.indexOf(a[0]);
			const ib = GROUP_ORDER.indexOf(b[0]);
			return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
		});
	}, [fields, query]);

	const toggleField = (field: ApiFieldMetaItem) => {
		if (field.locked) return;
		if (selectedSet.has(field.field_key)) {
			if (visibleCols.length <= 1) return;
			const next = visibleCols.filter((k) => k !== field.field_key);
			onApplyCols(next, { preset: "custom" });
		} else {
			const opsIdx = visibleCols.indexOf("ops");
			const next = [...visibleCols];
			if (opsIdx >= 0) {
				next.splice(opsIdx, 0, field.field_key);
			} else {
				next.push(field.field_key);
			}
			onApplyCols(next, { preset: "custom" });
		}
	};

	const moveCol = (idx: number, dir: -1 | 1) => {
		const target = idx + dir;
		if (target < 0 || target >= visibleCols.length) return;
		const next = [...visibleCols];
		const tmp = next[idx];
		next[idx] = next[target];
		next[target] = tmp;
		onApplyCols(next, { preset: "custom" });
	};

	const removeCol = (key: string) => {
		const meta = fieldMap.get(key);
		if (meta?.locked || visibleCols.length <= 1) return;
		onApplyCols(
			visibleCols.filter((k) => k !== key),
			{ preset: "custom" },
		);
	};

	const handleSaveView = () => {
		const trimmed = newViewName.trim();
		if (!trimmed || !onSaveView) return;
		onSaveView(trimmed);
		setNewViewName("");
		setSavingOpen(false);
	};

	const activePresetLabel =
		presets.find((p) => p.key === activePreset)?.name ??
		savedViews.find((v) => v.id === activePreset)?.name ??
		"自定义";

	return (
		<Drawer
			open={open}
			onClose={onClose}
			title={SCOPE_TITLES[scope]}
			subtitle={
				<span>
					当前视图：<span className="font-medium text-ink">{activePresetLabel}</span> · 已选{" "}
					<span className="tabular-nums font-medium text-ink">{visibleCols.length}</span> / {fields.length} 列（自动保存）
				</span>
			}
			footer={
				<div className="flex items-center justify-between gap-3">
					<Button
						size="sm"
						variant="ghost"
						icon={<RotateCcw className="size-3.5" strokeWidth={1.7} />}
						onClick={() => {
							const defPreset = presets[0]?.key || "core";
							onApplyCols(defaultCols, {
								preset: defPreset,
								density: "comfortable",
							});
						}}
					>
						恢复默认
					</Button>
					<Button size="sm" variant="primary" icon={<Check className="size-3.5" strokeWidth={1.8} />} onClick={onClose}>
						完成
					</Button>
				</div>
			}
		>
			<div className="flex flex-col gap-5">
				{presets.length > 0 ? (
					<section>
						<div className="mb-2 flex items-center justify-between">
							<h3 className="m-0 text-xs font-semibold tracking-[0.04em] text-quiet">常用列方案</h3>
						</div>
						<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
							{presets.map((p) => {
								const active = activePreset === p.key;
								return (
									<button
										key={p.key}
										type="button"
										onClick={() =>
											onApplyCols(p.cols, {
												preset: p.key,
												density: p.density,
											})
										}
										className={cx(
											"flex flex-col items-start rounded-card border px-3 py-2.5 text-left transition-colors duration-[var(--dur-fast)] ease-[var(--ease-out-expo)]",
											active
												? "border-primary bg-primary-soft/60 text-ink"
												: "border-rule bg-panel text-muted hover:border-quiet hover:bg-raised/40 hover:text-ink",
										)}
									>
										<div className="flex w-full items-center justify-between gap-2">
											<span className="text-sm font-semibold text-ink">{p.name}</span>
											<span className="tabular-nums text-xs text-quiet">{p.cols.length} 列</span>
										</div>
										<p className="mt-1 line-clamp-2 text-xs leading-relaxed text-quiet">{p.description}</p>
									</button>
								);
							})}
						</div>
					</section>
				) : null}

				{onSaveView || onDensityChange ? (
					<section className="flex flex-col gap-3 rounded-card border border-rule bg-raised/35 p-3">
						{onDensityChange ? (
							<div className="flex items-center justify-between gap-3">
								<div className="text-xs font-semibold text-ink">表格行密度</div>
								<Segmented
									ariaLabel="表格行密度"
									value={density}
									onChange={(v) => onDensityChange(v as "comfortable" | "compact")}
									options={[
										{ value: "comfortable", label: "舒适" },
										{ value: "compact", label: "紧凑" },
									]}
								/>
							</div>
						) : null}

						{onSaveView ? (
							<div className="border-t border-rule/70 pt-2.5 first:border-t-0 first:pt-0">
								<div className="flex items-center justify-between gap-2">
									<span className="text-xs font-semibold text-ink">
										我保存的视图 <span className="font-normal text-quiet">({savedViews.length}/5)</span>
									</span>
									{savedViews.length < 5 && !savingOpen ? (
										<button
											type="button"
											onClick={() => setSavingOpen(true)}
											className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
										>
											<BookmarkPlus className="size-3.5" strokeWidth={1.7} />
											保存当前列组合
										</button>
									) : null}
								</div>
								{savingOpen ? (
									<div className="mt-2 flex items-center gap-2">
										<input
											type="text"
											value={newViewName}
											onChange={(e) => setNewViewName(e.target.value)}
											onKeyDown={(e) => {
												if (e.key === "Enter") handleSaveView();
												if (e.key === "Escape") setSavingOpen(false);
											}}
											placeholder="输入视图名称（如：晨会核查）"
											maxLength={20}
											className="min-h-8 flex-1 rounded-[5px] border border-rule bg-panel px-2.5 text-sm text-ink placeholder:text-faint focus:border-primary focus:outline-none"
										/>
										<Button size="sm" variant="primary" onClick={handleSaveView} disabled={!newViewName.trim()}>
											保存
										</Button>
										<Button size="sm" variant="ghost" onClick={() => setSavingOpen(false)}>
											取消
										</Button>
									</div>
								) : null}
								{savedViews.length > 0 ? (
									<div className="mt-2 flex flex-wrap gap-1.5">
										{savedViews.map((sv) => {
											const active = activePreset === sv.id;
											return (
												<div
													key={sv.id}
													className={cx(
														"inline-flex items-center gap-1 rounded-[4px] border px-2 py-1 text-xs transition-colors",
														active
															? "border-primary bg-primary-soft text-primary"
															: "border-rule bg-panel text-ink hover:border-quiet",
													)}
												>
													<button
														type="button"
														onClick={() => onApplySavedView?.(sv)}
														className="font-medium hover:underline"
													>
														{sv.name}
													</button>
													<span className="tabular-nums text-xs text-faint">{sv.visible_cols.length}</span>
													{onDeleteSavedView ? (
														<button
															type="button"
															aria-label={`删除视图 ${sv.name}`}
															onClick={() => onDeleteSavedView(sv.id)}
															className="ml-0.5 text-faint hover:text-negative"
														>
															<Trash2 className="size-3" strokeWidth={1.7} />
														</button>
													) : null}
												</div>
											);
										})}
									</div>
								) : (
									<p className="mt-1.5 text-xs text-faint">暂无已保存的个人视图，可点击右上角保存当前常用组合。</p>
								)}
							</div>
						) : null}
					</section>
				) : null}

				<section>
					<div className="mb-2 flex items-center justify-between">
						<h3 className="m-0 flex items-center gap-1.5 text-xs font-semibold tracking-[0.04em] text-quiet">
							<Columns3 className="size-3.5" strokeWidth={1.7} />
							当前展示顺序 ({visibleCols.length})
						</h3>
					</div>
					<div className="divide-y divide-rule-soft rounded-card border border-rule bg-panel">
						{visibleCols.map((key, idx) => {
							const meta = fieldMap.get(key);
							const label = meta?.display_name || key;
							const locked = Boolean(meta?.locked);
							return (
								<div key={key} className="flex items-center justify-between gap-2 px-3 py-1.5 text-sm">
									<div className="flex min-w-0 items-center gap-2">
										<span className="w-5 tabular-nums text-xs text-faint">{idx + 1}</span>
										<span className="truncate font-medium text-ink">{label}</span>
										{locked ? (
											<span className="inline-flex items-center gap-0.5 rounded bg-raised px-1.5 py-0.5 text-xs text-quiet">
												<Lock className="size-3" strokeWidth={1.8} />
												必选
											</span>
										) : null}
									</div>
									<div className="flex shrink-0 items-center gap-1">
										<button
											type="button"
											aria-label={`上移 ${label}`}
											disabled={idx === 0}
											onClick={() => moveCol(idx, -1)}
											className="rounded p-1 text-quiet hover:bg-raised hover:text-ink disabled:opacity-30"
										>
											<ArrowUp className="size-3.5" strokeWidth={1.7} />
										</button>
										<button
											type="button"
											aria-label={`下移 ${label}`}
											disabled={idx === visibleCols.length - 1}
											onClick={() => moveCol(idx, 1)}
											className="rounded p-1 text-quiet hover:bg-raised hover:text-ink disabled:opacity-30"
										>
											<ArrowDown className="size-3.5" strokeWidth={1.7} />
										</button>
										{!locked ? (
											<button
												type="button"
												aria-label={`隐藏 ${label}`}
												disabled={visibleCols.length <= 1}
												onClick={() => removeCol(key)}
												className="rounded p-1 text-faint hover:bg-negative-soft hover:text-negative disabled:opacity-30"
											>
												<X className="size-3.5" strokeWidth={1.7} />
											</button>
										) : (
											<span className="w-[22px]" />
										)}
									</div>
								</div>
							);
						})}
					</div>
				</section>

				{fields.length > 0 ? (
					<section>
						<div className="mb-2 flex items-center justify-between gap-2">
							<h3 className="m-0 text-xs font-semibold tracking-[0.04em] text-quiet">
								全部可选字段与口径说明
							</h3>
						</div>
						<div className="relative mb-3">
							<Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-faint" strokeWidth={1.7} />
							<input
								type="search"
								value={query}
								onChange={(e) => setQuery(e.target.value)}
								placeholder="搜索列名、字段标识或说明"
								className="min-h-9 w-full rounded-[5px] border border-rule bg-panel pr-3 pl-8 text-sm text-ink placeholder:text-faint focus:border-primary focus:outline-none"
							/>
						</div>

						<div className="flex flex-col gap-4">
							{groupedFields.map(([groupKey, grp]) => (
								<div key={groupKey}>
									<div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-muted">
										<span>{grp.label}</span>
										<span className="tabular-nums text-xs font-normal text-faint">{grp.items.length}</span>
									</div>
									<div className="grid grid-cols-1 gap-1.5">
										{grp.items.map((f) => {
											const checked = selectedSet.has(f.field_key);
											const isDisabled = Boolean(f.locked) || (checked && visibleCols.length <= 1);
											return (
												<div
													key={f.field_key}
													className={cx(
														"rounded-card border px-3 py-2 transition-colors [&>label]:w-full [&>label]:items-start [&>label]:gap-2.5",
														checked
															? "border-primary/40 bg-primary-soft/25"
															: "border-rule bg-panel hover:bg-raised/40",
														isDisabled && "opacity-80 [&>label]:cursor-default",
													)}
												>
													<Checkbox
														checked={checked}
														onChange={() => {
															if (!isDisabled) toggleField(f);
														}}
														label={
															<span className="block min-w-0 flex-1">
																<span className="flex flex-wrap items-center gap-1.5">
																	<span className="text-sm font-medium text-ink">{f.display_name}</span>
																	{f.unit ? (
																		<span className="rounded bg-raised px-1.5 py-0.5 text-xs text-quiet">{f.unit}</span>
																	) : null}
																	{f.sortable ? (
																		<span className="rounded bg-primary-soft/60 px-1.5 py-0.5 text-xs text-primary">
																			可排序
																		</span>
																	) : null}
																	{f.locked ? (
																		<span className="rounded bg-raised px-1.5 py-0.5 text-xs text-quiet">必选</span>
																	) : null}
																</span>
																{f.formula_desc ? (
																	<span className="mt-0.5 block text-xs leading-snug text-quiet">{f.formula_desc}</span>
																) : null}
															</span>
														}
													/>
												</div>
											);
										})}
									</div>
								</div>
							))}
							{groupedFields.length === 0 ? (
								<div className="rounded-card border border-dashed border-rule py-6 text-center text-sm text-quiet">
									没有匹配“{query}”的字段
								</div>
							) : null}
						</div>
					</section>
				) : null}
			</div>
		</Drawer>
	);
}
