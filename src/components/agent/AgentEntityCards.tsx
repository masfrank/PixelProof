import { ArrowUpRight, Layers } from "lucide-react";
import { TERMINOLOGY } from "../../config/brand";
import { healthStatusTone } from "../../lib/format";
import { CopyIdButton } from "../CopyIdButton";
import { Pill } from "../ui";

export interface AgentEntityCardItem {
	entityId: string;
	entityName: string;
	groupId?: string;
	groupName?: string;
	owner?: string;
	action?: string;
	healthStatus?: string;
	primaryMetric?: number;
	outputCount?: number;
	unitCost?: number;
	targetValue?: number;
	reason?: string;
	route?: string;
}

export interface AgentEntityCardsPayload {
	title: string;
	items: AgentEntityCardItem[];
}

function formatUnitCost(unitCost?: number, primaryMetric?: number, outputCount?: number): string {
	if (outputCount !== undefined && outputCount <= 0 && (primaryMetric ?? 0) > 0) return TERMINOLOGY.zeroOutputLabel;
	if (unitCost !== undefined && unitCost < 0) return TERMINOLOGY.zeroOutputLabel;
	if (unitCost !== undefined && unitCost > 0) return `¥${unitCost.toFixed(1)}`;
	if (primaryMetric !== undefined && outputCount && outputCount > 0) return `¥${(primaryMetric / outputCount).toFixed(1)}`;
	return "--";
}

function sanitizeInternalRoute(route?: string, entityId?: string): string {
	const fallback = entityId ? `/entities/${encodeURIComponent(entityId)}` : "/entities";
	const raw = (route || "").trim();
	if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return fallback;
	return raw;
}

export function AgentEntityCards({
	payload,
	onNavigate,
}: {
	payload: AgentEntityCardsPayload;
	onNavigate: (route: string) => void;
}) {
	if (!payload.items?.length) return null;

	return (
		<div data-testid="agent-entity-cards" className="my-2.5 overflow-hidden rounded-[6px] border border-rule bg-panel">
			<div className="flex items-center justify-between gap-2 border-b border-rule-soft bg-raised/50 px-3.5 py-2">
				<div className="flex items-center gap-2 text-sm font-semibold text-ink">
					<Layers className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
					<span>{payload.title}</span>
				</div>
				<span className="tnum text-table text-quiet">{payload.items.length} 项</span>
			</div>

			<div className="divide-y divide-rule-soft">
				{payload.items.map((item, idx) => {
					const targetRoute = sanitizeInternalRoute(item.route, item.entityId);
					const badgeText = item.action || item.healthStatus;
					return (
						<div key={`${item.entityId || item.entityName}-${idx}`} className="p-3">
							<div className="flex items-start justify-between gap-2">
								<div className="min-w-0">
									<div className="flex flex-wrap items-center gap-1.5">
										<span className="truncate text-sm font-semibold text-ink" title={item.entityName}>
											{item.entityName}
										</span>
										{item.groupName ? <Pill tone="neutral">{item.groupName}</Pill> : null}
										{badgeText ? <Pill tone={healthStatusTone(item.healthStatus || item.action)}>{badgeText}</Pill> : null}
									</div>
								</div>
								<button
									type="button"
									onClick={() => onNavigate(targetRoute)}
									className="inline-flex shrink-0 items-center gap-1 rounded-[4px] border border-rule bg-surface px-2 py-1 text-table font-medium text-primary transition-colors hover:border-primary hover:bg-primary-soft/50"
								>
									查看详情
									<ArrowUpRight className="size-3" aria-hidden="true" />
								</button>
							</div>

							<div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-table">
								{item.primaryMetric !== undefined ? (
									<span className="text-muted">
										{TERMINOLOGY.primaryMetricLabel}{" "}
										<strong className="tnum font-semibold text-ink">¥{item.primaryMetric.toFixed(2)}</strong>
									</span>
								) : null}
								{item.outputCount !== undefined ? (
									<span className="text-muted">
										{TERMINOLOGY.outputMetricLabel}{" "}
										<strong className="tnum font-semibold text-ink">{Math.round(item.outputCount)}</strong>
									</span>
								) : null}
								<span className="text-muted">
									{TERMINOLOGY.targetMetricLabel}{" "}
									<strong className="tnum font-semibold text-ink">
										{formatUnitCost(item.unitCost, item.primaryMetric, item.outputCount)}
									</strong>
								</span>
								{item.targetValue !== undefined && item.targetValue > 0 ? (
									<span className="text-muted">
										{TERMINOLOGY.thresholdLabel}{" "}
										<strong className="tnum font-semibold text-ink">¥{item.targetValue.toFixed(0)}</strong>
									</span>
								) : null}
								{item.owner ? <span className="text-quiet">负责人：{item.owner}</span> : null}
							</div>

							<div className="mt-2 flex flex-wrap items-center gap-1.5">
								{item.entityId ? (
									<span className="inline-flex items-center gap-1 rounded-[3px] border border-rule-soft bg-raised/50 px-1.5 py-0.5 text-table text-quiet">
										<span>节点 ID</span>
										<code className="tnum text-ink">{item.entityId}</code>
										<CopyIdButton value={item.entityId} label="节点 ID" />
									</span>
								) : null}
								{item.groupId ? (
									<span className="inline-flex items-center gap-1 rounded-[3px] border border-rule-soft bg-raised/50 px-1.5 py-0.5 text-table text-quiet">
										<span>分组 ID</span>
										<code className="tnum text-ink">{item.groupId}</code>
										<CopyIdButton value={item.groupId} label="分组 ID" />
									</span>
								) : null}
							</div>

							{item.reason ? <div className="mt-1.5 text-table leading-5 text-quiet">{item.reason}</div> : null}
						</div>
					);
				})}
			</div>
		</div>
	);
}
