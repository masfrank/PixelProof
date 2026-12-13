import { AlertTriangle, ArrowRight, FlaskConical, TrendingDown } from "lucide-react";
import { useState } from "react";
import { TERMINOLOGY } from "../../config/brand";
import { RULE_DISPLAY, formatRuleDisplayValue } from "../../lib/ruleMeta";
import { Pill } from "../ui";

export interface AgentRuleSimPayload {
	start_date: string;
	end_date: string;
	simulated_days: number;
	total_evaluated_rows: number;
	changed_rows: number;
	before_thresholds: Record<string, string>;
	after_thresholds: Record<string, string>;
	applied_overrides: Record<string, string>;
	action_comparison: Array<{
		key: string;
		label: string;
		before_hits: number;
		after_hits: number;
		delta: number;
	}>;
	estimated_savings: number;
	potential_false_positive_count: number;
	potential_false_positive_output: number;
	sample_changes?: Array<{
		data_date: string;
		entity_id: string;
		entity_name: string;
		group_name: string;
		primary_metric: number;
		output_count: number;
		unit_cost: number;
		target_value: number;
		before_action: string;
		after_action: string;
		impact_tag: string;
	}>;
}

const IMPACT_LABEL: Record<string, { text: string; tone: "ok" | "bad" | "warn" | "neutral" }> = {
	new_stop_loss: { text: "新增止损/下调", tone: "ok" },
	upgraded_to_pause: { text: "升级熔断", tone: "ok" },
	potential_false_positive: { text: "潜在误判", tone: "bad" },
	relaxed_action: { text: "放宽阈值", tone: "warn" },
	shifted: { text: "规则变化", tone: "neutral" },
};

export function AgentRuleSimCard({ payload }: { payload: AgentRuleSimPayload }) {
	const [showAllSamples, setShowAllSamples] = useState(false);
	const overrides = Object.entries(payload.applied_overrides ?? {});
	const totalRows = Number(payload.total_evaluated_rows ?? 0);
	const changedRows = Number(payload.changed_rows ?? 0);
	const estSavings = Number(payload.estimated_savings ?? 0);
	const fpCnt = Number(payload.potential_false_positive_count ?? 0);
	const fpOut = Number(payload.potential_false_positive_output ?? 0);
	const changePct = totalRows > 0 ? ((changedRows / totalRows) * 100).toFixed(1) : "0.0";

	return (
		<div data-testid="agent-rule-sim-card" className="@container my-2.5 overflow-hidden rounded-[6px] border border-rule bg-panel">
			<div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule-soft bg-raised/50 px-3.5 py-2">
				<div className="flex items-center gap-2 text-sm font-semibold text-ink">
					<FlaskConical className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
					<span>规则调整试算</span>
				</div>
				<div className="flex items-center gap-1.5">
					<Pill tone="neutral">
						{payload.start_date} ~ {payload.end_date}（{payload.simulated_days} 日）
					</Pill>
				</div>
			</div>

			<div className="flex flex-col gap-3 p-3.5">
				{overrides.length > 0 ? (
					<div className="flex flex-wrap gap-2">
						{overrides.map(([key, nextVal]) => {
							const beforeVal = payload.before_thresholds?.[key] ?? "-";
							const cnName = RULE_DISPLAY[key]?.name || key;
							return (
								<div
									key={key}
									className="inline-flex items-center gap-1.5 rounded-[5px] border border-primary/25 bg-primary-soft/50 px-2.5 py-1 text-table"
								>
									<span className="font-medium text-ink">{cnName}</span>
									<code className="tnum text-quiet">{formatRuleDisplayValue(key, beforeVal)}</code>
									<ArrowRight className="size-3 text-primary" aria-hidden="true" />
									<code className="tnum font-semibold text-primary">{formatRuleDisplayValue(key, nextVal)}</code>
								</div>
							);
						})}
					</div>
				) : null}

				<div className="grid grid-cols-2 gap-2 @[560px]:grid-cols-4">
					<div className="rounded-[5px] border border-rule-soft bg-surface p-2.5">
						<div className="text-table text-quiet">试算记录数</div>
						<div className="tnum mt-0.5 text-body font-semibold text-ink">{totalRows}</div>
					</div>
					<div className="rounded-[5px] border border-rule-soft bg-surface p-2.5">
						<div className="text-table text-quiet">结果变化数</div>
						<div className="tnum mt-0.5 text-body font-semibold text-primary">
							{changedRows}
							<span className="ml-1 text-table font-normal text-quiet">({changePct}%)</span>
						</div>
					</div>
					<div className="rounded-[5px] border border-rule-soft bg-surface p-2.5">
						<div className="flex items-center gap-1 text-table text-quiet">
							<TrendingDown className="size-3 text-positive" aria-hidden="true" />
							预估优化规模
						</div>
						<div className={`tnum mt-0.5 text-body font-semibold ${estSavings >= 0 ? "text-positive" : "text-warn"}`}>
							{estSavings >= 0 ? "+" : ""}¥{estSavings.toFixed(0)}
						</div>
					</div>
					<div className="rounded-[5px] border border-rule-soft bg-surface p-2.5">
						<div className="flex items-center gap-1 text-table text-quiet">
							<AlertTriangle className="size-3 text-warn" aria-hidden="true" />
							潜在误判节点
						</div>
						<div className="tnum mt-0.5 text-body font-semibold text-ink">
							{fpCnt} 次
							{fpOut > 0 ? (
								<span className="ml-1 text-table font-normal text-negative">({fpOut.toFixed(0)} 后续产出)</span>
							) : null}
						</div>
					</div>
				</div>

				{payload.action_comparison?.length ? (
					<div
						tabIndex={0}
						role="region"
						aria-label="规则命中前后对比表"
						className="wb-scroll-fade-x overflow-x-auto rounded-[5px] border border-rule-soft focus-visible:outline-2 focus-visible:outline-primary"
					>
						<table className="w-full min-w-[360px] border-collapse text-table">
							<thead>
								<tr className="border-b border-rule-soft bg-raised/50 text-quiet">
									<th className="px-2.5 py-1.5 text-left font-medium">判定动作</th>
									<th className="px-2.5 py-1.5 text-right font-medium">调整前命中</th>
									<th className="px-2.5 py-1.5 text-right font-medium">调整后命中</th>
									<th className="px-2.5 py-1.5 text-right font-medium">净变化</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-rule-soft">
								{payload.action_comparison.map((row) => (
									<tr key={row.key}>
										<td className="px-2.5 py-1.5 font-medium text-ink">{row.label}</td>
										<td className="tnum px-2.5 py-1.5 text-right text-muted">{row.before_hits}</td>
										<td className="tnum px-2.5 py-1.5 text-right font-medium text-ink">{row.after_hits}</td>
										<td
											className={`tnum px-2.5 py-1.5 text-right font-semibold ${
												row.delta > 0 ? "text-primary" : row.delta < 0 ? "text-warn" : "text-quiet"
											}`}
										>
											{row.delta > 0 ? `+${row.delta}` : row.delta}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				) : null}

				{payload.sample_changes && payload.sample_changes.length > 0 ? (() => {
					const visibleSamples = showAllSamples ? payload.sample_changes : payload.sample_changes.slice(0, 6);
					const hiddenSamples = payload.sample_changes.length - 6;
					return (
						<div className="overflow-hidden rounded-[5px] border border-rule-soft">
							<div
								tabIndex={0}
								role="region"
								aria-label="受影响节点样本明细"
								className="wb-scroll-fade-x overflow-x-auto focus-visible:outline-2 focus-visible:outline-primary"
							>
								<table className="w-full min-w-[440px] border-collapse text-table">
									<thead>
										<tr className="border-b border-rule-soft bg-raised/50 text-quiet">
											<th className="px-2.5 py-1.5 text-left font-medium">日期 / 节点与分组</th>
											<th className="px-2.5 py-1.5 text-right font-medium">
												{TERMINOLOGY.primaryMetricLabel} / {TERMINOLOGY.targetMetricLabel}
											</th>
											<th className="px-2.5 py-1.5 text-left font-medium">判定变化</th>
											<th className="px-2.5 py-1.5 text-right font-medium">影响分类</th>
										</tr>
									</thead>
									<tbody className="divide-y divide-rule-soft">
										{visibleSamples.map((s, idx) => {
											const tag = IMPACT_LABEL[s.impact_tag] || IMPACT_LABEL.shifted;
											return (
												<tr key={`${s.entity_id}-${s.data_date}-${idx}`}>
													<td className="max-w-[200px] truncate px-2.5 py-1.5 text-ink" title={s.entity_name}>
														<span className="tnum text-table text-quiet">{s.data_date}</span> {s.entity_name}
														<span className="block truncate text-table text-quiet" title={s.group_name}>
															{s.group_name}
														</span>
													</td>
													<td className="tnum px-2.5 py-1.5 text-right whitespace-nowrap text-ink">
														¥{s.primary_metric.toFixed(0)} /{" "}
														{s.unit_cost < 0 ? TERMINOLOGY.zeroOutputLabel : `¥${s.unit_cost.toFixed(1)}`}
													</td>
													<td className="px-2.5 py-1.5 whitespace-nowrap text-ink">
														<span className="text-muted">{s.before_action}</span>
														<span className="mx-1 text-quiet">→</span>
														<strong className="font-semibold text-primary">{s.after_action}</strong>
													</td>
													<td className="px-2.5 py-1.5 text-right">
														<Pill tone={tag.tone}>{tag.text}</Pill>
													</td>
												</tr>
											);
										})}
									</tbody>
								</table>
							</div>
							{hiddenSamples > 0 ? (
								<div className="border-t border-rule-soft bg-surface/60 px-2.5 py-1.5 text-center">
									<button
										type="button"
										onClick={() => setShowAllSamples((v) => !v)}
										className="text-table font-medium text-primary hover:underline"
									>
										{showAllSamples ? "收起样本" : `展开其余 ${hiddenSamples} 条样本`}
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
