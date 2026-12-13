import { BarChart3, Check, Download } from "lucide-react";
import { useEffect, useState } from "react";
import { TERMINOLOGY } from "../../config/brand";
import { MetricTrendChart, RankBars, StackedBarTrend } from "../charts";
import { Pill } from "../ui";

export interface AgentChartPayload {
	chartType: "trend" | "rank" | "stacked" | "health_dist";
	title: string;
	subtitle?: string;
	target?: number;
	valueUnit?: string;
	trendData?: Array<{ date: string; primaryMetric: number; unitCost: number; outputCount?: number }>;
	rankRows?: Array<{ label: string; value: number; note?: string }>;
	stackedSeries?: string[];
	stackedRows?: Array<Record<string, string | number>>;
	insight?: string;
}

function escapeCsv(v: string | number | undefined): string {
	const s = v === undefined || v === null ? "" : String(v);
	const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
	return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

function downloadChartCsv(payload: AgentChartPayload) {
	let headers: string[] = [];
	let rows: Array<Array<string | number | undefined>> = [];

	if (payload.chartType === "trend" && payload.trendData?.length) {
		headers = ["日期", TERMINOLOGY.primaryMetricLabel, TERMINOLOGY.targetMetricLabel, TERMINOLOGY.outputMetricLabel];
		rows = payload.trendData.map((d) => [
			d.date,
			d.primaryMetric,
			d.unitCost < 0 ? TERMINOLOGY.zeroOutputLabel : d.unitCost,
			d.outputCount ?? "",
		]);
	} else if ((payload.chartType === "rank" || payload.chartType === "health_dist") && payload.rankRows?.length) {
		headers = ["维度", `数值(${payload.valueUnit || "元"})`, "备注"];
		rows = payload.rankRows.map((r) => [r.label, r.value, r.note ?? ""]);
	} else if (payload.chartType === "stacked" && payload.stackedRows?.length) {
		const series = payload.stackedSeries ?? [];
		headers = ["日期", ...series];
		rows = payload.stackedRows.map((r) => [r.date, ...series.map((s) => r[s] ?? 0)]);
	}

	if (headers.length === 0) return;
	const csv = [headers.map(escapeCsv).join(","), ...rows.map((r) => r.map(escapeCsv).join(","))].join("\n");
	const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = `${payload.title || "运营图表"}.csv`;
	document.body.appendChild(a);
	a.click();
	a.remove();
	window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const CHART_TYPE_LABEL: Record<AgentChartPayload["chartType"], string> = {
	trend: "双轴趋势",
	rank: "排行对比",
	stacked: "堆叠趋势",
	health_dist: "健康分布",
};

function healthToneClass(label: string): string {
	if (label.includes("正常") || label.includes("达标")) return "bg-positive";
	if (label.includes("严重") || label.includes("无产出") || label.includes("超标")) return "bg-negative";
	if (label.includes("偏高") || label.includes("略超")) return "bg-warn";
	return "bg-primary";
}

export function AgentChartCard({ payload }: { payload: AgentChartPayload }) {
	const [csvSaved, setCsvSaved] = useState(false);

	useEffect(() => {
		if (!csvSaved) return;
		const t = window.setTimeout(() => setCsvSaved(false), 1800);
		return () => window.clearTimeout(t);
	}, [csvSaved]);

	const unit = payload.valueUnit || "元";
	const fmtValue = (v: number) => {
		if (unit === "元" || unit === "¥") {
			return v >= 10000 ? `¥${(v / 10000).toFixed(2)}w` : `¥${v.toFixed(0)}`;
		}
		return `${v}${unit}`;
	};

	const hasData =
		(payload.chartType === "trend" && (payload.trendData?.length ?? 0) > 0) ||
		((payload.chartType === "rank" || payload.chartType === "health_dist") && (payload.rankRows?.length ?? 0) > 0) ||
		(payload.chartType === "stacked" &&
			(payload.stackedRows?.length ?? 0) > 0 &&
			(payload.stackedSeries?.length ?? 0) > 0);

	return (
		<div data-testid="agent-chart-card" className="@container my-2.5 overflow-hidden rounded-[6px] border border-rule bg-panel">
			<div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule-soft bg-raised/50 px-3.5 py-2">
				<div className="flex min-w-0 items-center gap-2">
					<BarChart3 className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
					<div className="min-w-0">
						<div className="truncate text-sm font-semibold text-ink" title={payload.title}>
							{payload.title}
						</div>
						{payload.subtitle ? (
							<div className="truncate text-table text-quiet" title={payload.subtitle}>
								{payload.subtitle}
							</div>
						) : null}
					</div>
				</div>
				<div className="flex shrink-0 items-center gap-2">
					<Pill tone="neutral">{CHART_TYPE_LABEL[payload.chartType] || "图表"}</Pill>
					{hasData ? (
						<button
							type="button"
							onClick={() => {
								downloadChartCsv(payload);
								setCsvSaved(true);
							}}
							className="inline-flex items-center gap-1 rounded-[4px] border border-rule bg-panel px-2 py-0.5 text-table font-medium text-muted transition-colors hover:border-primary hover:text-primary"
						>
							{csvSaved ? <Check className="size-3 text-positive" aria-hidden="true" /> : <Download className="size-3" aria-hidden="true" />}
							{csvSaved ? "已导出" : "CSV"}
						</button>
					) : null}
				</div>
			</div>

			<div className="p-3.5">
				{!hasData ? (
					<div className="py-6 text-center text-sm text-quiet">暂无可绘制数据点</div>
				) : payload.chartType === "trend" && payload.trendData ? (
					<MetricTrendChart
						data={payload.trendData.map((d) => ({
							...d,
							outputCount: d.outputCount,
							unitCost: d.unitCost < 0 || (d.primaryMetric > 0 && d.outputCount === 0) ? null : d.unitCost,
						}))}
						height={210}
						target={payload.target}
						showPrimary
						interactiveLegend
					/>
				) : payload.chartType === "stacked" && payload.stackedRows && payload.stackedSeries ? (
					<StackedBarTrend rows={payload.stackedRows} series={payload.stackedSeries} height={200} />
				) : payload.chartType === "health_dist" && payload.rankRows ? (
					<div className="flex flex-col gap-2.5">
						{(() => {
							const maxVal = Math.max(1, ...payload.rankRows.map((r) => r.value));
							return payload.rankRows.map((row) => (
								<div
									key={row.label}
									className="grid grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-0.5 @[520px]:flex @[520px]:items-center"
								>
									<div title={row.label} className="w-[72px] shrink-0 truncate text-sm font-medium text-ink @[520px]:w-[76px]">
										{row.label}
									</div>
									<div className="relative h-2 min-w-12 flex-1 overflow-hidden rounded-[2px] bg-rule-soft">
										<div
											className={`h-full rounded-[2px] ${healthToneClass(row.label)}`}
											style={{
												width: row.value <= 0 ? "0%" : `${Math.max(3, Math.min(100, (row.value / maxVal) * 100))}%`,
											}}
										/>
									</div>
									<div className="tnum min-w-14 shrink-0 text-right text-sm font-semibold whitespace-nowrap text-ink">
										{fmtValue(row.value)}
									</div>
									{row.note ? (
										<div
											title={row.note}
											className="tnum col-span-3 truncate text-right text-table whitespace-nowrap text-quiet @[520px]:w-40 @[520px]:shrink-0"
										>
											{row.note}
										</div>
									) : null}
								</div>
							));
						})()}
					</div>
				) : payload.rankRows ? (
					<RankBars rows={payload.rankRows} valueLabel={fmtValue} noteClassName="w-28 @[560px]:w-44" />
				) : null}

				{payload.insight ? (
					<div className="mt-3 border-t border-rule-soft pt-2.5 text-sm leading-relaxed text-muted">{payload.insight}</div>
				) : null}
			</div>
		</div>
	);
}
