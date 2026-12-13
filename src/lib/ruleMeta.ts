import type { RuleKind } from "../types";

export const RULE_DISPLAY: Record<string, { name: string; kind: RuleKind; unit: string; description: string }> = {
	tolerance_rate: {
		name: "阈值上浮容忍",
		kind: "percent",
		unit: "%",
		description: "单位成本低于目标阈值，或超出比例在容忍范围内时保持正常状态。例如填 5，表示不超过目标×1.05。",
	},
	good_efficiency_ratio: {
		name: "成本优秀线",
		kind: "percent",
		unit: "%",
		description: "单位成本低于目标阈值的比例线。例如 80，表示单位成本 ≤ 目标×80% 可考虑扩容。",
	},
	overrun_multiplier: {
		name: "严重超标倍数",
		kind: "multiplier",
		unit: "倍",
		description: "单位成本超过目标阈值几倍时触发高优先级告警与调优建议。例如填 1.5。",
	},
	cum_volume_pause: {
		name: "累计投入熔断线",
		kind: "money",
		unit: "￥",
		description: "观察窗口内累计投入达到该金额且单位成本仍超标时，建议暂停或止损。",
	},
	cum_window_days: {
		name: "累计回看天数",
		kind: "days",
		unit: "天",
		description: "计算滚动累计指标时往前统计的自然日窗口。",
	},
	zero_output_days: {
		name: "连续无产出天数",
		kind: "days",
		unit: "天",
		description: "连续多少天有资源投入但无有效产出时，触发熔断提醒。",
	},
	cold_start_days: {
		name: "冷启动观察期",
		kind: "days",
		unit: "天",
		description: "新建业务节点上线后多少天内仅观察不触发强动作。",
	},
	observe_days: {
		name: "操作后观察期",
		kind: "days",
		unit: "天",
		description: "人工干预或确认动作后，多少天内保持观察不重复告警。",
	},
	min_volume_threshold: {
		name: "最低统计门槛",
		kind: "money",
		unit: "￥",
		description: "单日投入低于该门槛时样本量过小，暂不自动触发规则告警。",
	},
	hide_zero_activity: {
		name: "隐藏零活跃节点",
		kind: "toggle",
		unit: "",
		description: "投入、曝光、交互、产出全为 0 时在默认台账中隐藏；任意一项非零均计入。",
	},
};

export const RULE_LABELS: Record<string, string> = {
	R1: "运行正常",
	R2: "轻微偏高留意",
	R3: "累计超标建议熔断",
	R4: "严重超标建议下调",
	R5: "连续无产出建议暂停",
	R5_WARN: "单日无产出观察",
	R6: "效率优秀可扩容",
	R7: "重点节点波动观察",
	R8: "冷启动观察期",
	R9: "已豁免/近期已操作",
	SKIP_NO_TARGET: "未配置目标阈值",
	SKIP_MIN_VOLUME: "低于最低门槛",
};

export function formatRuleDisplayValue(ruleKey: string, storedValue: string): string {
	const meta = RULE_DISPLAY[ruleKey];
	if (!meta) return storedValue;
	if (meta.kind === "toggle") {
		const on = storedValue === "true" || storedValue === "1";
		return on ? "已开启" : "已关闭";
	}
	const n = Number(storedValue);
	if (!Number.isFinite(n)) return storedValue;
	if (meta.kind === "percent") {
		const pctVal = Math.round(n * 10000) / 100;
		return `${pctVal}%`;
	}
	if (meta.kind === "money") {
		return `¥${n.toLocaleString("en-US")}`;
	}
	if (meta.kind === "days") {
		return `${n} 天`;
	}
	if (meta.kind === "multiplier") {
		return `${n} 倍`;
	}
	return storedValue;
}
