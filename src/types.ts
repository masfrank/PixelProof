export type RuleKind = "percent" | "money" | "days" | "multiplier" | "toggle";
export type HealthStatus = "正常" | "偏高" | "严重超标" | "无产出" | "豁免中" | "无阈值" | "无活动";
export type AlertStatus = "open" | "acknowledged" | "resolved" | "dismissed";
export type AlertSeverity = "high" | "medium" | "low";

export interface User {
	id: number;
	name: string;
	role: "admin" | "manager" | "operator";
	username: string;
	email: string;
	scope: string[];
}

export interface GroupSummary {
	group_id: string;
	group_name: string;
	entity_count: number;
	open_alerts: number;
	primary_metric: number;
	output_count: number;
	unit_cost: number;
	target_value: number;
	health_status: HealthStatus | string;
}

export interface EntityRecord {
	id: string;
	entity_id: string;
	entity_name: string;
	group_id: string;
	group_name: string;
	owner: string;
	status: "active" | "paused" | "observing";
	health_status: HealthStatus | string;
	primary_metric: number;
	output_count: number;
	unit_cost: number;
	target_value: number;
	efficiency_rate: number;
	conversion_rate: number;
	day_diff: number | null;
	rolling_7d_cost: number;
	overrun_amount: number;
	recommended_action: string;
	rule_hit: string;
	updated_at: string;
	remark?: string;
}

export interface AlertItem {
	id: number;
	data_date: string;
	entity_id: string;
	entity_name: string;
	group_name: string;
	owner: string;
	severity: AlertSeverity;
	rule_hit: string;
	title: string;
	summary: string;
	recommended_action: string;
	primary_metric: number;
	unit_cost: number;
	target_value: number;
	overrun_amount: number;
	status: AlertStatus;
	resolved_by?: string;
	resolved_at?: string;
	resolution_note?: string;
}

export interface RuleConfig {
	rule_key: string;
	name: string;
	kind: RuleKind;
	unit: string;
	description: string;
	rule_value: string;
	active: boolean;
	updated_at: string;
	updated_by: string;
}

export interface WaiverRecord {
	id: number;
	entity_id: string;
	entity_name: string;
	group_name: string;
	reason: string;
	start_date: string;
	end_date: string;
	operator: string;
	created_at: string;
	active: boolean;
}

export interface AlertStats {
	open: number;
	high_severity: number;
	resolved_today: number;
	total_today: number;
}
