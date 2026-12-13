import { ArrowRight, CheckCircle2, Download, Loader2, Lock, ShieldAlert, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { agentApi, type ApiHitlActionType, type ApiHitlResult, type ApiHitlTarget } from "../../api/agent";
import { ApiError } from "../../api/client";
import { TERMINOLOGY } from "../../config/brand";
import { useStore } from "../../data/store";
import { RULE_DISPLAY, formatRuleDisplayValue } from "../../lib/ruleMeta";
import { Button, Pill } from "../ui";

export interface AgentHitlToolOutput {
	status: "suspended" | "executed" | "rejected";
	runId: string;
	stepId?: string;
	actionType: ApiHitlActionType;
	title: string;
	summary: string;
	riskLevel?: "low" | "medium" | "high";
	dataDate?: string;
	targets?: ApiHitlTarget[];
	resolvePayload?: {
		alertIds: number[];
		resolutionStatus: "resolved" | "dismissed" | "acknowledged";
		action?: string;
		remark?: string;
	};
	waiverPayload?: {
		entityId: string;
		reason: string;
		startDate?: string;
		endDate?: string;
	};
	exportPayload?: {
		dataDate?: string;
		groupName?: string;
		severity?: string;
	};
	ruleUpdatePayload?: {
		ruleKey: string;
		ruleName?: string;
		currentValue?: string;
		proposedValue: string;
		reason: string;
		simulationSummary?: string;
	};
	beforeSnapshot?: Record<string, unknown>;
	initiatorName?: string;
	createdAt?: string;
}

const ACTION_LABEL: Record<ApiHitlActionType, string> = {
	resolve_alerts: "处置异常提醒",
	create_waiver: "创建豁免保护",
	export_records: "导出异常记录",
	export_report: "导出分析报表",
	update_rule: "修改规则阈值",
};

const RISK_TONE: Record<string, "bad" | "warn" | "neutral"> = {
	high: "bad",
	medium: "warn",
	low: "neutral",
};

const RISK_LABEL: Record<string, string> = {
	high: "高风险确认",
	medium: "待确认",
	low: "操作确认",
};

const SNAPSHOT_FIELD_LABEL: Record<string, string> = {
	rule_key: "规则",
	ruleKey: "规则",
	rule_name: "规则名称",
	ruleName: "规则名称",
	value: "阈值",
	rule_value: "阈值",
	status: "状态",
	remark: "备注",
	entity_id: "节点 ID",
	entityId: "节点 ID",
	reason: "原因",
	count: "数量",
	alert_ids: "提醒编号",
	alertIds: "提醒编号",
	data_date: "数据日期",
	dataDate: "数据日期",
	group_name: TERMINOLOGY.groupLabel,
	groupName: TERMINOLOGY.groupLabel,
	updatedBy: "修改人",
	updatedAt: "修改时间",
	decidedBy: "确认人",
};

function fmtSnapshotVal(v: unknown, fieldKey?: string, ruleKey?: string): string {
	if (v === null || v === undefined || v === "") return "-";
	if (Array.isArray(v)) return v.join("、");
	if (typeof v === "boolean") return v ? "是" : "否";
	if (typeof v === "object") return JSON.stringify(v);
	const raw = String(v);
	if ((fieldKey === "ruleKey" || fieldKey === "rule_key") && RULE_DISPLAY[raw]) {
		return RULE_DISPLAY[raw].name;
	}
	if (fieldKey === "updatedAt" && /^\d{4}-\d{2}-\d{2}T/.test(raw)) {
		return raw.slice(0, 16).replace("T", " ");
	}
	if (ruleKey && RULE_DISPLAY[ruleKey]) {
		return formatRuleDisplayValue(ruleKey, raw);
	}
	return raw;
}

export function AgentHitlCard({ proposal }: { proposal: AgentHitlToolOutput }) {
	const { toast, reload, canEditRules } = useStore();
	const [wfStatus, setWfStatus] = useState<string>(proposal.status || "suspended");
	const [result, setResult] = useState<ApiHitlResult | null>(null);
	const [remark, setRemark] = useState<string>("");
	const [busy, setBusy] = useState<"" | "approve" | "reject" | "export">("");
	const [errMsg, setErrMsg] = useState<string>("");
	const [showAllTargets, setShowAllTargets] = useState(false);

	useEffect(() => {
		if (!proposal.runId) return;
		const ac = new AbortController();
		let active = true;
		void agentApi
			.getHitlStatus(proposal.runId, ac.signal)
			.then((st) => {
				if (!active) return;
				if (st.status && st.status !== "suspended") {
					setWfStatus(st.result?.status || st.status);
				}
				if (st.result) setResult(st.result);
				if (st.status === "failed" && st.error) setErrMsg(st.error);
			})
			.catch(() => {
				/* ignore initial check errors */
			});
		return () => {
			active = false;
			ac.abort();
		};
	}, [proposal.runId]);

	const handleDecision = async (approved: boolean) => {
		if (!proposal.runId || busy) return;
		setBusy(approved ? "approve" : "reject");
		setErrMsg("");
		try {
			const resp = await agentApi.resumeHitl({
				runId: proposal.runId,
				approved,
				remark: remark.trim() || undefined,
			});
			const finalRes = resp.result;
			setResult(finalRes);
			setWfStatus(finalRes?.status || (approved ? "executed" : "rejected"));

			if (approved) {
				toast(finalRes?.message || "已确认并执行完成");
				if (proposal.actionType === "export_report" && finalRes?.exportQuery) {
					await agentApi.downloadReportExport(finalRes.exportQuery);
				}
				if (
					proposal.actionType === "resolve_alerts" ||
					proposal.actionType === "create_waiver" ||
					proposal.actionType === "update_rule"
				) {
					void reload();
				}
			} else {
				toast("已驳回该项操作");
			}
		} catch (e) {
			const msg = e instanceof Error ? e.message : "提交失败，请重试";
			setErrMsg(msg);
			toast(msg, "warn");
			if (e instanceof ApiError && (e.status === 409 || e.status === 500)) {
				void agentApi
					.getHitlStatus(proposal.runId)
					.then((st) => {
						if (st.status && st.status !== "suspended") {
							setWfStatus(st.result?.status || st.status);
						}
						if (st.result) setResult(st.result);
					})
					.catch(() => {});
			}
		} finally {
			setBusy("");
		}
	};

	const isFailed = wfStatus === "failed";
	const isSettled =
		wfStatus === "executed" ||
		wfStatus === "rejected" ||
		wfStatus === "success" ||
		wfStatus === "bailed" ||
		isFailed;
	const isExecuted = result?.status === "executed" || wfStatus === "executed";
	const isRejected = result?.status === "rejected" || wfStatus === "rejected" || wfStatus === "bailed";
	const ruleBlockedByRbac = proposal.actionType === "update_rule" && !canEditRules;

	return (
		<div
			data-testid="agent-hitl-card"
			data-run-id={proposal.runId}
			data-status={wfStatus}
			className="@container my-2.5 overflow-hidden rounded-[6px] border border-rule bg-panel"
		>
			<div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule-soft bg-warn-soft/50 px-3.5 py-2">
				<div className="flex min-w-0 items-center gap-2">
					{isExecuted ? (
						<CheckCircle2 className="size-4 shrink-0 text-positive" aria-hidden="true" />
					) : isFailed ? (
						<XCircle className="size-4 shrink-0 text-negative" aria-hidden="true" />
					) : isRejected ? (
						<XCircle className="size-4 shrink-0 text-quiet" aria-hidden="true" />
					) : (
						<ShieldAlert className="size-4 shrink-0 text-warn" aria-hidden="true" />
					)}
					<span className="truncate text-sm font-semibold text-ink" title={proposal.title}>
						{proposal.title}
					</span>
				</div>
				<div className="flex shrink-0 items-center gap-1.5">
					<Pill tone="neutral">{ACTION_LABEL[proposal.actionType] || proposal.actionType}</Pill>
					{isExecuted ? (
						<Pill tone="ok">已确认执行</Pill>
					) : isFailed ? (
						<Pill tone="bad">执行失败</Pill>
					) : isRejected ? (
						<Pill tone="muted">已驳回</Pill>
					) : (
						<Pill tone={RISK_TONE[proposal.riskLevel || "medium"] || "warn"}>
							{RISK_LABEL[proposal.riskLevel || "medium"] || "待确认"}
						</Pill>
					)}
				</div>
			</div>

			<div className="flex flex-col gap-3 p-3.5 text-sm">
				<p className="m-0 leading-relaxed text-muted">{proposal.summary}</p>

				{proposal.resolvePayload?.alertIds?.length ? (
					<div className="rounded-[5px] border border-rule-soft bg-surface px-3 py-2 text-table text-muted">
						<div>
							涉及异常（{proposal.resolvePayload.alertIds.length} 条）：
							<code className="tnum ml-1 text-ink">
								{proposal.resolvePayload.alertIds.map((id) => `#${id}`).join("、")}
							</code>
						</div>
						{proposal.resolvePayload.action ? (
							<div className="mt-1">
								建议措施：<strong className="font-semibold text-ink">{proposal.resolvePayload.action}</strong>
							</div>
						) : null}
					</div>
				) : null}

				{proposal.waiverPayload ? (
					<div className="rounded-[5px] border border-rule-soft bg-surface px-3 py-2 text-table text-muted">
						<div>
							节点 ID：<code className="tnum text-ink">{proposal.waiverPayload.entityId}</code>
						</div>
						<div className="mt-1">豁免原因：{proposal.waiverPayload.reason}</div>
					</div>
				) : null}

				{proposal.ruleUpdatePayload ? (
					<div className="rounded-[5px] border border-primary/25 bg-surface px-3 py-2.5 text-table text-muted">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<span className="font-semibold text-ink">
								规则：
								{RULE_DISPLAY[proposal.ruleUpdatePayload.ruleKey]?.name ||
									proposal.ruleUpdatePayload.ruleName ||
									proposal.ruleUpdatePayload.ruleKey}
							</span>
							<span className="inline-flex items-center gap-1.5 rounded bg-raised px-2 py-0.5">
								<code className="tnum text-quiet">
									{formatRuleDisplayValue(
										proposal.ruleUpdatePayload.ruleKey,
										String(result?.beforeSnapshot?.value ?? proposal.ruleUpdatePayload.currentValue ?? "-"),
									)}
								</code>
								<ArrowRight className="size-3 text-primary" aria-hidden="true" />
								<code className="tnum font-semibold text-primary">
									{formatRuleDisplayValue(proposal.ruleUpdatePayload.ruleKey, proposal.ruleUpdatePayload.proposedValue)}
								</code>
							</span>
						</div>
						<div className="mt-1.5 text-muted">调整原因：{proposal.ruleUpdatePayload.reason}</div>
						{proposal.ruleUpdatePayload.simulationSummary ? (
							<div className="mt-1 text-table text-quiet">试算参考：{proposal.ruleUpdatePayload.simulationSummary}</div>
						) : null}
					</div>
				) : null}

				{result?.beforeSnapshot && result?.afterSnapshot ? (() => {
					const beforeObj = result.beforeSnapshot;
					const afterObj = result.afterSnapshot;
					const rKey = proposal.ruleUpdatePayload?.ruleKey || String(afterObj.rule_key || beforeObj.rule_key || "");
					const keys = [...new Set([...Object.keys(beforeObj), ...Object.keys(afterObj)])];
					return (
						<div data-testid="hitl-audit-snapshot" className="rounded-[5px] border border-rule-soft bg-raised/35 px-3 py-2 text-table text-muted">
							<div className="font-semibold text-ink">变更前后对比</div>
							<dl className="mt-1.5 space-y-1">
								{keys.map((k) => {
									const rk = k === "value" || k === "rule_value" ? rKey : undefined;
									const beforeStr = fmtSnapshotVal(beforeObj[k], k, rk);
									const afterStr = fmtSnapshotVal(afterObj[k], k, rk);
									const changed = beforeStr !== afterStr;
									return (
										<div key={k} className="flex flex-wrap items-center justify-between gap-2 border-t border-rule-soft/60 pt-1 first:border-t-0 first:pt-0">
											<dt className="text-quiet">{SNAPSHOT_FIELD_LABEL[k] || k}</dt>
											<dd className="tnum flex min-w-0 items-center gap-1.5 font-medium text-ink">
												{changed ? (
													<>
														<span className="truncate text-quiet" title={beforeStr}>{beforeStr}</span>
														<ArrowRight className="size-3 shrink-0 text-primary" aria-hidden="true" />
														<span className="truncate text-positive" title={afterStr}>{afterStr}</span>
													</>
												) : (
													<span className="truncate text-ink" title={afterStr}>{afterStr}</span>
												)}
											</dd>
										</div>
									);
								})}
							</dl>
						</div>
					);
				})() : null}

				{proposal.targets && proposal.targets.length > 0 ? (() => {
					const visibleTargets = showAllTargets ? proposal.targets : proposal.targets.slice(0, 6);
					const hiddenCount = proposal.targets.length - 6;
					return (
						<div className="overflow-hidden rounded-[5px] border border-rule-soft">
							<div tabIndex={0} role="region" aria-label="涉及业务节点明细" className="wb-scroll-fade-x overflow-x-auto focus-visible:outline-2 focus-visible:outline-primary">
								<table className="w-full min-w-[380px] border-collapse text-table">
									<thead>
										<tr className="border-b border-rule-soft bg-raised/50 text-quiet">
											<th className="px-2.5 py-1.5 text-left font-medium">{TERMINOLOGY.entitySingular}</th>
											<th className="px-2 py-1.5 text-left font-medium">动作</th>
											<th className="px-2 py-1.5 text-right font-medium">{TERMINOLOGY.primaryMetricLabel}</th>
											<th className="px-2.5 py-1.5 text-right font-medium">{TERMINOLOGY.targetMetricLabel}</th>
										</tr>
									</thead>
									<tbody className="divide-y divide-rule-soft">
										{visibleTargets.map((t, i) => (
											<tr key={`${t.alertId || t.entityId || i}`}>
												<td className="max-w-[200px] truncate px-2.5 py-1.5 text-ink" title={t.entityName || t.entityId || ""}>
													{t.entityName || t.entityId || "-"}
													{t.groupName ? <span className="block truncate text-quiet">{t.groupName}</span> : null}
												</td>
												<td className="px-2 py-1.5 text-ink">{t.action || "-"}</td>
												<td className="tnum px-2 py-1.5 text-right text-ink">
													{t.primaryMetric !== undefined ? `¥${t.primaryMetric.toFixed(0)}` : "-"}
												</td>
												<td className="tnum px-2.5 py-1.5 text-right text-ink">
													{t.unitCost !== undefined
														? t.unitCost < 0
															? TERMINOLOGY.zeroOutputLabel
															: `¥${t.unitCost.toFixed(1)}`
														: "-"}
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
										onClick={() => setShowAllTargets((v) => !v)}
										className="text-table font-medium text-primary hover:underline"
									>
										{showAllTargets ? "收起明细" : `展开其余 ${hiddenCount} 项`}
									</button>
								</div>
							) : null}
						</div>
					);
				})() : null}

				{!isSettled ? (
					<div className="flex flex-col gap-2.5 border-t border-rule-soft pt-3">
						<input
							type="text"
							value={remark}
							onChange={(e) => setRemark(e.target.value)}
							placeholder="可选：填写执行或审批备注"
							aria-label="确认备注"
							className="min-h-8 w-full rounded-[5px] border border-rule bg-surface px-2.5 text-table text-ink placeholder:text-faint focus:border-primary focus:outline-none"
						/>

						{errMsg ? (
							<div role="alert" className="text-table text-negative">
								{errMsg}
							</div>
						) : null}

						{ruleBlockedByRbac ? (
							<div className="flex items-center gap-1.5 rounded-[5px] border border-warn/30 bg-warn-soft/50 px-2.5 py-1.5 text-table text-warn">
								<Lock className="size-3.5 shrink-0" aria-hidden="true" />
								<span>仅业务主管或管理员可确认修改规则阈值。</span>
							</div>
						) : null}

						<div className="flex flex-wrap items-center justify-end gap-2">
							<Button size="sm" variant="danger" disabled={Boolean(busy) || ruleBlockedByRbac} onClick={() => void handleDecision(false)}>
								{busy === "reject" ? <Loader2 className="size-3.5 animate-spin" /> : null}
								驳回
							</Button>
							<Button size="sm" variant="primary" disabled={Boolean(busy) || ruleBlockedByRbac} onClick={() => void handleDecision(true)}>
								{busy === "approve" ? <Loader2 className="size-3.5 animate-spin" /> : null}
								批准并执行
							</Button>
						</div>
					</div>
				) : (
					<div className="flex flex-wrap items-center justify-between gap-2 border-t border-rule-soft pt-2.5 text-table">
						<div className="min-w-0 flex-1 text-muted">
							<span className={isExecuted ? "font-medium text-positive" : isFailed ? "font-medium text-negative" : "font-medium text-quiet"}>
								{isFailed ? errMsg || "操作执行未完成，请核对后重新发起" : result?.message || (isExecuted ? "已确认并执行" : "已驳回")}
							</span>
							{result?.decidedBy ? <span className="ml-2 text-quiet">确认人：{result.decidedBy}</span> : null}
						</div>
						{isExecuted && result?.exportQuery ? (
							<Button
								size="sm"
								variant="outline"
								disabled={busy === "export"}
								onClick={() => {
									if (!result.exportQuery) return;
									setBusy("export");
									void agentApi
										.downloadReportExport(result.exportQuery)
										.catch((e) => toast(e instanceof Error ? e.message : "下载失败", "warn"))
										.finally(() => setBusy(""));
								}}
								icon={<Download className="size-3.5" />}
							>
								重新下载报表
							</Button>
						) : null}
					</div>
				)}
			</div>
		</div>
	);
}
