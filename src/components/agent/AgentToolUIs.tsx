import type { StreamSmoothingPreset } from "@lobehub/streamdown";
import { useAssistantToolUI, type ToolCallMessagePartComponent } from "@assistant-ui/react";
import { CheckCircle2, ChevronRight, Database, Loader2, Sparkles, XCircle } from "lucide-react";
import { Component, type ReactNode } from "react";
import type { ApiConnectorStatusResp, ApiCrossAnalyticsResp, ApiKnowledgeSearchResp } from "../../api/agent";
import { TERMINOLOGY } from "../../config/brand";
import { AgentAnalyticsCard } from "./AgentAnalyticsCard";
import { AgentChartCard, type AgentChartPayload } from "./AgentChartCard";
import { AgentCitationCards } from "./AgentCitationCards";
import { AgentConnectorCard } from "./AgentConnectorCard";
import { AgentEntityCards, type AgentEntityCardsPayload } from "./AgentEntityCards";
import { AgentExecBriefCard, type AgentExecBriefPayload } from "./AgentExecBriefCard";
import { AgentHitlCard, type AgentHitlToolOutput } from "./AgentHitlCard";
import { AgentRuleSimCard, type AgentRuleSimPayload } from "./AgentRuleSimCard";
import { AgentStreamMarkdown, StreamingReasoningTrace } from "./AgentStreamMarkdown";

const TOOL_LABELS: Record<string, string> = {
	get_overview_briefing: "读取运营总览概况",
	list_entities: "查询业务节点台账",
	get_entity_timeline: "查看节点分日走势",
	list_alerts: "查询异常提醒与命中规则",
	search_knowledge: "检索团队知识库",
	list_rules: "读取当前规则阈值",
	get_field_catalog: "读取指标口径说明",
	simulate_rules: "试算规则调整影响",
	get_exec_brief: "汇总周期经营数据",
	query_analytics: "多维交叉拆解数据",
	get_connector_status: "检查外部数据连接状态",
	render_chart: "生成数据图表",
	render_entity_cards: "整理业务节点卡片",
	propose_hitl_action: "生成待确认操作单",
};

function safeStringify(v: unknown, maxLen = 1200): string {
	try {
		const raw = typeof v === "string" ? v : JSON.stringify(v, null, 2);
		if (!raw) return "";
		return raw.length > maxLen ? `${raw.slice(0, maxLen)}\n…（已截断，共 ${raw.length} 字符）` : raw;
	} catch {
		return String(v ?? "");
	}
}

const PARAM_KEY_LABELS: Record<string, string> = {
	dataDate: "数据日期",
	data_date: "数据日期",
	startDate: "开始日期",
	start_date: "开始日期",
	endDate: "结束日期",
	end_date: "结束日期",
	groupName: TERMINOLOGY.groupLabel,
	group_name: TERMINOLOGY.groupLabel,
	entityId: "节点 ID",
	entity_id: "节点 ID",
	days: "统计天数",
	severity: "严重等级",
	query: "关键词",
	limit: "展示条数",
	dimensions: "统计维度",
	sortBy: "排序字段",
	sort_by: "排序字段",
	onlyZeroOutput: `仅看${TERMINOLOGY.zeroOutputLabel}`,
	only_zero_output: `仅看${TERMINOLOGY.zeroOutputLabel}`,
	status: "状态",
};

function parseTraceParamPills(argsText?: string): Array<{ label: string; value: string }> {
	if (!argsText || argsText === "{}") return [];
	try {
		const obj = JSON.parse(argsText) as Record<string, unknown>;
		if (!obj || typeof obj !== "object" || Array.isArray(obj)) return [];
		return Object.entries(obj)
			.filter(([, v]) => v !== undefined && v !== null && v !== "")
			.map(([k, v]) => ({
				label: PARAM_KEY_LABELS[k] || k,
				value: typeof v === "boolean" ? (v ? "是" : "否") : Array.isArray(v) ? v.map((x) => String(x)).join("、") : String(v),
			}));
	} catch {
		return [];
	}
}

function summarizeTraceResult(result: unknown): string {
	if (result === undefined || result === null) return "";
	if (typeof result === "string") {
		return result.length > 80 ? "已返回文本结果" : result;
	}
	if (Array.isArray(result)) return `已返回 ${result.length} 条记录`;
	if (typeof result === "object") {
		const rec = result as Record<string, unknown>;
		for (const k of ["items", "rows", "hits", "entities", "alerts", "days"]) {
			if (Array.isArray(rec[k])) {
				return `已获取 ${(rec[k] as unknown[]).length} 条数据`;
			}
		}
		if (typeof rec.total === "number") return `匹配共 ${rec.total} 条`;
		return "已完成查询";
	}
	return "已完成查询";
}

function extractToolErrorText(result: unknown, status: { type: string; reason?: string; error?: unknown }): string {
	const cleanText = (raw: string): string => {
		const trimmed = raw.trim();
		if (!trimmed) return "";
		if (/ECONNREFUSED|fetch failed|SyntaxError|TypeError|Mastra|sidecar/i.test(trimmed)) {
			return "数据查询未完成，请稍后重试";
		}
		return trimmed;
	};
	if (typeof result === "string") {
		const c = cleanText(result);
		if (c) return c;
	}
	if (result && typeof result === "object") {
		const rec = result as Record<string, unknown>;
		if (typeof rec.error === "string") {
			const c = cleanText(rec.error);
			if (c) return c;
		}
		if (typeof rec.message === "string") {
			const c = cleanText(rec.message);
			if (c) return c;
		}
	}
	if (status.error instanceof Error && status.error.message) {
		const c = cleanText(status.error.message);
		if (c) return c;
	}
	if (typeof status.error === "string") {
		const c = cleanText(status.error);
		if (c) return c;
	}
	return status.reason === "cancelled" ? "查询已取消" : "数据查询未完成，请稍后重试";
}

function ToolErrorNotice({ label, detail }: { label: string; detail: string }) {
	return (
		<div
			role="alert"
			data-testid="agent-tool-error"
			className="my-2 flex items-start gap-2 rounded-[6px] border border-negative/35 bg-negative-soft/60 px-3 py-2 text-table text-negative"
		>
			<XCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
			<div className="min-w-0 flex-1">
				<div className="font-semibold">{label}未完成</div>
				<div className="mt-0.5 break-words text-table opacity-90">{detail}</div>
			</div>
		</div>
	);
}

export class ToolCardErrorBoundary extends Component<{ label: string; children: ReactNode }, { err: string | null }> {
	state: { err: string | null } = { err: null };

	static getDerivedStateFromError(error: Error) {
		return { err: error?.message || "组件渲染异常" };
	}

	render() {
		if (this.state.err) {
			return <ToolErrorNotice label={this.props.label} detail={this.state.err} />;
		}
		return this.props.children;
	}
}

const VALID_CHART_TYPES = new Set(["trend", "rank", "stacked", "health_dist"]);

export function AgentToolRegistrations({ onNavigate }: { onNavigate: (route: string) => void }) {
	useAssistantToolUI({
		toolName: "render_chart",
		render: ({ args, result, status }) => {
			if (status.type === "incomplete") {
				return <ToolErrorNotice label="图表渲染" detail={extractToolErrorText(result, status)} />;
			}
			const payload = (result && typeof result === "object" ? result : args) as AgentChartPayload | undefined;
			if (!payload?.title || !VALID_CHART_TYPES.has(String(payload.chartType || ""))) {
				if (status.type === "running") {
					return (
						<div className="my-2 flex items-center gap-2 rounded-[6px] border border-rule bg-raised/50 px-3 py-2 text-table text-muted">
							<Loader2 className="size-3.5 animate-spin text-primary" aria-hidden="true" />
							<span>正在绘制运营图表…</span>
						</div>
					);
				}
				return payload?.title ? <ToolErrorNotice label="图表渲染" detail="当前数据暂不支持该图表展示" /> : null;
			}
			return (
				<ToolCardErrorBoundary label="图表渲染">
					<AgentChartCard payload={payload} />
				</ToolCardErrorBoundary>
			);
		},
	});

	useAssistantToolUI({
		toolName: "render_entity_cards",
		render: ({ args, result, status }) => {
			if (status.type === "incomplete") {
				return <ToolErrorNotice label="业务节点卡片" detail={extractToolErrorText(result, status)} />;
			}
			const payload = (result && typeof result === "object" ? result : args) as AgentEntityCardsPayload | undefined;
			if (!payload?.items?.length) {
				if (status.type === "running") {
					return (
						<div className="my-2 flex items-center gap-2 rounded-[6px] border border-rule bg-raised/50 px-3 py-2 text-table text-muted">
							<Loader2 className="size-3.5 animate-spin text-primary" aria-hidden="true" />
							<span>正在整理业务节点详情…</span>
						</div>
					);
				}
				return null;
			}
			return (
				<ToolCardErrorBoundary label="业务节点卡片">
					<AgentEntityCards payload={payload} onNavigate={onNavigate} />
				</ToolCardErrorBoundary>
			);
		},
	});

	useAssistantToolUI({
		toolName: "search_knowledge",
		render: ({ result, status }) => {
			if (status.type === "running") {
				return (
					<div className="my-2 flex items-center gap-2 rounded-[6px] border border-rule bg-raised/50 px-3 py-2 text-table text-muted">
						<Loader2 className="size-3.5 animate-spin text-primary" aria-hidden="true" />
						<span>正在查找团队知识库…</span>
					</div>
				);
			}
			const rec = result && typeof result === "object" ? (result as Record<string, unknown>) : null;
			if (status.type === "incomplete" || !rec || !Array.isArray(rec.hits)) {
				return <ToolErrorNotice label="知识库检索" detail={extractToolErrorText(result, status)} />;
			}
			return (
				<ToolCardErrorBoundary label="知识库检索">
					<AgentCitationCards payload={result as ApiKnowledgeSearchResp} />
				</ToolCardErrorBoundary>
			);
		},
	});

	useAssistantToolUI({
		toolName: "simulate_rules",
		render: ({ result, status }) => {
			if (status.type === "running") {
				return (
					<div className="my-2 flex items-center gap-2 rounded-[6px] border border-rule bg-raised/50 px-3 py-2 text-table text-muted">
						<Loader2 className="size-3.5 animate-spin text-primary" aria-hidden="true" />
						<span>正在用历史数据试算规则调整效果…</span>
					</div>
				);
			}
			const rec = result && typeof result === "object" ? (result as Record<string, unknown>) : null;
			if (status.type === "incomplete" || !rec || typeof rec.total_evaluated_rows !== "number" || !Number.isFinite(rec.total_evaluated_rows)) {
				return <ToolErrorNotice label="规则调整试算" detail={extractToolErrorText(result, status)} />;
			}
			return (
				<ToolCardErrorBoundary label="规则调整试算">
					<AgentRuleSimCard payload={result as AgentRuleSimPayload} />
				</ToolCardErrorBoundary>
			);
		},
	});

	useAssistantToolUI({
		toolName: "get_exec_brief",
		render: ({ result, status }) => {
			if (status.type === "running") {
				return (
					<div className="my-2 flex items-center gap-2 rounded-[6px] border border-rule bg-raised/50 px-3 py-2 text-table text-muted">
						<Loader2 className="size-3.5 animate-spin text-primary" aria-hidden="true" />
						<span>正在汇总经营周报/月报数据…</span>
					</div>
				);
			}
			const rec = result && typeof result === "object" ? (result as Record<string, unknown>) : null;
			if (status.type === "incomplete" || !rec || typeof rec.total_primary_metric !== "number" || !Number.isFinite(rec.total_primary_metric)) {
				return <ToolErrorNotice label="经营数据汇总" detail={extractToolErrorText(result, status)} />;
			}
			return (
				<ToolCardErrorBoundary label="经营数据汇总">
					<AgentExecBriefCard payload={result as AgentExecBriefPayload} />
				</ToolCardErrorBoundary>
			);
		},
	});

	useAssistantToolUI({
		toolName: "query_analytics",
		render: ({ result, status }) => {
			if (status.type === "running") {
				return (
					<div className="my-2 flex items-center gap-2 rounded-[6px] border border-rule bg-raised/50 px-3 py-2 text-table text-muted">
						<Loader2 className="size-3.5 animate-spin text-primary" aria-hidden="true" />
						<span>正在按指定维度拆解数据…</span>
					</div>
				);
			}
			const rec = result && typeof result === "object" ? (result as Record<string, unknown>) : null;
			if (status.type === "incomplete" || !rec || !Array.isArray(rec.rows)) {
				return <ToolErrorNotice label="多维数据拆解" detail={extractToolErrorText(result, status)} />;
			}
			return (
				<ToolCardErrorBoundary label="多维数据拆解">
					<AgentAnalyticsCard payload={result as ApiCrossAnalyticsResp} onNavigate={onNavigate} />
				</ToolCardErrorBoundary>
			);
		},
	});

	useAssistantToolUI({
		toolName: "get_connector_status",
		render: ({ result, status }) => {
			if (status.type === "running") {
				return (
					<div className="my-2 flex items-center gap-2 rounded-[6px] border border-rule bg-raised/50 px-3 py-2 text-table text-muted">
						<Loader2 className="size-3.5 animate-spin text-primary" aria-hidden="true" />
						<span>正在检查外部数据连接器…</span>
					</div>
				);
			}
			const rec = result && typeof result === "object" ? (result as Record<string, unknown>) : null;
			if (status.type === "incomplete" || !rec || typeof rec.available !== "boolean") {
				return <ToolErrorNotice label="连接器状态" detail={extractToolErrorText(result, status)} />;
			}
			return (
				<ToolCardErrorBoundary label="连接器状态">
					<AgentConnectorCard toolName="get_connector_status" payload={result as ApiConnectorStatusResp} />
				</ToolCardErrorBoundary>
			);
		},
	});

	useAssistantToolUI({
		toolName: "propose_hitl_action",
		render: ({ result, status }) => {
			if (status.type === "running") {
				return (
					<div className="my-2 flex items-center gap-2 rounded-[6px] border border-warn/40 bg-warn-soft/50 px-3 py-2 text-table text-warn">
						<Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
						<span>正在生成待确认操作单…</span>
					</div>
				);
			}
			const rec = result && typeof result === "object" ? (result as Record<string, unknown>) : null;
			if (status.type === "incomplete" || !rec || typeof rec.runId !== "string" || !rec.runId) {
				return <ToolErrorNotice label="生成待确认操作" detail={extractToolErrorText(result, status)} />;
			}
			return (
				<ToolCardErrorBoundary label="生成待确认操作">
					<AgentHitlCard proposal={result as AgentHitlToolOutput} />
				</ToolCardErrorBoundary>
			);
		},
	});

	return null;
}

export const ToolTraceFallback: ToolCallMessagePartComponent = ({ toolName, argsText, result, status }) => {
	const label = TOOL_LABELS[toolName] || "查询运营数据";
	const running = status.type === "running";
	const failed = status.type === "incomplete";

	return (
		<details data-testid="agent-tool-trace" className="wb-accordion group my-1.5 rounded-[5px] border border-rule-soft bg-raised/45 text-table">
			<summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-2.5 py-1.5 select-none [&::-webkit-details-marker]:hidden">
				<span className="flex min-w-0 items-center gap-1.5 text-muted">
					<ChevronRight className="size-3 shrink-0 text-quiet transition-transform duration-[var(--dur-fast)] group-open:rotate-90" aria-hidden="true" />
					<Database className="size-3 shrink-0 text-primary" aria-hidden="true" />
					<span className="truncate font-medium text-ink">{label}</span>
				</span>
				<span className="flex shrink-0 items-center gap-1 text-table">
					{running ? (
						<>
							<Loader2 className="size-3 animate-spin text-primary" aria-hidden="true" />
							<span className="text-primary">查询中</span>
						</>
					) : failed ? (
						<>
							<XCircle className="size-3 text-negative" aria-hidden="true" />
							<span className="text-negative">异常</span>
						</>
					) : (
						<>
							<CheckCircle2 className="size-3 text-positive" aria-hidden="true" />
							<span className="text-positive">已完成</span>
						</>
					)}
				</span>
			</summary>
			<div className="space-y-2 border-t border-rule-soft px-2.5 py-2 text-table text-quiet">
				{(() => {
					const paramPills = parseTraceParamPills(argsText);
					const resultSummary = summarizeTraceResult(result);
					return (
						<>
							{paramPills.length > 0 ? (
								<div className="flex flex-wrap items-center gap-1.5">
									<span className="font-medium text-muted">查询条件：</span>
									{paramPills.map((p) => (
										<span key={p.label} className="tnum rounded border border-rule-soft bg-panel px-1.5 py-0.5 text-ink">
											{p.label}：{p.value}
										</span>
									))}
								</div>
							) : null}
							{resultSummary ? (
								<div>
									<span className="font-medium text-muted">查询结果：</span>
									<span className="text-ink">{resultSummary}</span>
								</div>
							) : null}
							{(argsText && argsText !== "{}") || result !== undefined ? (
								<details className="rounded border border-rule-soft bg-panel/60 px-2 py-1">
									<summary className="cursor-pointer text-table text-quiet select-none hover:text-ink">查看原始数据（排障用）</summary>
									<div className="mt-1.5 space-y-1.5">
										{argsText && argsText !== "{}" ? (
											<div>
												<div className="font-medium text-muted">请求参数</div>
												<pre className="mt-0.5 max-h-28 overflow-auto rounded bg-panel p-1.5 font-mono text-table text-ink">{argsText}</pre>
											</div>
										) : null}
										{result !== undefined ? (
											<div>
												<div className="font-medium text-muted">返回数据</div>
												<pre className="mt-0.5 max-h-40 overflow-auto rounded bg-panel p-1.5 font-mono text-table text-ink">
													{safeStringify(result, 900)}
												</pre>
											</div>
										) : null}
									</div>
								</details>
							) : null}
						</>
					);
				})()}
			</div>
		</details>
	);
};

export function ReasoningTracePart({
	text,
	streaming = false,
	hasAnswerStarted = false,
}: {
	text: string;
	streaming?: boolean;
	hasAnswerStarted?: boolean;
}) {
	return <StreamingReasoningTrace text={text} streaming={streaming} hasAnswerStarted={hasAnswerStarted} />;
}

export function MarkdownTextPart({
	text,
	streaming = false,
	smoothing = "balanced",
	onCitationClick,
	onEntityClick,
}: {
	text: string;
	streaming?: boolean;
	smoothing?: StreamSmoothingPreset;
	onCitationClick?: (citationId: string) => void;
	onEntityClick?: (entityId: string) => void;
}) {
	return (
		<AgentStreamMarkdown
			text={text}
			streaming={streaming}
			smoothing={smoothing}
			onCitationClick={onCitationClick}
			onEntityClick={onEntityClick}
		/>
	);
}

export function SkillBadge({ name }: { slash?: string; name: string }) {
	return (
		<span className="inline-flex items-center gap-1 rounded-[4px] border border-primary/30 bg-primary-soft px-2 py-0.5 text-table font-medium text-primary">
			<Sparkles className="size-3" aria-hidden="true" />
			<span>{name}</span>
		</span>
	);
}
