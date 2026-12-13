import { Lock, RotateCcw, Save, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { domainApi, type ApiFieldManageItem } from "../api/domain";
import { cx } from "../lib/format";
import { Button, Checkbox, Modal, Segmented } from "./ui";

interface DraftEdit {
	display_name: string;
	formula_desc: string;
	default_show: boolean;
	is_ignored: boolean;
}

const SCOPE_OPTIONS = [
	{ value: "all", label: "全部" },
	{ value: "entity_ledger", label: "节点台账" },
	{ value: "overview_groups", label: "分组汇总" },
	{ value: "alert_queue", label: "异常队列" },
	{ value: "daily_metrics", label: "每日指标" },
];

export function FieldRegistryManager({
	enabled,
	toast,
}: {
	enabled: boolean;
	toast: (msg: string, tone?: "ok" | "warn") => void;
}) {
	const [items, setItems] = useState<ApiFieldManageItem[]>([]);
	const [drafts, setDrafts] = useState<Record<string, DraftEdit>>({});
	const [loading, setLoading] = useState(enabled);
	const [scopeFilter, setScopeFilter] = useState("all");
	const [query, setQuery] = useState("");
	const [savingKey, setSavingKey] = useState("");
	const [batchSaving, setBatchSaving] = useState(false);
	const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
	const [resetBusy, setResetBusy] = useState(false);

	const hydrate = useCallback((rows: ApiFieldManageItem[]) => {
		setItems(rows);
		const nextDrafts: Record<string, DraftEdit> = {};
		for (const r of rows) {
			nextDrafts[r.field_key] = {
				display_name: r.display_name,
				formula_desc: r.formula_desc ?? "",
				default_show: Boolean(r.default_show),
				is_ignored: Boolean(r.is_ignored),
			};
		}
		setDrafts(nextDrafts);
	}, []);

	useEffect(() => {
		if (!enabled) return;
		let alive = true;
		void domainApi
			.manageFields()
			.then((rows) => {
				if (alive) hydrate(rows ?? []);
			})
			.catch((e) => {
				if (alive) toast(e instanceof Error ? e.message : "读取字段配置失败", "warn");
			})
			.finally(() => {
				if (alive) setLoading(false);
			});
		return () => {
			alive = false;
		};
	}, [enabled, hydrate, toast]);

	const filtered = useMemo(() => {
		const q = query.trim().toLowerCase();
		return items.filter((it) => {
			if (scopeFilter !== "all") {
				const scopes = (it.view_scopes || "")
					.split(",")
					.map((s) => s.trim())
					.filter(Boolean);
				if (!scopes.includes(scopeFilter)) return false;
			}
			if (q) {
				const d = drafts[it.field_key];
				const hay = `${it.field_key} ${d?.display_name ?? it.display_name} ${d?.formula_desc ?? it.formula_desc ?? ""} ${it.group_label}`.toLowerCase();
				if (!hay.includes(q)) return false;
			}
			return true;
		});
	}, [items, drafts, scopeFilter, query]);

	const patchDraft = (key: string, patch: Partial<DraftEdit>) => {
		setDrafts((prev) => {
			const cur = prev[key];
			if (!cur) return prev;
			return { ...prev, [key]: { ...cur, ...patch } };
		});
	};

	const isDirty = useCallback(
		(item: ApiFieldManageItem) => {
			const d = drafts[item.field_key];
			if (!d) return false;
			return (
				d.display_name.trim() !== item.display_name ||
				d.formula_desc.trim() !== (item.formula_desc ?? "").trim() ||
				d.default_show !== Boolean(item.default_show) ||
				d.is_ignored !== Boolean(item.is_ignored)
			);
		},
		[drafts],
	);

	const dirtyItems = useMemo(() => items.filter(isDirty), [items, isDirty]);

	const saveOne = async (item: ApiFieldManageItem) => {
		const d = drafts[item.field_key];
		if (!d) return;
		const trimmedName = d.display_name.trim();
		if (!trimmedName) {
			toast("字段显示名称不能为空", "warn");
			return;
		}
		setSavingKey(item.field_key);
		try {
			const updated = await domainApi.updateFieldMeta(item.field_key, {
				display_name: trimmedName,
				formula_desc: d.formula_desc.trim(),
				default_show: d.default_show,
				is_ignored: d.is_ignored,
			});
			setItems((prev) => prev.map((r) => (r.field_key === item.field_key ? updated : r)));
			setDrafts((prev) => ({
				...prev,
				[item.field_key]: {
					display_name: updated.display_name,
					formula_desc: updated.formula_desc ?? "",
					default_show: Boolean(updated.default_show),
					is_ignored: Boolean(updated.is_ignored),
				},
			}));
			toast(`已更新字段「${updated.display_name}」`);
		} catch (e) {
			toast(e instanceof Error ? e.message : "保存字段配置失败", "warn");
		} finally {
			setSavingKey("");
		}
	};

	const saveAll = async () => {
		if (dirtyItems.length === 0) return;
		for (const item of dirtyItems) {
			const d = drafts[item.field_key];
			if (!d?.display_name.trim()) {
				toast(`字段「${item.field_key}」的显示名称不能为空`, "warn");
				return;
			}
		}
		setBatchSaving(true);
		let okCount = 0;
		let failCount = 0;
		let failMsg = "";
		try {
			for (const item of dirtyItems) {
				const d = drafts[item.field_key];
				if (!d) continue;
				try {
					const updated = await domainApi.updateFieldMeta(item.field_key, {
						display_name: d.display_name.trim(),
						formula_desc: d.formula_desc.trim(),
						default_show: d.default_show,
						is_ignored: d.is_ignored,
					});
					okCount += 1;
					setItems((prev) => prev.map((r) => (r.field_key === item.field_key ? updated : r)));
					setDrafts((prev) => ({
						...prev,
						[item.field_key]: {
							display_name: updated.display_name,
							formula_desc: updated.formula_desc ?? "",
							default_show: Boolean(updated.default_show),
							is_ignored: Boolean(updated.is_ignored),
						},
					}));
				} catch (e) {
					failCount += 1;
					failMsg = e instanceof Error ? e.message : "部分字段保存失败";
				}
			}
			if (failCount > 0) {
				toast(`已保存 ${okCount} 项，${failCount} 项失败：${failMsg}`, "warn");
			} else {
				toast(`已保存全部 ${okCount} 项修改`);
			}
		} finally {
			setBatchSaving(false);
		}
	};

	const handleReset = async () => {
		setResetBusy(true);
		try {
			const rows = await domainApi.resetFields();
			hydrate(rows ?? []);
			setResetConfirmOpen(false);
			toast("字段配置已恢复默认");
		} catch (e) {
			toast(e instanceof Error ? e.message : "重置失败", "warn");
		} finally {
			setResetBusy(false);
		}
	};

	return (
		<div className="mt-4 flex flex-col gap-3">
			<div className="flex flex-wrap items-center justify-between gap-2.5">
				<div className="flex flex-wrap items-center gap-2">
					<Segmented
						ariaLabel="按视图筛选字段"
						value={scopeFilter}
						onChange={setScopeFilter}
						options={SCOPE_OPTIONS}
					/>
					<label className="relative flex min-h-9 items-center">
						<Search className="pointer-events-none absolute left-2.5 size-3.5 text-faint" aria-hidden="true" />
						<input
							type="search"
							aria-label="筛选表格字段"
							value={query}
							onChange={(e) => setQuery(e.target.value)}
							placeholder="搜索字段标识 / 名称 / 说明"
							className="min-h-9 w-[210px] rounded-[5px] border border-rule bg-panel pr-2.5 pl-8 text-sm text-ink placeholder:text-faint focus:border-primary focus:outline-none"
						/>
					</label>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<span className="tnum text-sm text-quiet">
						共 {filtered.length} / {items.length} 个字段
					</span>
					<Button
						size="md"
						variant={dirtyItems.length > 0 ? "primary" : "outline"}
						disabled={dirtyItems.length === 0 || Boolean(savingKey) || batchSaving || resetBusy}
						icon={<Save className="size-3.5" strokeWidth={1.7} />}
						onClick={() => void saveAll()}
					>
						{batchSaving ? "批量保存中…" : `保存全部修改${dirtyItems.length > 0 ? ` (${dirtyItems.length})` : ""}`}
					</Button>
					<Button
						size="md"
						variant="outline"
						disabled={loading || resetBusy || batchSaving}
						icon={<RotateCcw className="size-3.5" strokeWidth={1.7} />}
						onClick={() => setResetConfirmOpen(true)}
					>
						{resetBusy ? "重置中…" : "恢复系统默认"}
					</Button>
				</div>
			</div>

			<div className="wb-scroll-shadows max-h-[min(60vh,540px)] overflow-auto overscroll-contain rounded-card border border-rule">
				<table className="w-max min-w-full border-collapse text-table">
					<thead className="sticky top-0 z-10 bg-raised text-sm text-quiet shadow-[inset_0_-1px_0_var(--color-rule)]">
						<tr>
							<th scope="col" className="px-3 py-2 text-left font-medium whitespace-nowrap">字段标识</th>
							<th scope="col" className="px-3 py-2 text-left font-medium whitespace-nowrap">显示名称</th>
							<th scope="col" className="min-w-[260px] px-3 py-2 text-left font-medium whitespace-nowrap">口径说明</th>
							<th scope="col" className="px-2.5 py-2 text-center font-medium whitespace-nowrap">默认显示</th>
							<th scope="col" className="px-2.5 py-2 text-center font-medium whitespace-nowrap">忽略禁用</th>
							<th scope="col" className="px-3 py-2 text-right font-medium whitespace-nowrap">操作</th>
						</tr>
					</thead>
					<tbody className="divide-y divide-rule-soft">
						{loading && items.length === 0 ? (
							<tr>
								<td colSpan={6} className="px-4 py-6 text-center text-sm text-quiet">
									正在加载字段配置…
								</td>
							</tr>
						) : filtered.length === 0 ? (
							<tr>
								<td colSpan={6} className="px-4 py-6 text-center text-sm text-quiet">
									没有匹配的字段记录
								</td>
							</tr>
						) : (
							filtered.map((item) => {
								const d = drafts[item.field_key] ?? {
									display_name: item.display_name,
									formula_desc: item.formula_desc ?? "",
									default_show: Boolean(item.default_show),
									is_ignored: Boolean(item.is_ignored),
								};
								const dirty = isDirty(item);
								const saving = savingKey === item.field_key;
								const locked = Boolean(item.locked);
								return (
									<tr key={item.field_key} className={cx("hover:bg-raised/40", item.is_ignored && "opacity-65")}>
										<td className="px-3 py-2 align-middle whitespace-nowrap">
											<div className="flex items-center gap-1.5">
												<code className="font-mono text-xs text-ink">{item.field_key}</code>
												{locked ? (
													<span className="inline-flex items-center gap-0.5 rounded bg-raised px-1.5 py-0.5 text-xs text-quiet" title="系统固定列">
														<Lock className="size-3" strokeWidth={1.8} />
														必选
													</span>
												) : null}
											</div>
											<div className="mt-0.5 text-xs text-faint">{item.group_label}</div>
										</td>
										<td className="px-3 py-2 align-middle">
											<input
												type="text"
												aria-label={`${item.field_key} 显示名称`}
												value={d.display_name}
												onChange={(e) => patchDraft(item.field_key, { display_name: e.target.value })}
												className="min-h-8 w-[150px] rounded-[5px] border border-rule bg-panel px-2 text-sm text-ink focus:border-primary focus:outline-none"
											/>
										</td>
										<td className="px-3 py-2 align-middle">
											<input
												type="text"
												aria-label={`${item.field_key} 口径说明`}
												value={d.formula_desc}
												onChange={(e) => patchDraft(item.field_key, { formula_desc: e.target.value })}
												placeholder="填写指标定义或业务口径说明"
												className="min-h-8 w-full min-w-[240px] rounded-[5px] border border-rule bg-panel px-2 text-sm text-ink placeholder:text-faint focus:border-primary focus:outline-none"
											/>
										</td>
										<td className="px-2.5 py-2 text-center align-middle">
											<div
												className={cx("inline-flex justify-center [&>label]:gap-0", locked && "pointer-events-none opacity-55")}
												title={locked ? "系统固定列，不可更改" : undefined}
											>
												<Checkbox
													checked={d.default_show}
													onChange={(v) => {
														if (!locked) patchDraft(item.field_key, { default_show: v });
													}}
													label={<span className="visually-hidden">{`${item.field_key} 默认显示`}</span>}
												/>
											</div>
										</td>
										<td className="px-2.5 py-2 text-center align-middle">
											<div
												className={cx("inline-flex justify-center [&>label]:gap-0", locked && "pointer-events-none opacity-55")}
												title={locked ? "系统固定列，不可忽略" : undefined}
											>
												<Checkbox
													checked={d.is_ignored}
													onChange={(v) => {
														if (!locked) patchDraft(item.field_key, { is_ignored: v });
													}}
													label={<span className="visually-hidden">{`${item.field_key} 忽略禁用`}</span>}
												/>
											</div>
										</td>
										<td className="px-3 py-2 text-right align-middle whitespace-nowrap">
											<Button
												size="sm"
												variant={dirty ? "outline" : "ghost"}
												disabled={!dirty || saving || batchSaving || resetBusy}
												icon={<Save className="size-3.5" strokeWidth={1.7} />}
												onClick={() => void saveOne(item)}
											>
												{saving ? "保存中…" : "保存"}
											</Button>
										</td>
									</tr>
								);
							})
						)}
					</tbody>
				</table>
			</div>

			<Modal
				open={resetConfirmOpen}
				onClose={() => !resetBusy && setResetConfirmOpen(false)}
				preventClose={resetBusy}
				width={440}
				title="恢复系统默认字段配置"
				footer={
					<>
						<Button variant="quiet" disabled={resetBusy} onClick={() => setResetConfirmOpen(false)}>
							取消
						</Button>
						<Button variant="danger" disabled={resetBusy} onClick={() => void handleReset()}>
							{resetBusy ? "重置中…" : "确认恢复"}
						</Button>
					</>
				}
			>
				<p className="text-body leading-6 text-muted">
					确认将全部表格字段的显示名称、口径说明及默认显示开关恢复为系统默认值吗？自定义修改将被覆盖。
				</p>
			</Modal>
		</div>
	);
}
