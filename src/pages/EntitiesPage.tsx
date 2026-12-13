import { ArrowUpRight, Bot, Columns3, Search, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { isAbortError } from "../api/client";
import { domainApi } from "../api/domain";
import { ColumnCustomizer } from "../components/ColumnCustomizer";
import { CopyIdButton } from "../components/CopyIdButton";
import { TableSkeleton, TopLoadingBar } from "../components/MotionPrimitives";
import { SearchableSelect } from "../components/SearchableSelect";
import { PageHead } from "../components/Shell";
import { Button, Card, Drawer, Empty, Field, Input, Pill, Select, SortHeader } from "../components/ui";
import { TERMINOLOGY } from "../config/brand";
import { useCopilotSync } from "../data/copilotSync";
import { useStore } from "../data/store";
import { useColumnPrefs } from "../hooks/useColumnPrefs";
import {
	cx,
	formatRatePct,
	formatRatio,
	healthStatusTone,
	metricToneClass,
	money,
	num,
	signedMoney,
	unitCostCell,
} from "../lib/format";
import type { EntityRecord } from "../types";

const FALLBACK_COLS = [
	"entity_name",
	"group_name",
	"health_status",
	"primary_metric",
	"output_count",
	"unit_cost",
	"target_value",
	"recommended_action",
	"ops",
];

const HEALTH_OPTIONS = [
	{ value: "", label: "全部状态" },
	{ value: "正常", label: "正常" },
	{ value: "偏高", label: "偏高" },
	{ value: "严重超标", label: "严重超标" },
	{ value: "无产出", label: TERMINOLOGY.zeroOutputLabel },
	{ value: "豁免中", label: "豁免中" },
];

export default function EntitiesPage() {
	const { dataDate, dataVersion, groups, canEditRules, createWaiver, reload, toast } = useStore();
	const { addAttachedObject } = useCopilotSync();
	const navigate = useNavigate();
	const [searchParams, setSearchParams] = useSearchParams();

	const [groupFilter, setGroupFilter] = useState(searchParams.get("group_id") || "");
	const [healthFilter, setHealthFilter] = useState(searchParams.get("health_status") || "");
	const [keyword, setKeyword] = useState(searchParams.get("keyword") || "");
	const [sortBy, setSortBy] = useState("primary_metric");
	const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
	const [page, setPage] = useState(1);

	const [rows, setRows] = useState<EntityRecord[]>([]);
	const [total, setTotal] = useState(0);
	const [loading, setLoading] = useState(true);
	const [selectedEntity, setSelectedEntity] = useState<EntityRecord | null>(null);

	const [targetDraft, setTargetDraft] = useState("");
	const [savingTarget, setSavingTarget] = useState(false);
	const [waiverReason, setWaiverReason] = useState("");
	const [waiverDays, setWaiverDays] = useState("3");
	const [waiverBusy, setWaiverBusy] = useState(false);

	const colPrefs = useColumnPrefs({
		scope: "entity_ledger",
		fallbackCols: FALLBACK_COLS,
		toast,
	});

	const syncUrl = useCallback(
		(nextGroup: string, nextHealth: string, nextKw: string) => {
			const sp = new URLSearchParams();
			if (nextGroup) sp.set("group_id", nextGroup);
			if (nextHealth) sp.set("health_status", nextHealth);
			if (nextKw) sp.set("keyword", nextKw);
			setSearchParams(sp, { replace: true });
		},
		[setSearchParams],
	);

	const loadEntities = useCallback(
		async (signal?: AbortSignal) => {
			setLoading(true);
			try {
				const resp = await domainApi.entities(
					{
						data_date: dataDate,
						group_id: groupFilter || undefined,
						health_status: healthFilter || undefined,
						keyword: keyword.trim() || undefined,
						sort_by: sortBy,
						sort_order: sortOrder,
						page,
						page_size: 50,
					},
					signal,
				);
				if (!signal?.aborted) {
					setRows(resp.list ?? []);
					setTotal(resp.total ?? 0);
				}
			} catch (e) {
				if (!isAbortError(e)) toast(e instanceof Error ? e.message : "加载节点台账失败", "warn");
			} finally {
				if (!signal?.aborted) setLoading(false);
			}
		},
		[dataDate, groupFilter, healthFilter, keyword, sortBy, sortOrder, page, toast],
	);

	useEffect(() => {
		const ac = new AbortController();
		void loadEntities(ac.signal);
		return () => ac.abort();
	}, [loadEntities, dataVersion]);

	const groupOptions = useMemo(
		() =>
			groups.map((g) => ({
				value: g.group_id,
				label: g.group_name,
				sub: `${g.entity_count} 个节点`,
			})),
		[groups],
	);

	const handleSort = (col: string) => {
		if (sortBy === col) {
			const nextOrder = sortOrder === "desc" ? "asc" : "desc";
			setSortOrder(nextOrder);
			colPrefs.persistSort(col, nextOrder);
		} else {
			setSortBy(col);
			setSortOrder("desc");
			colPrefs.persistSort(col, "desc");
		}
		setPage(1);
	};

	const openDetailDrawer = (row: EntityRecord) => {
		setSelectedEntity(row);
		setTargetDraft(row.target_value > 0 ? String(row.target_value) : "");
		setWaiverReason("");
	};

	const handleSaveTarget = async () => {
		if (!selectedEntity || !canEditRules) return;
		const parsed = Number(targetDraft);
		if (!Number.isFinite(parsed) || parsed < 0) {
			toast("请输入有效的非负目标阈值", "warn");
			return;
		}
		setSavingTarget(true);
		try {
			const updated = await domainApi.updateEntityTarget(selectedEntity.entity_id, parsed);
			setSelectedEntity(updated);
			setRows((prev) => prev.map((r) => (r.entity_id === updated.entity_id ? updated : r)));
			toast(`已更新「${updated.entity_name}」目标阈值`);
			void reload();
		} catch (e) {
			toast(e instanceof Error ? e.message : "更新失败", "warn");
		} finally {
			setSavingTarget(false);
		}
	};

	const handleCreateWaiver = async () => {
		if (!selectedEntity || !waiverReason.trim() || waiverBusy) return;
		setWaiverBusy(true);
		try {
			await createWaiver({
				entityId: selectedEntity.entity_id,
				reason: waiverReason.trim(),
				days: Number(waiverDays) || 3,
			});
			setWaiverReason("");
			void loadEntities();
		} catch (e) {
			toast(e instanceof Error ? e.message : "添加豁免失败", "warn");
		} finally {
			setWaiverBusy(false);
		}
	};

	const padCell = colPrefs.density === "compact" ? "py-1.5" : "py-2.5";

	const renderColHeader = (key: string) => {
		switch (key) {
			case "entity_name":
				return <th key={key} scope="col" className="px-4 py-2.5 text-left font-medium">{TERMINOLOGY.entitySingular}</th>;
			case "group_name":
				return <th key={key} scope="col" className="px-2.5 py-2.5 text-left font-medium">{TERMINOLOGY.groupLabel}</th>;
			case "owner":
				return <th key={key} scope="col" className="px-2.5 py-2.5 text-left font-medium">负责人</th>;
			case "health_status":
				return <th key={key} scope="col" className="px-2.5 py-2.5 text-center font-medium">{TERMINOLOGY.healthStatusLabel}</th>;
			case "primary_metric":
				return <SortHeader key={key} label={TERMINOLOGY.primaryMetricLabel} active={sortBy === key} dir={sortOrder} onClick={() => handleSort(key)} />;
			case "output_count":
				return <SortHeader key={key} label={TERMINOLOGY.outputMetricLabel} active={sortBy === key} dir={sortOrder} onClick={() => handleSort(key)} />;
			case "unit_cost":
				return <SortHeader key={key} label={TERMINOLOGY.targetMetricLabel} active={sortBy === key} dir={sortOrder} onClick={() => handleSort(key)} />;
			case "target_value":
				return <SortHeader key={key} label={TERMINOLOGY.thresholdLabel} active={sortBy === key} dir={sortOrder} onClick={() => handleSort(key)} />;
			case "efficiency_rate":
				return <SortHeader key={key} label="效率率" active={sortBy === key} dir={sortOrder} onClick={() => handleSort(key)} />;
			case "day_diff":
				return <SortHeader key={key} label="日环比" active={sortBy === key} dir={sortOrder} onClick={() => handleSort(key)} />;
			case "overrun_amount":
				return <SortHeader key={key} label="超标额" active={sortBy === key} dir={sortOrder} onClick={() => handleSort(key)} />;
			case "recommended_action":
				return <th key={key} scope="col" className="px-2.5 py-2.5 text-left font-medium">建议动作</th>;
			case "ops":
				return <th key={key} scope="col" className="px-4 py-2.5 text-right font-medium">操作</th>;
			default: {
				const meta = colPrefs.fieldMap.get(key);
				return <th key={key} scope="col" className="px-2.5 py-2.5 text-right font-medium">{meta?.display_name || key}</th>;
			}
		}
	};

	const renderColCell = (row: EntityRecord, key: string) => {
		switch (key) {
			case "entity_name":
				return (
					<td key={key} className={cx("px-4 font-medium text-ink", padCell)}>
						<div className="flex items-center gap-1.5">
							<button
								type="button"
								onClick={(e) => {
									e.stopPropagation();
									navigate(`/entities/${encodeURIComponent(row.entity_id)}`);
								}}
								className="truncate text-left font-semibold text-ink hover:text-primary hover:underline"
							>
								{row.entity_name}
							</button>
							<CopyIdButton value={row.entity_id} label="节点 ID" />
						</div>
						<div className="tnum text-xs text-quiet">{row.entity_id}</div>
					</td>
				);
			case "group_name":
				return <td key={key} className={cx("px-2.5 text-muted", padCell)}>{row.group_name}</td>;
			case "owner":
				return <td key={key} className={cx("px-2.5 text-muted", padCell)}>{row.owner || "-"}</td>;
			case "health_status":
				return (
					<td key={key} className={cx("px-2.5 text-center", padCell)}>
						<Pill tone={healthStatusTone(row.health_status)}>{row.health_status}</Pill>
					</td>
				);
			case "primary_metric":
				return <td key={key} className={cx("tnum px-2 text-right font-medium text-ink", padCell)}>{money(row.primary_metric, 0)}</td>;
			case "output_count":
				return <td key={key} className={cx("tnum px-2 text-right text-ink", padCell)}>{num(row.output_count)}</td>;
			case "unit_cost":
				return (
					<td key={key} className={cx("tnum px-2 text-right font-medium", metricToneClass(row.unit_cost, row.target_value), padCell)}>
						{unitCostCell(row.unit_cost)}
						{row.target_value > 0 ? <span className="ml-1 text-xs font-normal text-quiet">{formatRatio(row.unit_cost, row.target_value)}</span> : null}
					</td>
				);
			case "target_value":
				return <td key={key} className={cx("tnum px-2 text-right text-muted", padCell)}>{row.target_value > 0 ? money(row.target_value, 0) : "-"}</td>;
			case "efficiency_rate":
				return <td key={key} className={cx("tnum px-2 text-right text-muted", padCell)}>{formatRatePct(row.efficiency_rate)}</td>;
			case "day_diff":
				return (
					<td key={key} className={cx("tnum px-2 text-right", row.day_diff && row.day_diff > 0 ? "text-warn" : "text-muted", padCell)}>
						{row.day_diff != null ? signedMoney(row.day_diff) : "-"}
					</td>
				);
			case "overrun_amount":
				return (
					<td key={key} className={cx("tnum px-2 text-right", row.overrun_amount > 0 ? "font-medium text-negative" : "text-quiet", padCell)}>
						{row.overrun_amount > 0 ? money(row.overrun_amount, 0) : "-"}
					</td>
				);
			case "recommended_action":
				return <td key={key} className={cx("px-2.5 text-muted", padCell)}>{row.recommended_action || "正常保持"}</td>;
			case "ops":
				return (
					<td key={key} className={cx("px-4 text-right whitespace-nowrap", padCell)}>
						<button
							type="button"
							onClick={(e) => {
								e.stopPropagation();
								navigate(`/entities/${encodeURIComponent(row.entity_id)}`);
							}}
							className="inline-flex items-center gap-1 rounded-[4px] border border-rule bg-panel px-2 py-1 text-xs font-medium text-primary hover:border-primary hover:bg-primary-soft/40"
						>
							详情
							<ArrowUpRight className="size-3" />
						</button>
					</td>
				);
			default:
				return <td key={key} className={cx("tnum px-2 text-right text-muted", padCell)}>-</td>;
		}
	};

	return (
		<div className="flex flex-col gap-5">
			<TopLoadingBar active={loading} />

			<PageHead
				title={`${TERMINOLOGY.entitySingular}台账`}
				meta={
					<>
						<span className="tnum">基准日 {dataDate}</span>
						<span className="h-2.5 w-px bg-rule" />
						<span className="tnum">共 {num(total)} 个节点</span>
					</>
				}
			>
				<Button variant="outline" icon={<Columns3 className="size-3.5" />} onClick={() => colPrefs.setCustomizerOpen(true)}>
					自定义列 ({colPrefs.visibleCols.length})
				</Button>
			</PageHead>

			{/* 筛选条 */}
			<Card className="p-3.5">
				<div className="flex flex-wrap items-center gap-2.5">
					<SearchableSelect
						value={groupFilter}
						onChange={(v) => {
							setGroupFilter(v);
							setPage(1);
							syncUrl(v, healthFilter, keyword);
						}}
						options={groupOptions}
						emptyLabel={`全部${TERMINOLOGY.groupLabel}`}
						placeholder={`搜索${TERMINOLOGY.groupLabel}…`}
						className="w-full sm:w-[210px]"
					/>

					<Select
						ariaLabel="按健康状态筛选"
						value={healthFilter}
						onChange={(v) => {
							setHealthFilter(v);
							setPage(1);
							syncUrl(groupFilter, v, keyword);
						}}
						options={HEALTH_OPTIONS}
						className="w-full sm:w-[140px]"
					/>

					<div className="relative min-w-[200px] flex-1">
						<Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-quiet" aria-hidden="true" />
						<input
							type="search"
							aria-label="搜索节点名称、ID 或负责人"
							value={keyword}
							onChange={(e) => {
								const val = e.target.value;
								setKeyword(val);
								setPage(1);
								syncUrl(groupFilter, healthFilter, val);
							}}
							placeholder={`搜索${TERMINOLOGY.entitySingular}名称、ID 或负责人…`}
							className="min-h-9 w-full rounded-[5px] border border-rule bg-panel pr-3 pl-8 text-sm text-ink placeholder:text-faint focus:border-primary focus:outline-none"
						/>
					</div>

					{groupFilter || healthFilter || keyword ? (
						<Button
							size="sm"
							variant="quiet"
							onClick={() => {
								setGroupFilter("");
								setHealthFilter("");
								setKeyword("");
								setPage(1);
								syncUrl("", "", "");
							}}
						>
							重置筛选
						</Button>
					) : null}
				</div>
			</Card>

			{/* 数据台账表 */}
			<Card pad={false} className="overflow-hidden">
				{loading && rows.length === 0 ? (
					<TableSkeleton rows={8} cols={7} />
				) : rows.length === 0 ? (
					<Empty
						title={`暂无符合条件的${TERMINOLOGY.entitySingular}`}
						hint="可尝试清空筛选条件或切换顶部基准数据日。"
					/>
				) : (
					<div className="wb-scroll-fade-x overflow-x-auto">
						<table className="w-full min-w-[760px] border-collapse text-table">
							<thead className="border-b border-rule bg-raised/55 text-quiet">
								<tr>{colPrefs.visibleCols.map((k) => renderColHeader(k))}</tr>
							</thead>
							<tbody className="divide-y divide-rule-soft">
								{rows.map((row) => (
									<tr
										key={row.entity_id}
										onClick={() => openDetailDrawer(row)}
										className="wb-long-row cursor-pointer transition-colors hover:bg-raised/45"
									>
										{colPrefs.visibleCols.map((k) => renderColCell(row, k))}
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</Card>

			<ColumnCustomizer
				open={colPrefs.customizerOpen}
				onClose={() => colPrefs.setCustomizerOpen(false)}
				scope="entity_ledger"
				fields={colPrefs.fields}
				presets={colPrefs.presets}
				defaultCols={colPrefs.defaultCols}
				visibleCols={colPrefs.visibleCols}
				activePreset={colPrefs.activePreset}
				density={colPrefs.density}
				onApplyCols={colPrefs.applyCols}
				onDensityChange={colPrefs.updateDensity}
				savedViews={colPrefs.savedViews}
				onSaveView={colPrefs.saveNamedView}
				onApplySavedView={colPrefs.applySavedView}
				onDeleteSavedView={colPrefs.deleteSavedView}
			/>

			<Drawer
				open={Boolean(selectedEntity)}
				onClose={() => setSelectedEntity(null)}
				title={selectedEntity?.entity_name || ""}
				scrollResetKey={selectedEntity?.entity_id}
				subtitle={
					selectedEntity ? (
						<span className="flex flex-wrap items-center gap-2">
							<span>{selectedEntity.group_name}</span>
							<span>·</span>
							<span className="tnum">{selectedEntity.entity_id}</span>
							<Pill tone={healthStatusTone(selectedEntity.health_status)}>{selectedEntity.health_status}</Pill>
						</span>
					) : null
				}
				footer={
					selectedEntity ? (
						<div className="flex items-center justify-between gap-2">
							<Button
								size="sm"
								variant="outline"
								icon={<Bot className="size-3.5" />}
								onClick={() => {
									addAttachedObject({
										type: "entity",
										id: selectedEntity.entity_id,
										label: selectedEntity.entity_name,
										subtitle: selectedEntity.group_name,
										route: `/entities/${encodeURIComponent(selectedEntity.entity_id)}`,
									});
									navigate("/copilot");
								}}
							>
								带入助手分析
							</Button>
							<Button
								size="sm"
								variant="primary"
								icon={<ArrowUpRight className="size-3.5" />}
								onClick={() => navigate(`/entities/${encodeURIComponent(selectedEntity.entity_id)}`)}
							>
								查看 14 日详情页
							</Button>
						</div>
					) : null
				}
			>
				{selectedEntity ? (
					<div className="flex flex-col gap-5">
						<dl className="grid grid-cols-2 gap-3 rounded-[6px] border border-rule-soft bg-surface p-3.5 text-sm">
							<div>
								<dt className="text-quiet">{TERMINOLOGY.primaryMetricLabel}</dt>
								<dd className="tnum mt-0.5 text-body font-semibold text-ink">{money(selectedEntity.primary_metric, 2)}</dd>
							</div>
							<div>
								<dt className="text-quiet">{TERMINOLOGY.outputMetricLabel}</dt>
								<dd className="tnum mt-0.5 text-body font-semibold text-ink">{num(selectedEntity.output_count)}</dd>
							</div>
							<div>
								<dt className="text-quiet">{TERMINOLOGY.targetMetricLabel}</dt>
								<dd className={cx("tnum mt-0.5 text-body font-semibold", metricToneClass(selectedEntity.unit_cost, selectedEntity.target_value))}>
									{unitCostCell(selectedEntity.unit_cost)}
								</dd>
							</div>
							<div>
								<dt className="text-quiet">7 日滚动单位成本</dt>
								<dd className="tnum mt-0.5 text-body font-semibold text-ink">{unitCostCell(selectedEntity.rolling_7d_cost)}</dd>
							</div>
						</dl>

						<div className="rounded-[6px] border border-rule-soft bg-panel p-3.5">
							<div className="text-sm font-semibold text-ink">系统规则判定</div>
							<div className="mt-1.5 text-sm text-muted">
								建议动作：<strong className="text-ink">{selectedEntity.recommended_action || "正常保持"}</strong>
							</div>
							{selectedEntity.rule_hit ? (
								<div className="mt-1 text-xs text-quiet">命中规则：{selectedEntity.rule_hit}</div>
							) : null}
						</div>

						{canEditRules ? (
							<div className="rounded-[6px] border border-rule-soft bg-panel p-3.5">
								<div className="text-sm font-semibold text-ink">调整{TERMINOLOGY.thresholdLabel}</div>
								<div className="mt-2 flex items-center gap-2">
									<Input
										ariaLabel={TERMINOLOGY.thresholdLabel}
										inputMode="decimal"
										value={targetDraft}
										onChange={setTargetDraft}
										placeholder="输入目标阈值数值"
									/>
									<Button size="sm" variant="primary" disabled={savingTarget} onClick={() => void handleSaveTarget()}>
										{savingTarget ? "保存中…" : "更新阈值"}
									</Button>
								</div>
							</div>
						) : null}

						<div className="rounded-[6px] border border-rule-soft bg-panel p-3.5">
							<div className="flex items-center gap-1.5 text-sm font-semibold text-ink">
								<ShieldCheck className="size-4 text-primary" aria-hidden="true" />
								<span>创建{TERMINOLOGY.waiverLabel}</span>
							</div>
							<p className="mt-1 text-xs text-quiet">保护期内将暂不触发自动降调或熔断建议。</p>
							<div className="mt-2.5 flex flex-col gap-2.5">
								<Field label="保护原因">
									<Input value={waiverReason} onChange={setWaiverReason} placeholder="例如：业务活动保护期 / 新节点冷启动观察" />
								</Field>
								<div className="flex items-end gap-2">
									<Field label="保护天数" className="w-28">
										<Select
											value={waiverDays}
											onChange={setWaiverDays}
											options={[
												{ value: "1", label: "1 天" },
												{ value: "3", label: "3 天" },
												{ value: "7", label: "7 天" },
												{ value: "14", label: "14 天" },
											]}
										/>
									</Field>
									<Button
										size="md"
										variant="outline"
										disabled={waiverBusy || !waiverReason.trim()}
										onClick={() => void handleCreateWaiver()}
									>
										{waiverBusy ? "提交中…" : "添加豁免"}
									</Button>
								</div>
							</div>
						</div>
					</div>
				) : null}
			</Drawer>
		</div>
	);
}
