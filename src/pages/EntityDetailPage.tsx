import { AlertTriangle, ArrowLeft, Bot, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { isAbortError } from "../api/client";
import { domainApi, type ApiEntityDetailResp } from "../api/domain";
import { CopyIdButton } from "../components/CopyIdButton";
import { DateRangeBar } from "../components/DateRangeBar";
import { Skeleton, TableSkeleton, TopLoadingBar } from "../components/MotionPrimitives";
import { PageHead } from "../components/Shell";
import { MetricTrendChart } from "../components/charts";
import { Button, Card, Empty, Kpi, KpiRow, Pill, SectionTitle } from "../components/ui";
import { TERMINOLOGY } from "../config/brand";
import { useCopilotSync } from "../data/copilotSync";
import { useStore } from "../data/store";
import { lastNFromMode, resolvePresetRange, TIMELINE_DATE_PRESETS, type DateRangeMode } from "../lib/datePresets";
import {
	cx,
	formatRatePct,
	formatRatio,
	formatSlashDate,
	healthStatusTone,
	metricToneClass,
	money,
	num,
	unitCostCell,
} from "../lib/format";

export default function EntityDetailPage() {
	const { entityId = "" } = useParams();
	const navigate = useNavigate();
	const { dataDate, dataVersion, cancelWaiver, toast } = useStore();
	const { addAttachedObject } = useCopilotSync();

	const [rangeMode, setRangeMode] = useState<DateRangeMode>("last14");
	const [startDate, setStartDate] = useState(() => resolvePresetRange("last14", { endDate: dataDate }).startDate);
	const [endDate, setEndDate] = useState(() => resolvePresetRange("last14", { endDate: dataDate }).endDate);
	const [detail, setDetail] = useState<ApiEntityDetailResp | null>(null);
	const [loading, setLoading] = useState(true);

	const loadDetail = useCallback(
		async (signal?: AbortSignal) => {
			if (!entityId) return;
			setLoading(true);
			try {
				const days = lastNFromMode(rangeMode) ?? undefined;
				const resp = await domainApi.entityDetail(
					entityId,
					{
						days,
						start_date: startDate || undefined,
						end_date: endDate || undefined,
					},
					signal,
				);
				if (!signal?.aborted) setDetail(resp);
			} catch (e) {
				if (!isAbortError(e)) toast(e instanceof Error ? e.message : "加载节点详情失败", "warn");
			} finally {
				if (!signal?.aborted) setLoading(false);
			}
		},
		[entityId, rangeMode, startDate, endDate, toast],
	);

	useEffect(() => {
		const ac = new AbortController();
		void loadDetail(ac.signal);
		return () => ac.abort();
	}, [loadDetail, dataVersion]);

	const handleModeChange = (nextMode: DateRangeMode) => {
		setRangeMode(nextMode);
		if (nextMode !== "custom") {
			const r = resolvePresetRange(nextMode, { endDate: dataDate });
			setStartDate(r.startDate);
			setEndDate(r.endDate);
		}
	};

	const entity = detail?.entity;
	const timeline = detail?.timeline ?? [];
	const alerts = detail?.alerts ?? [];
	const waivers = detail?.waivers ?? [];

	const chartData = useMemo(
		() =>
			timeline.map((d) => ({
				fullDate: d.data_date,
				date: d.data_date.slice(5),
				primaryMetric: Math.round(d.primary_metric),
				outputCount: d.output_count,
				unitCost: d.unit_cost,
				target: d.target_value,
			})),
		[timeline],
	);

	const launchCopilot = () => {
		if (!entity) return;
		addAttachedObject({
			type: "entity",
			id: entity.entity_id,
			label: entity.entity_name,
			subtitle: `${entity.group_name} · ${entity.health_status}`,
			route: `/entities/${encodeURIComponent(entity.entity_id)}`,
		});
		navigate("/copilot");
	};

	return (
		<div className="flex flex-col gap-5">
			<TopLoadingBar active={loading} />

			<div>
				<button
					type="button"
					onClick={() => navigate("/entities")}
					className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"
				>
					<ArrowLeft className="size-3.5" />
					返回{TERMINOLOGY.entitySingular}台账
				</button>

				<PageHead
					title={entity?.entity_name || entityId}
					meta={
						entity ? (
							<>
								<span className="inline-flex items-center gap-1 font-mono text-ink">
									{entity.entity_id}
									<CopyIdButton value={entity.entity_id} label="节点 ID" />
								</span>
								<span className="h-2.5 w-px bg-rule" />
								<span>{entity.group_name}</span>
								<span className="h-2.5 w-px bg-rule" />
								<span>负责人：{entity.owner || "-"}</span>
								<Pill tone={healthStatusTone(entity.health_status)}>{entity.health_status}</Pill>
							</>
						) : (
							<span>正在加载节点详情…</span>
						)
					}
				>
					<div className="flex flex-wrap items-center gap-2">
						<DateRangeBar
							compact
							mode={rangeMode}
							startDate={startDate}
							endDate={endDate}
							presets={TIMELINE_DATE_PRESETS}
							onModeChange={handleModeChange}
							onStartChange={(v) => {
								setRangeMode("custom");
								setStartDate(v);
							}}
							onEndChange={(v) => {
								setRangeMode("custom");
								setEndDate(v);
							}}
						/>
						<Button variant="primary" icon={<Bot className="size-3.5" />} disabled={!entity} onClick={launchCopilot}>
							用助手诊断此节点
						</Button>
					</div>
				</PageHead>
			</div>

			{/* KPI 摘要条 */}
			<section className="rounded-[6px] border border-rule bg-panel px-5 py-4">
				{loading && !entity ? (
					<div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
						{[0, 1, 2, 3].map((i) => (
							<Skeleton key={i} className="h-14 w-full" />
						))}
					</div>
				) : entity ? (
					<KpiRow>
						<Kpi label={`当日${TERMINOLOGY.primaryMetricLabel}`} value={money(entity.primary_metric, 2)} />
						<Kpi label={`当日${TERMINOLOGY.outputMetricLabel}`} value={num(entity.output_count)} />
						<Kpi
							label={TERMINOLOGY.targetMetricLabel}
							value={
								<span className={metricToneClass(entity.unit_cost, entity.target_value)}>
									{unitCostCell(entity.unit_cost)}
								</span>
							}
							note={
								entity.target_value > 0
									? `阈值 ${money(entity.target_value, 0)} · ${formatRatio(entity.unit_cost, entity.target_value) || "未超标"}`
									: "未设置目标阈值"
							}
						/>
						<Kpi
							label="7 日滚动成本"
							value={unitCostCell(entity.rolling_7d_cost)}
							note={`建议动作：${entity.recommended_action || "正常保持"}`}
						/>
					</KpiRow>
				) : null}
			</section>

			{/* 14 日趋势图 */}
			<Card>
				<SectionTitle aside={<span className="tnum text-sm text-quiet">共 {timeline.length} 个数据日</span>}>
					时间序列走势
				</SectionTitle>
				<div className="mt-3">
					{timeline.length === 0 ? (
						<Empty title="暂无分日序列数据" />
					) : (
						<MetricTrendChart
							data={chartData}
							height={240}
							target={entity && entity.target_value > 0 ? entity.target_value : undefined}
							showPrimary
							interactiveLegend
						/>
					)}
				</div>
			</Card>

			<div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]">
				{/* 每日明细表 */}
				<Card pad={false} className="overflow-hidden">
					<div className="border-b border-rule px-5 py-3.5">
						<SectionTitle>分日明细记录</SectionTitle>
					</div>
					{loading && timeline.length === 0 ? (
						<TableSkeleton rows={6} cols={5} />
					) : timeline.length === 0 ? (
						<Empty title="暂无分日数据" />
					) : (
						<div className="wb-scroll-fade-x overflow-x-auto">
							<table className="w-full min-w-[540px] border-collapse text-table">
								<thead className="border-b border-rule bg-raised/50 text-quiet">
									<tr>
										<th className="px-4 py-2.5 text-left font-medium">日期</th>
										<th className="px-2.5 py-2.5 text-right font-medium">{TERMINOLOGY.primaryMetricLabel}</th>
										<th className="px-2.5 py-2.5 text-right font-medium">{TERMINOLOGY.outputMetricLabel}</th>
										<th className="px-2.5 py-2.5 text-right font-medium">{TERMINOLOGY.targetMetricLabel}</th>
										<th className="px-2.5 py-2.5 text-right font-medium">效率率</th>
										<th className="px-4 py-2.5 text-left font-medium">建议动作</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-rule-soft">
									{[...timeline].reverse().map((d) => (
										<tr key={d.data_date} className="hover:bg-raised/40">
											<td className="tnum px-4 py-2 font-medium text-ink">{formatSlashDate(d.data_date)}</td>
											<td className="tnum px-2.5 py-2 text-right text-ink">{money(d.primary_metric, 2)}</td>
											<td className="tnum px-2.5 py-2 text-right text-ink">{num(d.output_count)}</td>
											<td className={cx("tnum px-2.5 py-2 text-right font-medium", metricToneClass(d.unit_cost, d.target_value))}>
												{unitCostCell(d.unit_cost)}
											</td>
											<td className="tnum px-2.5 py-2 text-right text-muted">{formatRatePct(d.efficiency_rate)}</td>
											<td className="px-4 py-2 text-muted">{d.recommended_action || "-"}</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					)}
				</Card>

				{/* 关联异常与豁免记录 */}
				<div className="flex flex-col gap-5">
					<Card>
						<SectionTitle aside={<span className="tnum text-sm text-quiet">{alerts.length} 条</span>}>
							关联{TERMINOLOGY.alertLabel}
						</SectionTitle>
						{alerts.length === 0 ? (
							<div className="mt-3 text-sm text-quiet">近期无异常提醒记录。</div>
						) : (
							<div className="mt-3 flex flex-col gap-2.5">
								{alerts.map((a) => (
									<div key={a.id} className="rounded-[5px] border border-rule-soft bg-surface p-3 text-sm">
										<div className="flex items-center justify-between gap-2">
											<span className="flex items-center gap-1.5 font-semibold text-ink">
												<AlertTriangle className="size-3.5 text-warn" />
												{a.title}
											</span>
											<Pill tone={a.status === "open" ? "bad" : "ok"}>{a.status === "open" ? "待处置" : "已处置"}</Pill>
										</div>
										<p className="mt-1 mb-0 text-table text-muted">{a.summary}</p>
										<div className="tnum mt-1.5 text-xs text-quiet">{a.data_date} · {a.recommended_action}</div>
									</div>
								))}
							</div>
						)}
					</Card>

					<Card>
						<SectionTitle aside={<span className="tnum text-sm text-quiet">{waivers.length} 项</span>}>
							{TERMINOLOGY.waiverLabel}记录
						</SectionTitle>
						{waivers.length === 0 ? (
							<div className="mt-3 text-sm text-quiet">当前未设置豁免保护。</div>
						) : (
							<div className="mt-3 flex flex-col gap-2.5">
								{waivers.map((w) => (
									<div key={w.id} className="rounded-[5px] border border-rule-soft bg-surface p-3 text-sm">
										<div className="flex items-center justify-between gap-2">
											<span className="flex items-center gap-1.5 font-semibold text-ink">
												<ShieldCheck className="size-3.5 text-primary" />
												{w.reason}
											</span>
											{w.active ? (
												<button
													type="button"
													onClick={() => void cancelWaiver(w.id).then(() => loadDetail())}
													className="text-xs text-negative hover:underline"
												>
													取消豁免
												</button>
											) : (
												<Pill tone="muted">已失效</Pill>
											)}
										</div>
										<div className="tnum mt-1 text-xs text-quiet">
											{w.start_date} ~ {w.end_date} · 操作人 {w.operator}
										</div>
									</div>
								))}
							</div>
						)}
					</Card>
				</div>
			</div>
		</div>
	);
}
