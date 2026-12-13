import {
	ArrowDown,
	ArrowUp,
	ArrowUpDown,
	ArrowUpRight,
	BarChart3,
	ChevronRight,
	Download,
	TableProperties,
} from "lucide-react";
import { useId, useMemo, useState } from "react";
import type { ApiCrossAnalyticsResp, ApiCrossAnalyticsRow } from "../../api/agent";
import { TERMINOLOGY } from "../../config/brand";
import { MetricTrendChart, RankBars } from "../charts";

type SortCol =
	| "label"
	| "primary_metric"
	| "output_count"
	| "unit_cost"
	| "zero_output_volume"
	| "overrun_volume"
	| "efficiency_rate"
	| "conversion_rate";

type ChartMetric = "primary_metric" | "zero_output_volume" | "overrun_volume" | "output_count";

const textCollator = new Intl.Collator("zh-Hans-CN", { numeric: true, sensitivity: "base" });

function fmtMoney(v: number | undefined | null): string {
	const n = Number(v);
	if (!Number.isFinite(n)) return "--";
	if (Math.abs(n) >= 10000) return `¥${(n / 10000).toFixed(2)}w`;
	return `¥${n.toFixed(n >= 100 ? 0 : 2)}`;
}

function fmtFixed(v: number | undefined | null, digits: number): string {
	const n = Number(v);
	return Number.isFinite(n) ? n.toFixed(digits) : (0).toFixed(digits);
}

function fmtUnitCost(unitCost: number | undefined | null, primaryMetric: number | undefined | null, outputCount: number | undefined | null): string {
	const uc = Number(unitCost ?? 0);
	const pm = Number(primaryMetric ?? 0);
	const oc = Number(outputCount ?? 0);
	if (uc < 0 || (pm > 0 && oc <= 0)) return TERMINOLOGY.zeroOutputLabel;
	if (!Number.isFinite(uc) || uc === 0) return "--";
	return `¥${uc.toFixed(1)}`;
}

function resolveInitialSortCol(payload: ApiCrossAnalyticsResp): SortCol {
	const sb = (payload.sort_by || "").toLowerCase();
	if (sb === "data_date" || payload.chart_suggestion === "trend") return "label";
	const allowed: SortCol[] = [
		"primary_metric",
		"output_count",
		"unit_cost",
		"zero_output_volume",
		"overrun_volume",
		"efficiency_rate",
		"conversion_rate",
	];
	if (allowed.includes(sb as SortCol)) return sb as SortCol;
	return "primary_metric";
}

function resolveInitialSortDir(payload: ApiCrossAnalyticsResp, initialCol: SortCol): "asc" | "desc" {
	const so = (payload.sort_order || "").toLowerCase();
	if (so === "asc" || so === "desc") return so;
	return initialCol === "label" ? "asc" : "desc";
}

function resolveInitialChartMetric(payload: ApiCrossAnalyticsResp): ChartMetric {
	const sb = (payload.sort_by || "").toLowerCase();
	if (sb === "zero_output_volume" || sb === "overrun_volume" || sb === "output_count") {
		return sb;
	}
	return "primary_metric";
}

function escapeCsvCell(v: string | number | undefined): string {
	const s = v === undefined || v === null ? "" : String(v);
	const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
	return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

function downloadAnalyticsCsv(payload: ApiCrossAnalyticsResp, rows: ApiCrossAnalyticsRow[]) {
	const hasSecondary = (payload.dimensions?.length ?? 0) > 1;
	const dim1Title = payload.dimension_labels?.[0] || payload.dimensions?.[0] || "主维度";
	const dim2Title = payload.dimension_labels?.[1] || payload.dimensions?.[1] || "次维度";
	const headers = [
		dim1Title,
		...(hasSecondary ? [dim2Title] : []),
		TERMINOLOGY.primaryMetricLabel,
		"占比(%)",
		TERMINOLOGY.outputMetricLabel,
		TERMINOLOGY.targetMetricLabel,
		`${TERMINOLOGY.zeroOutputLabel}规模`,
		"超标规模",
		"效率率(%)",
		"达成率(%)",
	];
	const csvRows = rows.map((r) => [
		r.dim_label || r.dim_key,
		...(hasSecondary ? [r.secondary_label || r.secondary_key || ""] : []),
		r.primary_metric,
		r.metric_share_pct,
		r.output_count,
		r.unit_cost < 0 ? TERMINOLOGY.zeroOutputLabel : r.unit_cost,
		r.zero_output_volume,
		r.overrun_volume,
		r.efficiency_rate,
		r.conversion_rate,
	]);
	const csv = [headers.map(escapeCsvCell).join(","), ...csvRows.map((row) => row.map(escapeCsvCell).join(","))].join("\n");
	const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = `多维分析_${(payload.dimensions || []).join("_")}_${payload.start_date || "最新"}.csv`;
	document.body.appendChild(a);
	a.click();
	a.remove();
	window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const ANALYTICS_PARAM_LABELS: Record<string, string> = {
	start_date: "开始日期",
	end_date: "结束日期",
	group_name: TERMINOLOGY.groupLabel,
	owner: "负责人",
	entity_id: "节点 ID",
	min_volume: "最低投入",
	only_zero_output: `仅看${TERMINOLOGY.zeroOutputLabel}`,
	limit: "展示条数",
	days: "统计天数",
	sort_by: "排序指标",
	sort_order: "排序方向",
	dimensions: "统计维度",
};

function formatParamValue(v: unknown): string {
	if (typeof v === "boolean") return v ? "是" : "否";
	if (Array.isArray(v)) return v.map((x) => String(x)).join("、");
	return String(v);
}

export function AgentAnalyticsCard({
	payload,
	onNavigate,
}: {
	payload: ApiCrossAnalyticsResp;
	onNavigate: (route: string) => void;
}) {
	const captionId = useId();
	const initialSortCol = resolveInitialSortCol(payload);
	const [viewMode, setViewMode] = useState<"both" | "table" | "chart">(() =>
		payload.chart_suggestion === "trend" ? "chart" : "table",
	);
	const [showAllRows, setShowAllRows] = useState(false);
	const [chartMetric, setChartMetric] = useState<ChartMetric>(() => resolveInitialChartMetric(payload));
	const [sortCol, setSortCol] = useState<SortCol>(initialSortCol);
	const [sortDir, setSortDir] = useState<"asc" | "desc">(() => resolveInitialSortDir(payload, initialSortCol));

	const rows = useMemo(() => (Array.isArray(payload.rows) ? payload.rows : []), [payload.rows]);
	const hasSecondary = (payload.dimensions?.length ?? 0) > 1;
	const dim1Title = payload.dimension_labels?.[0] || payload.dimensions?.[0] || "维度";
	const dim2Title = payload.dimension_labels?.[1] || payload.dimensions?.[1] || "";

	const sortedRows = useMemo(() => {
		const copy = [...rows];
		const factor = sortDir === "asc" ? 1 : -1;
		copy.sort((a, b) => {
			if (sortCol === "label") {
				return factor * textCollator.compare(a.dim_label || a.dim_key, b.dim_label || b.dim_key);
			}
			if (sortCol === "unit_cost") {
				const aBlank = a.unit_cost === 0 && a.output_count <= 0;
				const bBlank = b.unit_cost === 0 && b.output_count <= 0;
				if (aBlank && bBlank) return 0;
				if (aBlank) return 1;
				if (bBlank) return -1;
				const va = a.unit_cost < 0 ? 1e12 : a.unit_cost;
				const vb = b.unit_cost < 0 ? 1e12 : b.unit_cost;
				return factor * (va - vb);
			}
			return factor * ((Number(a[sortCol]) || 0) - (Number(b[sortCol]) || 0));
		});
		return copy;
	}, [rows, sortCol, sortDir]);

	const handleSort = (col: SortCol) => {
		if (sortCol === col) {
			setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
		} else {
			setSortCol(col);
			setSortDir(col === "label" ? "asc" : "desc");
		}
	};

	const totals = payload.totals ?? {
		primary_metric: 0,
		output_count: 0,
		unit_cost: 0,
		weighted_target: 0,
		zero_output_volume: 0,
		zero_output_ratio: 0,
		overrun_volume: 0,
		efficiency_rate: 0,
		conversion_rate: 0,
		group_count: rows.length,
		truncated: false,
	};
	const trace = payload.trace;

	const trendPoints = useMemo(() => {
		if (payload.chart_suggestion !== "trend") return [];
		return [...rows]
			.sort((a, b) => a.dim_key.localeCompare(b.dim_key))
			.map((r) => ({
				date: r.dim_key,
				primaryMetric: r.primary_metric,
				unitCost: r.unit_cost < 0 || (r.primary_metric > 0 && r.output_count <= 0) ? null : r.unit_cost,
				outputCount: r.output_count,
			}));
	}, [payload.chart_suggestion, rows]);

	const rankRows = useMemo(() => {
		const metricLabel = (r: ApiCrossAnalyticsRow) => {
			const ucText = fmtUnitCost(r.unit_cost, r.primary_metric, r.output_count);
			if (chartMetric === "zero_output_volume") {
				return `占比 ${fmtFixed(r.zero_output_ratio, 1)}% · ${ucText}`;
			}
			if (chartMetric === "overrun_volume") {
				return `产出 ${Math.round(Number(r.output_count ?? 0))} · ${ucText}`;
			}
			if (chartMetric === "output_count") {
				return `${TERMINOLOGY.primaryMetricLabel} ${fmtMoney(r.primary_metric)} · ${ucText}`;
			}
			return `产出 ${Math.round(Number(r.output_count ?? 0))} · ${ucText}`;
		};
		return [...rows]
			.sort((a, b) => (Number(b[chartMetric]) || 0) - (Number(a[chartMetric]) || 0))
			.slice(0, 10)
			.map((r) => ({
				label: hasSecondary
					? `${r.dim_label || r.dim_key} · ${r.secondary_label || r.secondary_key || ""}`
					: r.dim_label || r.dim_key,
				value: Number(r[chartMetric]) || 0,
				note: metricLabel(r),
			}));
	}, [rows, chartMetric, hasSecondary]);

	const visibleRows = useMemo(
		() => (showAllRows ? sortedRows : sortedRows.slice(0, 8)),
		[sortedRows, showAllRows],
	);

	const sortBtn = (col: SortCol, label: string, alignRight = true) => {
		const active = sortCol === col;
		return (
			<th
				scope="col"
				aria-sort={active ? (sortDir === "asc" ? "ascending" : "descending") : "none"}
				className={`p-0 font-medium whitespace-nowrap ${alignRight ? "text-right" : "text-left"}`}
			>
				<button
					type="button"
					aria-description="点击按此列排序"
					onClick={() => handleSort(col)}
					className={`inline-flex min-h-7 w-full items-center gap-1 px-2 py-1 text-table font-medium transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-primary ${
						alignRight ? "justify-end" : "justify-start"
					} ${active ? "text-primary" : "text-quiet"}`}
				>
					<span>{label}</span>
					{active ? (
						sortDir === "asc" ? (
							<ArrowUp className="size-3 shrink-0" aria-hidden="true" />
						) : (
							<ArrowDown className="size-3 shrink-0" aria-hidden="true" />
						)
					) : (
						<ArrowUpDown className="size-3 shrink-0 opacity-45" aria-hidden="true" />
					)}
				</button>
			</th>
		);
	};

	return (
		<div data-testid="agent-analytics-card" className="@container my-2.5 overflow-hidden rounded-[6px] border border-rule bg-panel">
			<div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule-soft bg-raised/50 px-3.5 py-2">
				<div className="flex min-w-0 items-center gap-2">
					<TableProperties className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
					<div className="min-w-0">
						<div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-ink">
							<span>
								多维数据拆解：{dim1Title}
								{hasSecondary ? ` × ${dim2Title}` : ""}
							</span>
							<span className="tnum text-table font-normal text-quiet">
								({payload.start_date}
								{payload.end_date && payload.end_date !== payload.start_date ? ` ~ ${payload.end_date}` : ""})
							</span>
						</div>
					</div>
				</div>
				<div className="flex flex-wrap items-center gap-1.5">
					<div role="group" aria-label="切换表格或图表视图" className="inline-flex overflow-hidden rounded-[4px] border border-rule bg-panel text-table">
						{(
							[
								["table", "明细表"],
								["chart", "图表"],
								["both", "表+图"],
							] as const
						).map(([m, txt]) => (
							<button
								key={m}
								type="button"
								onClick={() => setViewMode(m)}
								className={`px-2 py-0.5 transition-colors ${
									viewMode === m ? "bg-primary-soft font-semibold text-primary" : "text-muted hover:text-ink"
								}`}
							>
								{txt}
							</button>
						))}
					</div>
					{rows.length > 0 ? (
						<button
							type="button"
							onClick={() => downloadAnalyticsCsv(payload, sortedRows)}
							className="inline-flex items-center gap-1 rounded-[4px] border border-rule bg-panel px-2 py-0.5 text-table font-medium text-muted transition-colors hover:border-primary hover:text-primary"
						>
							<Download className="size-3" aria-hidden="true" />
							CSV
						</button>
					) : null}
				</div>
			</div>

			<dl className="grid grid-cols-2 divide-x divide-y divide-rule-soft border-b border-rule-soft bg-surface/60 @[640px]:grid-cols-5 @[640px]:divide-y-0">
				<div className="px-3 py-2">
					<dt className="text-table text-quiet">总{TERMINOLOGY.primaryMetricLabel}</dt>
					<dd className="tnum mt-0.5 text-sm font-semibold text-ink">{fmtMoney(totals.primary_metric)}</dd>
				</div>
				<div className="px-3 py-2">
					<dt className="text-table text-quiet">{TERMINOLOGY.outputMetricLabel} / {TERMINOLOGY.targetMetricLabel}</dt>
					<dd className="tnum mt-0.5 text-sm font-semibold text-ink">
						{Math.round(Number(totals.output_count ?? 0))} ·{" "}
						<span className={Number(totals.unit_cost ?? 0) < 0 ? "text-negative" : "text-primary"}>
							{fmtUnitCost(totals.unit_cost, totals.primary_metric, totals.output_count)}
						</span>
					</dd>
				</div>
				<div className="px-3 py-2">
					<dt className="text-table text-quiet">{TERMINOLOGY.zeroOutputLabel}投入 (占比)</dt>
					<dd className="tnum mt-0.5 text-sm font-semibold text-negative">
						{fmtMoney(totals.zero_output_volume)} ({fmtFixed(totals.zero_output_ratio, 1)}%)
					</dd>
				</div>
				<div className="px-3 py-2">
					<dt className="text-table text-quiet">超标规模</dt>
					<dd className="tnum mt-0.5 text-sm font-semibold text-warn">{fmtMoney(totals.overrun_volume)}</dd>
				</div>
				<div className="col-span-2 px-3 py-2 @[640px]:col-span-1">
					<dt className="text-table text-quiet">效率率 / 达成率</dt>
					<dd className="tnum mt-0.5 text-sm font-semibold text-ink">
						{fmtFixed(totals.efficiency_rate, 2)}% / {fmtFixed(totals.conversion_rate, 2)}%
					</dd>
				</div>
			</dl>

			{rows.length === 0 ? (
				<div className="px-4 py-6 text-center text-sm text-quiet">当前筛选与权限范围内暂无明细数据</div>
			) : null}

			{rows.length > 0 && (viewMode === "both" || viewMode === "chart") ? (
				<div className="border-b border-rule-soft p-3.5">
					<div className="mb-2 flex flex-wrap items-center justify-between gap-2">
						<span className="flex items-center gap-1.5 text-table font-medium text-muted">
							<BarChart3 className="size-3.5 text-primary" aria-hidden="true" />
							{payload.chart_suggestion === "trend" ? "分日投入与单位成本趋势图" : `按 ${dim1Title} 对比（前 10 项）`}
						</span>
						{payload.chart_suggestion !== "trend" ? (
							<div className="flex items-center gap-1 text-table">
								{(
									[
										["primary_metric", TERMINOLOGY.primaryMetricLabel],
										["zero_output_volume", TERMINOLOGY.zeroOutputLabel],
										["overrun_volume", "超标"],
										["output_count", TERMINOLOGY.outputMetricLabel],
									] as const
								).map(([mk, ml]) => (
									<button
										key={mk}
										type="button"
										onClick={() => setChartMetric(mk)}
										className={`rounded px-1.5 py-0.5 transition-colors ${
											chartMetric === mk ? "bg-primary-soft font-medium text-primary" : "text-quiet hover:text-ink"
										}`}
									>
										{ml}
									</button>
								))}
							</div>
						) : null}
					</div>
					{payload.chart_suggestion === "trend" ? (
						<MetricTrendChart
							data={trendPoints}
							height={190}
							target={totals.weighted_target > 0 ? totals.weighted_target : undefined}
							showPrimary
						/>
					) : (
						<RankBars
							rows={rankRows}
							valueLabel={(v) => (chartMetric === "output_count" ? `${Math.round(v)}` : fmtMoney(v))}
							noteClassName="w-28 @[560px]:w-40"
						/>
					)}
				</div>
			) : null}

			{rows.length > 0 && (viewMode === "both" || viewMode === "table") ? (
				<div>
					<div
						tabIndex={0}
						role="region"
						aria-labelledby={captionId}
						className="wb-scroll-fade-x overflow-x-auto focus-visible:outline-2 focus-visible:outline-primary"
					>
						<table className="w-full min-w-[640px] border-collapse text-table">
							<caption id={captionId} className="sr-only">
								多维数据拆解明细表：{dim1Title}
								{hasSecondary ? ` 与 ${dim2Title}` : ""}
							</caption>
							<thead className="border-b border-rule bg-raised">
								<tr>
									{sortBtn("label", dim1Title, false)}
									{hasSecondary ? (
										<th scope="col" className="px-2 py-1.5 text-left font-medium whitespace-nowrap text-quiet">
											{dim2Title}
										</th>
									) : null}
									{sortBtn("primary_metric", TERMINOLOGY.primaryMetricLabel)}
									{sortBtn("output_count", TERMINOLOGY.outputMetricLabel)}
									{sortBtn("unit_cost", TERMINOLOGY.targetMetricLabel)}
									{sortBtn("zero_output_volume", `${TERMINOLOGY.zeroOutputLabel}规模`)}
									{sortBtn("overrun_volume", "超标规模")}
									{sortBtn("efficiency_rate", "效率率")}
									{sortBtn("conversion_rate", "达成率")}
								</tr>
							</thead>
							<tbody>
								{visibleRows.map((r, idx) => (
									<tr key={`${r.dim_key}|${r.secondary_key || ""}|${idx}`} className="border-t border-rule-soft transition-colors hover:bg-raised/40">
										<th scope="row" className="max-w-[200px] px-2 py-1.5 text-left font-medium text-ink">
											<div className="flex items-center gap-1">
												<span className="truncate" title={r.dim_label || r.dim_key}>
													{r.dim_label || r.dim_key}
												</span>
												{r.route ? (
													<button
														type="button"
														onClick={() => onNavigate(r.route!)}
														aria-label={`查看 ${r.dim_label || r.dim_key} 详情`}
														className="shrink-0 rounded p-0.5 text-quiet hover:bg-primary-soft hover:text-primary"
													>
														<ArrowUpRight className="size-3" aria-hidden="true" />
													</button>
												) : null}
											</div>
										</th>
										{hasSecondary ? (
											<td className="max-w-[140px] truncate px-2 py-1.5 text-muted" title={r.secondary_label || r.secondary_key}>
												{r.secondary_label || r.secondary_key || "-"}
											</td>
										) : null}
										<td className="tnum px-2 py-1.5 text-right font-medium text-ink">
											{fmtMoney(r.primary_metric)}
											<span className="ml-1 text-table text-quiet">({fmtFixed(r.metric_share_pct, 0)}%)</span>
										</td>
										<td className="tnum px-2 py-1.5 text-right text-ink">{Math.round(Number(r.output_count ?? 0))}</td>
										<td
											className={`tnum px-2 py-1.5 text-right font-medium ${
												Number(r.unit_cost ?? 0) < 0 || (Number(r.primary_metric ?? 0) > 0 && Number(r.output_count ?? 0) <= 0)
													? "text-negative"
													: Number(r.unit_cost ?? 0) === 0 && Number(r.output_count ?? 0) <= 0
														? "text-quiet"
														: r.target_ratio_pct == null
															? "text-ink"
															: r.target_ratio_pct > 105
																? "text-warn"
																: "text-positive"
											}`}
										>
											{fmtUnitCost(r.unit_cost, r.primary_metric, r.output_count)}
										</td>
										<td className={`tnum px-2 py-1.5 text-right ${Number(r.zero_output_volume ?? 0) > 0 ? "text-negative" : "text-quiet"}`}>
											{Number(r.zero_output_volume ?? 0) > 0 ? fmtMoney(r.zero_output_volume) : "¥0"}
										</td>
										<td className={`tnum px-2 py-1.5 text-right ${Number(r.overrun_volume ?? 0) > 0 ? "text-warn" : "text-quiet"}`}>
											{Number(r.overrun_volume ?? 0) > 0 ? fmtMoney(r.overrun_volume) : "¥0"}
										</td>
										<td className="tnum px-2 py-1.5 text-right text-muted">{fmtFixed(r.efficiency_rate, 2)}%</td>
										<td className="tnum px-2 py-1.5 text-right text-muted">{fmtFixed(r.conversion_rate, 2)}%</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
					{sortedRows.length > 8 ? (
						<div className="border-t border-rule-soft bg-surface/50 px-3.5 py-1.5 text-center">
							<button
								type="button"
								onClick={() => setShowAllRows((v) => !v)}
								className="text-table font-medium text-primary hover:underline"
							>
								{showAllRows ? "收起至前 8 行" : `展开全部 ${sortedRows.length} 行`}
							</button>
						</div>
					) : null}
				</div>
			) : null}

			{trace ? (
				<details data-testid="agent-analytics-sql-trace" className="wb-accordion group border-t border-rule-soft bg-surface/65 text-table">
					<summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 px-3.5 py-2 text-quiet select-none [&::-webkit-details-marker]:hidden">
						<span className="flex items-center gap-1.5">
							<ChevronRight className="size-3.5 shrink-0 transition-transform duration-[var(--dur-fast)] group-open:rotate-90" aria-hidden="true" />
							<span className="font-medium text-muted">口径说明与查询详情</span>
						</span>
						<span className="tnum text-table text-quiet">
							共 {rows.length}/{totals.group_count} 项
							{totals.truncated ? `（最多展示 ${payload.limit} 项）` : ""}
						</span>
					</summary>
					<div className="space-y-2.5 border-t border-rule-soft px-3.5 py-2.5 text-table">
						{trace.caliber_notes?.length ? (
							<div>
								<div className="font-medium text-muted">计算口径说明</div>
								<ul className="mt-1 list-disc space-y-0.5 pl-4 text-quiet">
									{trace.caliber_notes.map((n) => (
										<li key={n}>{n}</li>
									))}
								</ul>
							</div>
						) : null}
						{trace.operator_scope || trace.source_table || (trace.bound_params && Object.keys(trace.bound_params).length > 0) ? (
							<div>
								<div className="font-medium text-muted">查询条件与范围</div>
								<div className="mt-1 flex flex-wrap gap-1.5">
									{trace.operator_scope ? (
										<span className="rounded border border-rule-soft bg-panel px-1.5 py-0.5 text-quiet">
											权限：{trace.operator_scope}
										</span>
									) : null}
									{trace.bound_params
										? Object.entries(trace.bound_params).map(([k, v]) => (
												<span key={k} className="tnum rounded border border-rule-soft bg-panel px-1.5 py-0.5 text-ink">
													{ANALYTICS_PARAM_LABELS[k] || k}：{formatParamValue(v)}
												</span>
											))
										: null}
								</div>
							</div>
						) : null}
						{trace.compiled_sql ? (
							<details className="rounded border border-rule-soft bg-panel/60 px-2.5 py-1.5">
								<summary className="cursor-pointer text-table text-quiet select-none hover:text-ink">
									查看技术查询语句（排障用）
								</summary>
								<pre className="mt-1.5 max-h-48 overflow-auto rounded border border-rule-soft bg-panel p-2 font-mono text-table leading-relaxed text-ink">
									{trace.compiled_sql}
								</pre>
							</details>
						) : null}
					</div>
				</details>
			) : null}
		</div>
	);
}
