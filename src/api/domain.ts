import { request } from "./client";
import type {
	AlertItem,
	AlertStats,
	EntityRecord,
	GroupSummary,
	RuleConfig,
	WaiverRecord,
} from "../types";

export interface ApiUser {
	id: number;
	username: string;
	nickname: string;
	role?: string;
	scope?: string;
	can_see_all?: boolean;
	email?: string;
	avatar?: string;
	roles?: Array<string | { key?: string; code?: string; name?: string }>;
	data_scope?: number;
}

export interface LoginResp {
	access_token: string;
	refresh_token: string;
	expires_in: number;
	user: ApiUser;
}

export interface ApiRule {
	rule_key: string;
	rule_name: string;
	description: string;
	rule_value: string;
	is_active: boolean;
	updated_at?: string;
	updated_by?: string;
}

export interface ApiRuleHistoryItem {
	id: number;
	rule_key: string;
	rule_value: string;
	operator_name: string;
	updated_at: string;
}

export interface ApiBootstrapResp {
	data_date: string;
	data_dates: string[];
	entity_count: number;
	group_count: number;
	alert_stats: AlertStats;
	status_dist: Record<string, number>;
	groups: GroupSummary[];
	rules: ApiRule[];
	waivers?: WaiverRecord[];
}

export interface ApiDailyTrendPoint {
	data_date: string;
	primary_metric: number;
	output_count: number;
	unit_cost: number | null;
	by_group?: Record<string, number>;
}

export interface ApiOverviewResp {
	data_date: string;
	prev_date?: string;
	total_primary_metric: number;
	prev_primary_metric: number;
	total_output_count: number;
	overall_unit_cost: number | null;
	weighted_target: number;
	health_dist: Record<string, number>;
	trend: ApiDailyTrendPoint[];
	groups: GroupSummary[];
	open_alerts: AlertItem[];
}

export interface ApiEntitiesResp {
	list: EntityRecord[];
	total: number;
	page: number;
	page_size: number;
}

export interface ApiEntityDetailResp {
	entity: EntityRecord;
	timeline: Array<{
		data_date: string;
		primary_metric: number;
		output_count: number;
		unit_cost: number | null;
		target_value: number;
		efficiency_rate: number;
		conversion_rate: number;
		recommended_action: string;
	}>;
	alerts: AlertItem[];
	waivers: WaiverRecord[];
}

export interface ApiRuleSimulateResp {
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

export type ViewScope = "entity_ledger" | "overview_groups" | "alert_queue" | "daily_metrics";

export interface ApiFieldMetaItem {
	field_key: string;
	display_name: string;
	group_key: string;
	group_label: string;
	unit?: string;
	formula_desc?: string;
	sortable?: boolean;
	locked?: boolean;
	default_show?: boolean;
	is_ignored?: boolean;
	view_scopes?: string;
}

export interface ApiFieldManageItem extends ApiFieldMetaItem {
	id?: number;
}

export interface ApiFieldPresetItem {
	key: string;
	name: string;
	description: string;
	cols: string[];
	density?: "comfortable" | "compact";
}

export interface ApiSavedViewPreset {
	id: string;
	name: string;
	visible_cols: string[];
	density?: "comfortable" | "compact";
	group_mode?: string;
}

export interface ApiFieldCatalogResp {
	scope: ViewScope;
	fields: ApiFieldMetaItem[];
	presets: ApiFieldPresetItem[];
	default_cols: string[];
}

export interface ApiViewPrefResp {
	scope: ViewScope;
	visible_cols: string[];
	active_preset: string;
	density: "comfortable" | "compact";
	group_mode?: string;
	sort_by?: string;
	sort_order?: "asc" | "desc";
	saved_views: ApiSavedViewPreset[];
}

export interface ApiDBMetrics {
	driver: string;
	database_name?: string;
	schema_version?: number;
	corrupted?: boolean;
	db_size_bytes: number;
	wal_size_bytes: number;
	write_pool?: { in_use: number; max_open_connections: number };
	read_pool?: { in_use: number; max_open_connections: number };
	monitor?: { total_queries: number; slow_queries: number; retry_succeeded: number };
	backups?: Array<{ file_name: string; size_bytes: number; created_at: string }>;
	kernel?: { user_version?: number };
	mysql_kernel?: {
		buffer_pool_size_bytes: number;
		buffer_pool_hit_ratio: number;
		fragmented_bytes: number;
		sort_merge_passes: number;
		row_lock_waits: number;
		deadlocks: number;
		collation_connection?: string;
		diagnostics?: string[];
	};
	pg_kernel?: {
		shared_buffers_bytes: number;
		cache_hit_ratio: number;
		dead_tuple_total: number;
		idle_in_tx_conns: number;
		waiting_locks: number;
		pg_trgm_enabled: boolean;
		pg_vector_enabled: boolean;
		pg_stat_statements_enabled: boolean;
		read_only_pool_isolated: boolean;
		statement_timeout_ms?: number;
		lock_timeout_ms?: number;
		idle_in_tx_timeout_ms?: number;
		active_conns: number;
		max_connections: number;
		longest_tx_sec: number;
		top_slow_statements?: Array<{ query: string; calls: number; mean_exec_time_ms: number }>;
		diagnostics?: string[];
	};
}

export const domainApi = {
	login: (username: string, password: string) =>
		request<LoginResp>("/auth/login", { method: "POST", body: { username, password }, skipAuthRefresh: true }),

	changePassword: (old_password: string, new_password: string) =>
		request<null>("/auth/password", { method: "POST", body: { old_password, new_password } }),

	bootstrap: (query?: { data_date?: string }, signal?: AbortSignal) =>
		request<ApiBootstrapResp>("/workbench/bootstrap", { query, signal }),

	overview: (query: { data_date?: string; trend_days?: number }, signal?: AbortSignal) =>
		request<ApiOverviewResp>("/workbench/overview", { query, signal }),

	entities: (
		query: {
			data_date?: string;
			group_id?: string;
			health_status?: string;
			keyword?: string;
			sort_by?: string;
			sort_order?: "asc" | "desc";
			page?: number;
			page_size?: number;
		},
		signal?: AbortSignal,
	) => request<ApiEntitiesResp>("/workbench/entities", { query, signal }),

	entityDetail: (
		entityId: string,
		query?: { days?: number; start_date?: string; end_date?: string },
		signal?: AbortSignal,
	) => request<ApiEntityDetailResp>(`/workbench/entities/${encodeURIComponent(entityId)}`, { query, signal }),

	updateEntityTarget: (entityId: string, target_value: number) =>
		request<EntityRecord>(`/workbench/entities/${encodeURIComponent(entityId)}/target`, {
			method: "PUT",
			body: { target_value },
		}),

	resolveAlert: (
		alertId: number,
		body: { status: "resolved" | "dismissed" | "acknowledged"; action?: string; note?: string },
	) => request<AlertItem>(`/workbench/alerts/${alertId}/resolve`, { method: "POST", body }),

	rules: (signal?: AbortSignal) => request<ApiRule[]>("/workbench/rules", { signal }),

	saveRule: (ruleKey: string, rule_value: string) =>
		request<ApiRule>(`/workbench/rules/${encodeURIComponent(ruleKey)}`, {
			method: "PUT",
			body: { rule_value },
		}),

	ruleHistory: (ruleKey: string, signal?: AbortSignal) =>
		request<ApiRuleHistoryItem[]>(`/workbench/rules/${encodeURIComponent(ruleKey)}/history`, { signal }),

	simulateRules: (body: { overrides: Record<string, string>; days?: number }) =>
		request<ApiRuleSimulateResp>("/workbench/rules/simulate", { method: "POST", body }),

	waivers: (activeOnly = true, signal?: AbortSignal) =>
		request<WaiverRecord[]>("/workbench/waivers", { query: { active_only: activeOnly }, signal }),

	createWaiver: (body: { entity_id: string; reason: string; days?: number; end_date?: string }) =>
		request<WaiverRecord>("/workbench/waivers", { method: "POST", body }),

	cancelWaiver: (id: number) =>
		request<null>(`/workbench/waivers/${id}`, { method: "DELETE" }),

	fieldCatalog: (scope: ViewScope, signal?: AbortSignal) =>
		request<ApiFieldCatalogResp>("/workbench/fields", { query: { scope }, signal }),

	viewPref: (scope: ViewScope, signal?: AbortSignal) =>
		request<ApiViewPrefResp>(`/workbench/views/${encodeURIComponent(scope)}`, { signal }),

	saveViewPref: (scope: ViewScope, body: Partial<ApiViewPrefResp>) =>
		request<ApiViewPrefResp>(`/workbench/views/${encodeURIComponent(scope)}`, { method: "PUT", body }),

	manageFields: (signal?: AbortSignal) =>
		request<ApiFieldManageItem[]>("/workbench/fields/manage", { signal }),

	updateFieldMeta: (
		fieldKey: string,
		body: { display_name: string; formula_desc: string; default_show: boolean; is_ignored: boolean },
	) =>
		request<ApiFieldManageItem>(`/workbench/fields/${encodeURIComponent(fieldKey)}`, {
			method: "PUT",
			body,
		}),

	resetFields: () => request<ApiFieldManageItem[]>("/workbench/fields/reset", { method: "POST" }),

	dbMetrics: (signal?: AbortSignal) => request<ApiDBMetrics>("/system/db/metrics", { signal }),

	dbCheckpoint: (mode: "truncate" | "passive" = "truncate") =>
		request<null>("/system/db/checkpoint", { method: "POST", body: { mode } }),

	dbBackup: () => request<{ file_name: string; size_bytes: number }>("/system/db/backup", { method: "POST" }),

	dbCheck: (mode: "quick" | "full" = "quick") =>
		request<{ ok: boolean; details?: string }>("/system/db/check", { method: "POST", body: { mode } }),

	dbMaintain: (op: "analyze" | "optimize" | "vacuum" | "reindex") =>
		request<{ tables?: string[]; duration_ms?: number }>("/system/db/maintain", { method: "POST", body: { op } }),

	toRuleConfig: (r: ApiRule): RuleConfig => ({
		rule_key: r.rule_key,
		name: r.rule_name || r.rule_key,
		kind: "number" as unknown as RuleConfig["kind"],
		unit: "",
		description: r.description,
		rule_value: r.rule_value,
		active: r.is_active,
		updated_at: r.updated_at ?? "",
		updated_by: r.updated_by ?? "",
	}),
};
