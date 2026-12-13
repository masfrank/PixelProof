import { Check, ClipboardCopy, FileSpreadsheet } from "lucide-react";
import { useState } from "react";
import { TERMINOLOGY } from "../../config/brand";
import { useStore } from "../../data/store";
import { copyPlainText, healthStatusTone } from "../../lib/format";
import { Pill } from "../ui";

export interface AgentExecBriefPayload {
	period: string;
	start_date: string;
	end_date: string;
	scope: string;
	total_primary_metric: number;
	metric_delta_pct?: number | null;
	total_output_count: number;
	output_delta_pct?: number | null;
	overall_unit_cost: number;
	weighted_target: number;
	target_achieve_rate: number;
	total_overrun_volume: number;
	groups?: Array<{
		group_name: string;
		primary_metric: number;
		metric_share_pct: number;
		output_count: number;
		unit_cost: number;
		weighted_target: number;
		health_status: string;
		overrun_volume: number;
	}>;
	savings?: {
		resolved_alert_count: number;
		accepted_stop_loss_count: number;
		confirmed_saved_volume: number;
		remaining_overrun_volume: number;
		zero_output_volume: number;
		open_alert_count: number;
	};
	report_copy_text: string;
}

export function AgentExecBriefCard({ payload }: { payload: AgentExecBriefPayload }) {
	const { toast } = useStore();
	const [copied, setCopied] = useState(false);
	const [showAllGroups, setShowAllGroups] = useState(false);
	const totalMetric = Number(payload.total_primary_metric ?? 0);
	const overallUnitCost = Number(payload.overall_unit_cost ?? 0);
	const weightedTarget = Number(payload.weighted_target ?? 0);
	const achieveRate = Number(payload.target_achieve_rate ?? 0);
	const totalOverrun = Number(payload.total_overrun_volume ?? 0);

	const handleCopyReport = async () => {
		const text = payload.report_copy_text || "";
		if (!text) return;
		const ok = await copyPlainText(text);
		if (ok) {
			setCopied(true);
			toast("已复制周期简报，可直接粘贴到协作群");
			window.setTimeout(() => setCopied(false), 1800);
		} else {
			toast("剪贴板写入失败，请手动复制文本", "warn");
		}
	};

	return (
		<div data-testid="agent-exec-brief-card" className="@container my-2.5 overflow-hidden rounded-[6px] border border-rule bg-panel">
			<div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule-soft bg-raised/50 px-3.5 py-2">
				<div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-ink">
					<FileSpreadsheet className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
					<span className="truncate">
						经营周期汇总（{payload.start_date} ~ {payload.end_date}）
					</span>
				</div>
				<button
					type="button"
					data-testid="copy-exec-brief-btn"
					onClick={() => void handleCopyReport()}
					className="inline-flex items-center gap-1.5 rounded-[5px] border border-primary/35 bg-primary-soft px-2.5 py-1 text-table font-medium text-primary transition-colors hover:bg-primary hover:text-primary-ink"
				>
					{copied ? (
						<>
							<Check className="size-3.5" aria-hidden="true" />
							已复制
						</>
					) : (
						<>
							<ClipboardCopy className="size-3.5" aria-hidden="true" />
							复制简报文本
						</>
					)}
				</button>
			</div>

			<div className="flex flex-col gap-3 p-3.5">
				<div className="grid grid-cols-2 gap-2 @[560px]:grid-cols-4">
					<div className="rounded-[5px] border border-rule-soft bg-surface p-2.5">
						<div className="text-table text-quiet">总{TERMINOLOGY.primaryMetricLabel}</div>
						<div className="tnum mt-0.5 text-body font-semibold text-ink">
							¥{totalMetric.toLocaleString("en-US", { maximumFractionDigits: 0 })}
						</div>
						{payload.metric_delta_pct !== null && payload.metric_delta_pct !== undefined ? (
							<div className="tnum text-table text-quiet">
								环比 {payload.metric_delta_pct > 0 ? `+${payload.metric_delta_pct}%` : `${payload.metric_delta_pct}%`}
							</div>
						) : null}
					</div>
					<div className="rounded-[5px] border border-rule-soft bg-surface p-2.5">
						<div className="text-table text-quiet">
							{TERMINOLOGY.targetMetricLabel} / {TERMINOLOGY.thresholdLabel}
						</div>
						<div className="tnum mt-0.5 text-body font-semibold text-ink">
							{overallUnitCost < 0 ? TERMINOLOGY.zeroOutputLabel : `¥${overallUnitCost.toFixed(1)}`}
							<span className="ml-1 text-table font-normal text-quiet">/ ¥{weightedTarget.toFixed(1)}</span>
						</div>
					</div>
					<div className="rounded-[5px] border border-rule-soft bg-surface p-2.5">
						<div className="text-table text-quiet">达标规模占比</div>
						<div className={`tnum mt-0.5 text-body font-semibold ${achieveRate >= 70 ? "text-positive" : "text-warn"}`}>
							{achieveRate.toFixed(1)}%
						</div>
					</div>
					<div className="rounded-[5px] border border-rule-soft bg-surface p-2.5">
						<div className="text-table text-quiet">超标规模</div>
						<div className="tnum mt-0.5 text-body font-semibold text-negative">¥{totalOverrun.toFixed(0)}</div>
						{payload.savings ? (
							<div className="tnum text-table text-quiet">已处置异常 {payload.savings.resolved_alert_count} 项</div>
						) : null}
					</div>
				</div>

				{payload.groups && payload.groups.length > 0 ? (() => {
					const visibleGroups = showAllGroups ? payload.groups : payload.groups.slice(0, 8);
					const hiddenCount = payload.groups.length - 8;
					return (
						<div className="overflow-hidden rounded-[5px] border border-rule-soft">
							<div
								tabIndex={0}
								role="region"
								aria-label="分业务分组投入与达标明细"
								className="wb-scroll-fade-x overflow-x-auto focus-visible:outline-2 focus-visible:outline-primary"
							>
								<table className="w-full min-w-[420px] border-collapse text-table">
									<thead>
										<tr className="border-b border-rule-soft bg-raised/50 text-quiet">
											<th className="px-2.5 py-1.5 text-left font-medium">{TERMINOLOGY.groupLabel}</th>
											<th className="px-2.5 py-1.5 text-right font-medium">{TERMINOLOGY.primaryMetricLabel} (占比)</th>
											<th className="px-2.5 py-1.5 text-right font-medium">{TERMINOLOGY.outputMetricLabel}</th>
											<th className="px-2.5 py-1.5 text-right font-medium">{TERMINOLOGY.targetMetricLabel}</th>
											<th className="px-2.5 py-1.5 text-right font-medium">状态</th>
										</tr>
									</thead>
									<tbody className="divide-y divide-rule-soft">
										{visibleGroups.map((g) => (
											<tr key={g.group_name}>
												<td className="px-2.5 py-1.5 font-medium text-ink" title={g.group_name}>
													{g.group_name}
												</td>
												<td className="tnum px-2.5 py-1.5 text-right text-ink">
													¥{g.primary_metric.toFixed(0)} <span className="text-quiet">({g.metric_share_pct.toFixed(1)}%)</span>
												</td>
												<td className="tnum px-2.5 py-1.5 text-right text-ink">{Math.round(g.output_count)}</td>
												<td className="tnum px-2.5 py-1.5 text-right text-ink">
													{g.unit_cost < 0 ? TERMINOLOGY.zeroOutputLabel : `¥${g.unit_cost.toFixed(1)}`}
												</td>
												<td className="px-2.5 py-1.5 text-right">
													<Pill tone={healthStatusTone(g.health_status)}>{g.health_status}</Pill>
												</td>
											</tr>
										))}
									</tbody>
								</table>
							</div>
							{hiddenCount > 0 ? (
								<div className="border-t border-rule-soft bg-surface/60 px-2.5 py-1.5 text-center">
									<button
										type="button"
										onClick={() => setShowAllGroups((v) => !v)}
										className="text-table font-medium text-primary hover:underline"
									>
										{showAllGroups ? "收起至前 8 条" : `展开其余 ${hiddenCount} 个分组`}
									</button>
								</div>
							) : null}
						</div>
					);
				})() : null}
			</div>
		</div>
	);
}
