import { AlertTriangle, ArrowRight, Bot, CheckCircle2, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { isAbortError } from "../api/client";
import { domainApi, type ApiOverviewResp } from "../api/domain";
import { AnimatedNumber, Skeleton, TableSkeleton, TopLoadingBar } from "../components/MotionPrimitives";
import { PageHead } from "../components/Shell";
import { MetricTrendChart, SERIES_COLORS, StackedBarTrend } from "../components/charts";
import { Button, Card, Empty, Kpi, KpiRow, Modal, Pill, SectionTitle, Track } from "../components/ui";
import { TERMINOLOGY } from "../config/brand";
import { useCopilotSync } from "../data/copilotSync";
import { useStore } from "../data/store";
import {
	addDays,
	cx,
	formatRatio,
	healthStatusTone,
	metricToneClass,
	money,
	num,
	signed,
	unitCostCell,
	weekday,
	yuan,
} from "../lib/format";
import { useSafeAutoAnimate } from "../lib/motion";
import type { AlertItem } from "../types";

export default function OverviewPage() {
	const { dataDate, dataVersion, alertStats, groups, reload, toast } = useStore();
	const { addAttachedObject } = useCopilotSync();
	const navigate = useNavigate();

	const [overview, setOverview] = useState<ApiOverviewResp | null>(null);
	const [loading, setLoading] = useState(true);
	const [hoverGroup, setHoverGroup] = useState<string | null>(null);
	const [resolveTarget, setResolveTarget] = useState<AlertItem | null>(null);
	const [resolveNote, setResolveNote] = useState("");
	const [resolveBusy, setResolveBusy] = useState(false);

	const loadOverview = useCallback(
		async (signal?: AbortSignal) => {
			setLoading(true);
			try {
				const resp = await domainApi.overview({ data_date: dataDate, trend_days: 7 }, signal);
				if (!signal?.aborted) setOverview(resp);
			} catch (e) {
				if (!isAbortError(e)) {
					toast(e instanceof Error ? e.message : "加载总览数据失败", "warn");
				}
			} finally {
				if (!signal?.aborted) setLoading(false);
			}
		},
		[dataDate, toast],
	);

	useEffect(() => {
		const ac = new AbortController();
		void loadOverview(ac.signal);
		return () => ac.abort();
	}, [loadOverview, dataVersion]);

	const trendPoints = useMemo(() => {
		const raw = overview?.trend ?? [];
		if (raw.length > 0) {
			return raw.map((d) => ({
				fullDate: d.data_date,
				date: d.data_date.slice(5),
				primaryMetric: Math.round(d.primary_metric),
				outputCount: d.output_count,
				unitCost: d.unit_cost,
			}));
		}
		return Array.from({ length: 7 }, (_, i) => {
			const d = addDays(dataDate, i - 6);
			return { fullDate: d, date: d.slice(5), primaryMetric: 0, outputCount: 0, unitCost: null };
		});
	}, [overview, dataDate]);

	const groupSeriesInfo = useMemo(() => {
		const totals = new Map<string, number>();
		for (const pt of overview?.trend ?? []) {
			for (const [gName, val] of Object.entries(pt.by_group ?? {})) {
				totals.set(gName, (totals.get(gName) ?? 0) + val);
			}
		}
		const sorted = [...totals.entries()].sort((a, b) => b[1] - a[1]).map(([name]) => name);
		if (sorted.length <= SERIES_COLORS.length) return { visible: sorted, extra: new Set<string>() };
		return {
			visible: [...sorted.slice(0, SERIES_COLORS.length - 1), "其他"],
			extra: new Set(sorted.slice(SERIES_COLORS.length - 1)),
		};
	}, [overview]);

	const stackedRows = useMemo(() => {
		const raw = overview?.trend ?? [];
		return raw.map((pt) => {
			const row: Record<string, number | string> = { date: pt.data_date.slice(5) };
			for (const g of groupSeriesInfo.visible) {
				if (g === "其他") {
					let sum = 0;
					for (const [k, v] of Object.entries(pt.by_group ?? {})) {
						if (groupSeriesInfo.extra.has(k)) sum += v;
					}
					row[g] = Math.round(sum);
				} else {
					row[g] = Math.round(pt.by_group?.[g] ?? 0);
				}
			}
			return row;
		});
	}, [overview, groupSeriesInfo]);

	const activeGroups = overview?.groups?.length ? overview.groups : groups;
	const openAlerts = overview?.open_alerts ?? [];
	const alertsListRef = useSafeAutoAnimate<HTMLDivElement>({ itemCount: openAlerts.length, maxItems: 20 });

	const totalMetric = overview?.total_primary_metric ?? 0;
	const prevMetric = overview?.prev_primary_metric ?? 0;
	const metricShift = prevMetric > 0 ? ((totalMetric - prevMetric) / prevMetric) * 100 : 0;
	const totalOutput = overview?.total_output_count ?? 0;
	const overallUnitCost = overview?.overall_unit_cost ?? (totalOutput > 0 ? totalMetric / totalOutput : null);
	const weightedTarget = overview?.weighted_target ?? 0;

	const healthDist = overview?.health_dist ?? {};
	const okCount = healthDist["正常"] ?? 0;
	const warnCount = healthDist["偏高"] ?? 0;
	const badCount = (healthDist["严重超标"] ?? 0) + (healthDist["无产出"] ?? 0);
	const totalHealth = Math.max(1, okCount + warnCount + badCount);

	const handleResolveAlert = async () => {
		if (!resolveTarget || resolveBusy) return;
		setResolveBusy(true);
		try {
			await domainApi.resolveAlert(resolveTarget.id, {
				status: "resolved",
				note: resolveNote.trim() || "工作台总览核查处置完成",
			});
			toast(`已处置异常提醒「${resolveTarget.entity_name}」`);
			setResolveTarget(null);
			setResolveNote("");
			await Promise.all([loadOverview(), reload()]);
		} catch (e) {
			toast(e instanceof Error ? e.message : "处置失败", "warn");
		} finally {
			setResolveBusy(false);
		}
	};

	const launchCopilotWithAlert = (alert: AlertItem) => {
		addAttachedObject({
			type: "entity",
			id: alert.entity_id,
			label: alert.entity_name,
			subtitle: `${alert.group_name} · ${alert.title}`,
			route: `/entities/${encodeURIComponent(alert.entity_id)}`,
		});
		navigate("/copilot");
	};

	return (
		<div className="flex flex-col gap-5">
			<TopLoadingBar active={loading} />

			<PageHead
				title="运营总览"
				meta={
					<>
						<span className="tnum">数据日 {dataDate}（周{weekday(dataDate)}）</span>
						<span className="h-2.5 w-px bg-rule" />
						<span>{activeGroups.length} 个{TERMINOLOGY.groupLabel}</span>
						<span className="h-2.5 w-px bg-rule" />
						<span className={alertStats.open > 0 ? "font-medium text-negative" : "text-positive"}>
							{alertStats.open > 0 ? `${alertStats.open} 项待处置异常` : "暂无未处置异常"}
						</span>
					</>
				}
			>
				<div className="flex flex-wrap items-center gap-2">
					<Button variant="outline" icon={<RefreshCw className={cx("size-3.5", loading && "animate-spin")} />} onClick={() => void loadOverview()}>
						刷新
					</Button>
					<Button variant="primary" icon={<Bot className="size-3.5" />} onClick={() => navigate("/copilot")}>
						打开{TERMINOLOGY.copilotLabel}
					</Button>
				</div>
			</PageHead>

			{/* 开放式台账 KPI 条 */}
			<section className="rounded-[6px] border border-rule bg-panel px-5 py-4">
				{loading && !overview ? (
					<div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
						{[0, 1, 2, 3].map((i) => (
							<div key={i} className="space-y-2">
								<Skeleton className="h-3.5 w-20" />
								<Skeleton className="h-7 w-28" />
								<Skeleton className="h-3 w-32" />
							</div>
						))}
					</div>
				) : (
					<KpiRow>
						<Kpi
							size="lg"
							label={`今日${TERMINOLOGY.primaryMetricLabel}`}
							value={<AnimatedNumber value={totalMetric} format={(v) => yuan(v)} />}
							note={
								prevMetric > 0 ? (
									<span className="tnum">
										较昨日 <span className={metricShift > 0 ? "text-ink" : "text-muted"}>{signed(metricShift)}</span>
									</span>
								) : (
									"当前基准日汇总"
								)
							}
						/>
						<Kpi
							size="lg"
							label={`今日${TERMINOLOGY.outputMetricLabel}`}
							value={<AnimatedNumber value={totalOutput} format={(v) => num(Math.round(v))} />}
							note={
								<span className="tnum">
									综合{TERMINOLOGY.targetMetricLabel}{" "}
									<span className={metricToneClass(overallUnitCost, weightedTarget)}>
										{unitCostCell(overallUnitCost)}
									</span>
								</span>
							}
						/>
						<Kpi
							label="节点健康分布"
							value={
								<span className="tnum">
									{okCount} <span className="text-sm font-normal text-quiet">/ {okCount + warnCount + badCount} 正常</span>
								</span>
							}
							tone={badCount > 0 ? "warn" : "positive"}
							note={
								<div className="mt-1.5 flex flex-col gap-1">
									<Track ratio={okCount / totalHealth} tone={badCount > 0 ? "warn" : "primary"} />
									<span className="tnum text-xs text-quiet">
										正常 {okCount} · 偏高 {warnCount} · 严重/无产出 {badCount}
									</span>
								</div>
							}
						/>
						<Kpi
							label={`待处置${TERMINOLOGY.alertLabel}`}
							value={<AnimatedNumber value={alertStats.open} format={(v) => num(Math.round(v))} />}
							tone={alertStats.open > 0 ? "bad" : "positive"}
							onClick={() => navigate("/entities?health_status=严重超标")}
							note={
								<span className="tnum">
									高优 {alertStats.high_severity} · 今日已处置 {alertStats.resolved_today}
								</span>
							}
						/>
					</KpiRow>
				)}
			</section>

			{/* 近 7 日趋势双图 */}
			<div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
				<Card>
					<SectionTitle
						aside={
							weightedTarget > 0 ? (
								<span className="tnum text-sm text-quiet">加权目标 {money(weightedTarget, 1)}</span>
							) : null
						}
					>
						近 7 日投入与单位成本走势
					</SectionTitle>
					<div className="mt-3">
						<MetricTrendChart
							data={trendPoints}
							height={220}
							target={weightedTarget > 0 ? weightedTarget : undefined}
							showPrimary
							interactiveLegend
						/>
					</div>
				</Card>

				<Card>
					<SectionTitle
						aside={
							groupSeriesInfo.visible.length > 0 ? (
								<div className="flex flex-wrap items-center gap-2 text-xs text-quiet">
									{groupSeriesInfo.visible.map((g, idx) => (
										<button
											key={g}
											type="button"
											onMouseEnter={() => setHoverGroup(g)}
											onMouseLeave={() => setHoverGroup(null)}
											onClick={() => navigate(`/entities?group_id=${encodeURIComponent(g)}`)}
											className="inline-flex items-center gap-1 hover:text-ink"
										>
											<span className="size-2 rounded-[1px]" style={{ background: SERIES_COLORS[idx % SERIES_COLORS.length] }} />
											<span>{g}</span>
										</button>
									))}
								</div>
							) : null
						}
					>
						近 7 日分{TERMINOLOGY.groupLabel}投入结构
					</SectionTitle>
					<div className="mt-3">
						<StackedBarTrend
							rows={stackedRows}
							series={groupSeriesInfo.visible}
							height={220}
							activeSeries={hoverGroup}
							onSeriesHover={setHoverGroup}
							onSeriesClick={(name) => {
								if (name !== "其他") navigate(`/entities?group_id=${encodeURIComponent(name)}`);
							}}
						/>
					</div>
				</Card>
			</div>

			{/* 分组汇总表 + 待处置异常队列 */}
			<div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
				<Card pad={false} className="overflow-hidden">
					<div className="flex items-center justify-between border-b border-rule px-5 py-3.5">
						<SectionTitle
							aside={
								<Link to="/entities" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
									全部台账
									<ArrowRight className="size-3.5" />
								</Link>
							}
						>
							{TERMINOLOGY.groupLabel}健康汇总
						</SectionTitle>
					</div>
					{loading && activeGroups.length === 0 ? (
						<TableSkeleton rows={4} cols={5} />
					) : activeGroups.length === 0 ? (
						<Empty title={`暂无${TERMINOLOGY.groupLabel}数据`} hint="请确认后端数据服务是否已初始化样本数据。" />
					) : (
						<div className="wb-scroll-fade-x overflow-x-auto">
							<table className="w-full min-w-[540px] border-collapse text-table">
								<thead className="border-b border-rule bg-raised/50 text-quiet">
									<tr>
										<th scope="col" className="px-4 py-2.5 text-left font-medium">{TERMINOLOGY.groupLabel}</th>
										<th scope="col" className="px-2.5 py-2.5 text-right font-medium">节点数</th>
										<th scope="col" className="px-2.5 py-2.5 text-right font-medium">{TERMINOLOGY.primaryMetricLabel}</th>
										<th scope="col" className="px-2.5 py-2.5 text-right font-medium">{TERMINOLOGY.outputMetricLabel}</th>
										<th scope="col" className="px-2.5 py-2.5 text-right font-medium">{TERMINOLOGY.targetMetricLabel}</th>
										<th scope="col" className="px-4 py-2.5 text-right font-medium">{TERMINOLOGY.healthStatusLabel}</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-rule-soft">
									{activeGroups.map((g) => (
										<tr
											key={g.group_id}
											onClick={() => navigate(`/entities?group_id=${encodeURIComponent(g.group_id)}`)}
											className="cursor-pointer transition-colors hover:bg-raised/45"
										>
											<td className="px-4 py-2.5 font-medium text-ink">
												<div className="flex items-center gap-2">
													<span>{g.group_name}</span>
													{g.open_alerts > 0 ? (
														<span className="tnum rounded bg-negative-soft px-1.5 py-0.5 text-xs font-semibold text-negative">
															{g.open_alerts} 异常
														</span>
													) : null}
												</div>
											</td>
											<td className="tnum px-2.5 py-2.5 text-right text-muted">{num(g.entity_count)}</td>
											<td className="tnum px-2.5 py-2.5 text-right font-medium text-ink">{money(g.primary_metric, 0)}</td>
											<td className="tnum px-2.5 py-2.5 text-right text-ink">{num(g.output_count)}</td>
											<td className={cx("tnum px-2.5 py-2.5 text-right font-medium", metricToneClass(g.unit_cost, g.target_value))}>
												{unitCostCell(g.unit_cost)}
												{g.target_value > 0 ? (
													<span className="ml-1 text-xs font-normal text-quiet">{formatRatio(g.unit_cost, g.target_value)}</span>
												) : null}
											</td>
											<td className="px-4 py-2.5 text-right">
												<Pill tone={healthStatusTone(g.health_status)}>{g.health_status}</Pill>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					)}
				</Card>

				<Card pad={false} className="overflow-hidden">
					<div className="flex items-center justify-between border-b border-rule px-5 py-3.5">
						<SectionTitle aside={<span className="tnum text-sm text-quiet">{openAlerts.length} 项待处置</span>}>
							待处置{TERMINOLOGY.alertLabel}队列
						</SectionTitle>
					</div>
					<div ref={alertsListRef} className="divide-y divide-rule-soft">
						{openAlerts.length === 0 ? (
							<div className="flex flex-col items-center gap-2 py-12 text-center">
								<CheckCircle2 className="size-6 text-positive" aria-hidden="true" />
								<div className="text-body font-medium text-ink">当前无未处置异常</div>
								<div className="text-sm text-quiet">所有业务节点运行指标均处于阈值容忍区间内。</div>
							</div>
						) : (
							openAlerts.map((a) => (
								<div key={a.id} className="flex flex-col gap-2 px-5 py-3.5 transition-colors hover:bg-raised/35">
									<div className="flex items-start justify-between gap-2">
										<div className="min-w-0">
											<div className="flex flex-wrap items-center gap-1.5">
												<AlertTriangle
													className={cx("size-3.5 shrink-0", a.severity === "high" ? "text-negative" : "text-warn")}
													aria-hidden="true"
												/>
												<Link
													to={`/entities/${encodeURIComponent(a.entity_id)}`}
													className="truncate text-body font-semibold text-ink hover:text-primary hover:underline"
												>
													{a.entity_name}
												</Link>
												<Pill tone="neutral">{a.group_name}</Pill>
												<Pill tone={a.severity === "high" ? "bad" : "warn"}>
													{a.severity === "high" ? "高优" : a.severity === "medium" ? "关注" : "提示"}
												</Pill>
											</div>
											<div className="mt-1 text-sm font-medium text-ink">{a.title}</div>
											<p className="mt-0.5 mb-0 text-sm leading-5 text-muted">{a.summary}</p>
										</div>
									</div>

									<div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-table">
										<div className="tnum flex flex-wrap items-center gap-3 text-quiet">
											<span>投入 {money(a.primary_metric, 0)}</span>
											<span>单位成本 {unitCostCell(a.unit_cost)}</span>
											{a.target_value > 0 ? <span>阈值 {money(a.target_value, 0)}</span> : null}
											<span>建议：{a.recommended_action}</span>
										</div>
										<div className="flex items-center gap-1.5">
											<Button size="sm" variant="ghost" onClick={() => launchCopilotWithAlert(a)} icon={<Bot className="size-3.5" />}>
												问助手
											</Button>
											<Button size="sm" variant="outline" onClick={() => setResolveTarget(a)}>
												处置确认
											</Button>
										</div>
									</div>
								</div>
							))
						)}
					</div>
				</Card>
			</div>

			<Modal
				open={Boolean(resolveTarget)}
				onClose={() => !resolveBusy && setResolveTarget(null)}
				preventClose={resolveBusy}
				width={460}
				title="处置异常提醒"
				footer={
					<>
						<Button variant="quiet" disabled={resolveBusy} onClick={() => setResolveTarget(null)}>
							取消
						</Button>
						<Button variant="primary" disabled={resolveBusy} onClick={() => void handleResolveAlert()}>
							{resolveBusy ? "提交中…" : "确认已处置"}
						</Button>
					</>
				}
			>
				{resolveTarget ? (
					<div className="flex flex-col gap-3">
						<div className="rounded-[5px] border border-rule-soft bg-surface p-3 text-sm">
							<div className="font-semibold text-ink">{resolveTarget.entity_name}</div>
							<div className="mt-1 text-muted">{resolveTarget.title}</div>
							<div className="mt-1 text-table text-quiet">建议措施：{resolveTarget.recommended_action}</div>
						</div>
						<label className="flex flex-col gap-1">
							<span className="text-sm font-medium text-muted">处置备注（选填）</span>
							<textarea
								rows={3}
								value={resolveNote}
								onChange={(e) => setResolveNote(e.target.value)}
								placeholder="记录实际采取的调整动作或观察说明…"
								className="rounded-[5px] border border-rule bg-panel p-2.5 text-sm text-ink placeholder:text-faint focus:border-primary focus:outline-none"
							/>
						</label>
					</div>
				) : null}
			</Modal>
		</div>
	);
}
