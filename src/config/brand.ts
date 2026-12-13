export interface NavItemConfig {
	to: string;
	label: string;
	icon: "LayoutDashboard" | "Layers" | "SlidersHorizontal" | "Sparkles" | "Settings";
	group: "core" | "agent" | "system";
	end?: boolean;
}

export interface DemoCredential {
	role: string;
	username: string;
	password: string;
	scopeHint: string;
}

export const BRAND_CONFIG = {
	name: "PixelProof",
	shortName: "PixelProof",
	slug: "pixelproof",
	tagline: "Bittensor 前端数据服务子网：设计稿到零 Bug 前端代码，Playwright + Agent 原生 ego-lite 协议 12 秒客观验证",
	pageTitleSuffix: "PixelProof",
	storagePrefix: "wb",
} as const;

export const TERMINOLOGY = {
	entitySingular: "子网矿工",
	entityPlural: "子网矿工",
	groupLabel: "评估赛道",
	primaryMetricLabel: "视觉还原 (SSIM)",
	outputMetricLabel: "交互通过率",
	targetMetricLabel: "激励权重",
	thresholdLabel: "及格门槛 (60)",
	alertLabel: "合规/碰撞告警",
	ruleLabel: "验收契约",
	waiverLabel: "动态变异豁免",
	copilotLabel: "智能验收官",
	zeroOutputLabel: "Gate G=0 淘汰",
	healthStatusLabel: "沙盒状态",
} as const;

export const NAV_ITEMS: NavItemConfig[] = [
	{ to: "/", label: "黑客松主页", icon: "LayoutDashboard", group: "core", end: true },
	{ to: "/workbench", label: "运营工作台", icon: "Layers", group: "core" },
	{ to: "/rules", label: "规则中心", icon: "SlidersHorizontal", group: "core" },
	{ to: "/copilot", label: "助手工作台", icon: "Sparkles", group: "agent" },
	{ to: "/settings", label: "系统设置", icon: "Settings", group: "system" },
];

export const NAV_GROUPS: Array<{ group: string; items: NavItemConfig[] }> = [
	{ group: "运营核心", items: NAV_ITEMS.filter((i) => i.group === "core") },
	{ group: "智能协同", items: NAV_ITEMS.filter((i) => i.group === "agent") },
	{ group: "系统配置", items: NAV_ITEMS.filter((i) => i.group === "system") },
];

export const DEMO_CREDENTIALS: DemoCredential[] = [
	{ role: "管理员", username: "admin", password: "Admin@123", scopeHint: "全局视角 · 系统运维 · 规则配置" },
	{ role: "业务主管", username: "manager", password: "Manager@123", scopeHint: "全局视角 · 阈值审批 · 团队知识库" },
	{ role: "一线专员", username: "operator", password: "Operator@123", scopeHint: "仅 Group Alpha 数据（RBAC 隔离示例）" },
];
