import { request } from "./client";

export interface ApiAgentSettings {
	scope: "global" | "user" | "default" | string;
	base_url: string;
	model_id: string;
	display_name: string;
	observer_model_id: string;
	embedding_model: string;
	observational_memory_enabled: boolean;
	reasoning_effort: string;
	temperature: number;
	max_steps: number;
	context_length: number;
	can_edit_global: boolean;
	has_user_override: boolean;
	updated_by?: string;
	updated_at?: string;
}

export interface ApiSaveAgentSettingsReq {
	scope?: "global" | "user";
	base_url?: string;
	model_id?: string;
	display_name?: string;
	observer_model_id?: string;
	embedding_model?: string;
	observational_memory_enabled?: boolean;
	reasoning_effort?: string;
	temperature?: number;
	max_steps?: number;
	context_length?: number;
	reset_to_global?: boolean;
}

export interface ApiGatewayModel {
	id: string;
	display_name: string;
	label: string;
	owned_by: string;
	tool_call: boolean;
	reasoning: boolean;
	reasoning_levels?: string[];
	context_length: number;
	max_output_tokens: number;
	recommended: boolean;
}

export interface ApiGatewayModelsResp {
	base_url: string;
	gateway_reachable: boolean;
	latency_ms: number;
	error?: string;
	total: number;
	models: ApiGatewayModel[];
}

export interface ApiAgentHealth {
	sidecar_url: string;
	sidecar_reachable: boolean;
	sidecar_status: string;
	sidecar_error?: string;
	storage_driver?: string;
	storage_ready: boolean;
	skills_count?: number;
	observational_memory_on?: boolean;
	knowledge_chunks_count?: number;
	knowledge_embedded_count?: number;
	connector_url?: string;
	connector_reachable?: boolean;
	connector_status?: string;
	gateway_reachable: boolean;
	gateway_base_url: string;
	settings: ApiAgentSettings;
}

export interface ApiAgentSkill {
	id: string;
	slash: string;
	name: string;
	role: string;
	summary: string;
	samplePrompt: string;
}

export interface ApiAgentThreadSummary {
	id: string;
	title: string;
	createdAt?: string;
	updatedAt?: string;
	metadata?: Record<string, unknown>;
}

export interface ApiAgentStoredMessage {
	id: string;
	role: "user" | "assistant" | "system";
	parts: Array<Record<string, unknown>>;
	createdAt?: string;
}

export interface ApiAttachedObject {
	type: "entity" | "group" | "rule" | "kb";
	id: string;
	label: string;
	subtitle?: string;
	route?: string;
	meta?: Record<string, unknown>;
}

export interface ApiPinnedFact {
	id: string;
	text: string;
	source?: string;
	createdAt: string;
}

export interface ApiMemoryState {
	threadId: string;
	workingMemory: string;
	pinnedFacts: ApiPinnedFact[];
	observationalMemory: {
		enabled: boolean;
		observerModel: string;
		activeObservations: string;
		observationTokens: number;
		pendingMessageTokens: number;
		messageThreshold: number;
		observationThreshold: number;
		generationCount: number;
		isObserving: boolean;
		isReflecting: boolean;
		lastObservedAt: string | null;
		compressionState: "normal" | "approaching" | "compressed" | "reflecting";
	};
	breakdownBase: {
		systemTokens: number;
		skillTokens: number;
		workingMemoryTokens: number;
		observationTokens: number;
		pinnedTokens: number;
		contextLimit: number;
		compressionThreshold: number;
	};
}

export interface ApiKnowledgeChunk {
	id: number;
	chunk_key: string;
	citation_id: string;
	layer: "static_sop" | "dynamic_feedback" | "semantic_catalog" | "pinned_fact" | string;
	source_type: string;
	title: string;
	content: string;
	group_name: string;
	data_date: string;
	visibility: "public" | "team" | "manager" | "private" | string;
	owner_user_id: number;
	thread_id?: string;
	tags?: string;
	metadata?: Record<string, unknown>;
	has_embedding: boolean;
	embedding_model?: string;
	embedding_dim: number;
	token_est: number;
	created_by?: string;
	updated_at?: string;
}

export interface ApiKnowledgeSearchHit extends ApiKnowledgeChunk {
	snippet: string;
	score: number;
	vector_score: number;
	keyword_score: number;
	match_mode: "hybrid" | "keyword" | string;
}

export interface ApiKnowledgeSearchResp {
	query: string;
	redacted_query: string;
	match_mode: "hybrid" | "keyword_fallback" | string;
	embedding_model: string;
	backend_driver: string;
	total_scanned: number;
	hits: ApiKnowledgeSearchHit[];
}

export interface ApiKnowledgeStats {
	total_chunks: number;
	embedded_chunks: number;
	by_layer: Record<string, number>;
	by_visibility: Record<string, number>;
	embedding_model: string;
	embedding_dim: number;
	backend_driver: string;
	pg_cutover_ready: boolean;
	redaction_enabled: boolean;
}

export interface ApiKnowledgeSyncResp {
	static_count: number;
	dynamic_count: number;
	semantic_count: number;
	embedded_count: number;
	fallback_keyword: boolean;
	embedding_model: string;
	warnings?: string[];
}

export interface ApiHitlTarget {
	alertId?: number;
	entityId?: string;
	entityName?: string;
	groupName?: string;
	action?: string;
	primaryMetric?: number;
	unitCost?: number;
	targetValue?: number;
}

export type ApiHitlActionType =
	| "resolve_alerts"
	| "create_waiver"
	| "export_records"
	| "export_report"
	| "update_rule";

export interface ApiHitlResult {
	status: "executed" | "rejected";
	actionType: ApiHitlActionType;
	title: string;
	message: string;
	decidedBy: string;
	decidedAt: string;
	beforeSnapshot?: Record<string, unknown>;
	afterSnapshot?: Record<string, unknown>;
	auditDetail?: Record<string, unknown>;
	exportQuery?: Record<string, string>;
}

export interface ApiHitlStatusResp {
	runId: string;
	status: string;
	suspendPayload?: Record<string, unknown>;
	result?: ApiHitlResult | null;
	error?: string;
}

export interface ApiHitlResumeResp {
	runId: string;
	workflowStatus: string;
	result: ApiHitlResult | null;
}

export interface ApiCrossAnalyticsReq {
	dimensions: string[];
	start_date?: string;
	end_date?: string;
	data_date?: string;
	days?: number;
	group_name?: string;
	entity_id?: string;
	only_zero_output?: boolean;
	min_volume?: number;
	sort_by?: string;
	sort_order?: "asc" | "desc";
	limit?: number;
}

export interface ApiCrossAnalyticsRow {
	dim_key: string;
	dim_label: string;
	secondary_key?: string;
	secondary_label?: string;
	entity_id?: string;
	entity_name?: string;
	group_name?: string;
	primary_metric: number;
	metric_share_pct: number;
	output_count: number;
	unit_cost: number;
	weighted_target: number;
	target_ratio_pct?: number | null;
	zero_output_volume: number;
	zero_output_ratio: number;
	overrun_volume: number;
	efficiency_rate: number;
	conversion_rate: number;
	entity_count: number;
	row_count: number;
	route?: string;
}

export interface ApiCrossAnalyticsTotals {
	primary_metric: number;
	output_count: number;
	unit_cost: number;
	weighted_target: number;
	zero_output_volume: number;
	zero_output_ratio: number;
	overrun_volume: number;
	efficiency_rate: number;
	conversion_rate: number;
	group_count: number;
	truncated: boolean;
}

export interface ApiCrossAnalyticsTrace {
	read_only_enforced: boolean;
	pool_mode: string;
	driver: string;
	source_table: string;
	timeout_ms: number;
	limit_cap: number;
	operator_scope: string;
	compiled_sql: string;
	bound_params: Record<string, unknown>;
	caliber_notes: string[];
	elapsed_ms: number;
}

export interface ApiCrossAnalyticsResp {
	dimensions: string[];
	dimension_labels: string[];
	start_date: string;
	end_date: string;
	sort_by: string;
	sort_order: string;
	limit: number;
	totals: ApiCrossAnalyticsTotals;
	rows: ApiCrossAnalyticsRow[];
	chart_suggestion: "trend" | "rank" | string;
	trace: ApiCrossAnalyticsTrace;
}

export interface ApiConnectorStatusResp {
	available: boolean;
	read_only: boolean;
	service_name: string;
	service_url: string;
	status: "ok" | "degraded" | "offline" | string;
	sources?: Array<{
		source_id: string;
		name: string;
		group_name?: string;
		status?: string;
	}>;
	rows?: Array<Record<string, unknown>>;
	start?: string;
	end?: string;
	count?: number;
	job_id?: string;
	job?: Record<string, unknown>;
	degraded_reason?: string;
	hint?: string;
	checked_at: string;
	latency_ms?: number;
}

export const agentApi = {
	health: (signal?: AbortSignal) => request<ApiAgentHealth>("/agent/health", { signal }),

	models: (baseUrl?: string, signal?: AbortSignal) =>
		request<ApiGatewayModelsResp>("/agent/models", {
			query: baseUrl ? { base_url: baseUrl } : undefined,
			signal,
		}),

	getSettings: (signal?: AbortSignal) => request<ApiAgentSettings>("/agent/settings", { signal }),

	saveSettings: (body: ApiSaveAgentSettingsReq) =>
		request<ApiAgentSettings>("/agent/settings", { method: "PUT", body }),

	skills: (signal?: AbortSignal) => request<ApiAgentSkill[]>("/agent/skills", { signal }),

	listThreads: (signal?: AbortSignal) =>
		request<{ threads: ApiAgentThreadSummary[] }>("/agent/threads", { signal }),

	renameThread: (threadId: string, title: string) =>
		request<{ id: string; title: string }>(`/agent/threads/${encodeURIComponent(threadId)}`, {
			method: "PATCH",
			body: { title },
		}),

	getThreadMessages: (threadId: string, signal?: AbortSignal) =>
		request<{
			threadId: string;
			title?: string;
			metadata?: Record<string, unknown>;
			pinnedFacts?: ApiPinnedFact[];
			messages: ApiAgentStoredMessage[];
		}>(`/agent/threads/${encodeURIComponent(threadId)}/messages`, { signal }),

	deleteThread: (threadId: string) =>
		request<{ deleted: boolean }>(`/agent/threads/${encodeURIComponent(threadId)}`, {
			method: "DELETE",
		}),

	getMemoryState: (threadId: string, activeSkill?: string, signal?: AbortSignal) =>
		request<ApiMemoryState>("/agent/memory/state", {
			query: { threadId, activeSkill: activeSkill || undefined },
			signal,
		}),

	saveWorkingMemory: (threadId: string, workingMemory: string) =>
		request<{ workingMemory: string; redactedHits: string[] }>("/agent/memory/working", {
			method: "PUT",
			body: { threadId, workingMemory },
		}),

	pinFact: (body: {
		threadId?: string;
		target: "session" | "team_kb";
		title?: string;
		text: string;
		groupName?: string;
		dataDate?: string;
		visibility?: "public" | "team" | "manager" | "private";
		tags?: string;
	}) =>
		request<{
			pin: ApiPinnedFact;
			pinnedFacts: ApiPinnedFact[];
			kbItem?: ApiKnowledgeChunk | null;
			redactedHits?: string[];
		}>("/agent/memory/pin", {
			method: "POST",
			body,
		}),

	deletePin: (pinId: string, threadId: string) =>
		request<{ pinnedFacts: ApiPinnedFact[] }>(`/agent/memory/pin/${encodeURIComponent(pinId)}`, {
			method: "DELETE",
			query: { threadId },
		}),

	listKnowledge: (
		params?: { layer?: string; group_name?: string; source_type?: string; keyword?: string; limit?: number },
		signal?: AbortSignal,
	) =>
		request<{ items: ApiKnowledgeChunk[]; total: number }>("/agent/knowledge", {
			query: params,
			signal,
		}),

	createKnowledge: (body: {
		title: string;
		content: string;
		layer?: string;
		source_type?: string;
		group_name?: string;
		data_date?: string;
		visibility?: string;
		thread_id?: string;
		tags?: string;
	}) => request<ApiKnowledgeChunk>("/agent/knowledge", { method: "POST", body }),

	deleteKnowledge: (id: number) =>
		request<null>(`/agent/knowledge/${id}`, { method: "DELETE" }),

	searchKnowledge: (body: {
		query: string;
		layer?: string;
		group_name?: string;
		source_type?: string;
		top_k?: number;
	}) => request<ApiKnowledgeSearchResp>("/agent/knowledge/search", { method: "POST", body }),

	syncKnowledge: () =>
		request<ApiKnowledgeSyncResp>("/agent/knowledge/sync", { method: "POST" }),

	knowledgeStats: (signal?: AbortSignal) =>
		request<ApiKnowledgeStats>("/agent/knowledge/stats", { signal }),

	searchContextObjects: (q: string, dataDate?: string, signal?: AbortSignal) =>
		request<{ query: string; items: ApiAttachedObject[] }>("/workbench/context-objects", {
			query: { q, data_date: dataDate || undefined },
			signal,
		}),

	queryCrossAnalytics: (body: ApiCrossAnalyticsReq, signal?: AbortSignal) =>
		request<ApiCrossAnalyticsResp>("/workbench/analytics/query", { method: "POST", body, signal }),

	connectorStatus: (signal?: AbortSignal) =>
		request<ApiConnectorStatusResp>("/workbench/connector/health", { signal }),

	getHitlStatus: (runId: string, signal?: AbortSignal) =>
		request<ApiHitlStatusResp>(`/agent/workflows/hitl/${encodeURIComponent(runId)}`, { signal }),

	resumeHitl: (body: { runId: string; approved: boolean; remark?: string }) =>
		request<ApiHitlResumeResp>("/agent/workflows/hitl/resume", {
			method: "POST",
			body,
		}),

	downloadReportExport: async (query: Record<string, string>) => {
		const blob = await request<Blob>("/workbench/alerts/export", { query, raw: true });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = `运营异常清单_${query.data_date || "最新"}.csv`;
		document.body.appendChild(a);
		a.click();
		a.remove();
		window.setTimeout(() => URL.revokeObjectURL(url), 1000);
	},
};
