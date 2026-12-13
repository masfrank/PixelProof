export type AccentPresetId = "cobalt" | "forest" | "terracotta" | "teal" | "amber";

export interface AccentPreset {
	id: AccentPresetId;
	label: string;
	description: string;
	lightPrimary: string;
	darkPrimary: string;
}

export const DEFAULT_ACCENT_PRESET: AccentPresetId = "teal";

export const ACCENT_PRESETS: AccentPreset[] = [
	{
		id: "cobalt",
		label: "普鲁士蓝",
		description: "冷静严谨的金融/运营台账主色",
		lightPrimary: "#1b4999",
		darkPrimary: "#6b9eff",
	},
	{
		id: "forest",
		label: "冷杉绿",
		description: "适合制造、能源与供应链运维台",
		lightPrimary: "#176b4c",
		darkPrimary: "#45b88a",
	},
	{
		id: "terracotta",
		label: "陶土红",
		description: "高辨识度零售与风控告警主色",
		lightPrimary: "#a63d2b",
		darkPrimary: "#f07c67",
	},
	{
		id: "teal",
		label: "深海青",
		description: "适合 SaaS 研发效能与观测平台",
		lightPrimary: "#16687a",
		darkPrimary: "#48b9d1",
	},
	{
		id: "amber",
		label: "琥珀金",
		description: "沉稳暖调财务与资产调度工作台",
		lightPrimary: "#8f5306",
		darkPrimary: "#e0a33a",
	},
];

export function isAccentPresetId(v: string | null | undefined): v is AccentPresetId {
	return v === "cobalt" || v === "forest" || v === "terracotta" || v === "teal" || v === "amber";
}
