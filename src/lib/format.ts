export const money = (n: number | null | undefined, dp = 2) =>
	n == null || Number.isNaN(n)
		? "-"
		: "¥" + n.toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp });

export const yuan = (n: number | null | undefined) =>
	n == null ? "-" : "¥" + Math.round(n).toLocaleString("en-US");

export const num = (n: number | null | undefined, dp = 0) =>
	n == null ? "-" : n.toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp });

export const pct = (n: number, dp = 1) => (n * 100).toFixed(dp) + "%";

/** 单位成本展示：有投入但产出为 0 时印「无产出」，无数据显示 - */
export const unitMetric = (volume: number, output: number) => {
	if (output > 0) return money(volume / output);
	if (volume > 0) return "无产出";
	return "-";
};

export const signed = (n: number, dp = 1) =>
	(n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toFixed(dp) + "%";

export const signedMoney = (n: number) =>
	(n > 0 ? "+" : n < 0 ? "−" : "") +
	"¥" +
	Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const md = (date: string) => {
	const [, m, d] = date.split("-");
	return `${Number(m)}/${Number(d)}`;
};

export const weekday = (date: string) => "日一二三四五六"[new Date(date + "T00:00:00").getDay()];

export const today = () => {
	const d = new Date();
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const addDays = (date: string, n: number) => {
	const [y, m, d] = date.split("-").map(Number);
	const dt = new Date(y, m - 1, d + n);
	return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
};

export const daysBetween = (a: string, b: string) => {
	const [ay, am, ad] = a.split("-").map(Number);
	const [by, bm, bd] = b.split("-").map(Number);
	return Math.round((new Date(by, bm - 1, bd).getTime() - new Date(ay, am - 1, ad).getTime()) / 86400000);
};

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

/** 后端用 -1 表示有投入无产出，不要渲染成 -1.00 */
export const unitCostCell = (v: number | null | undefined) => {
	if (v == null || Number.isNaN(v)) return "-";
	if (v < 0) return "无产出";
	return money(v);
};

/** 2026-10-11 -> 2026/10/11 */
export function formatSlashDate(value: string | undefined | null): string {
	if (!value) return "-";
	const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value.trim());
	if (!m) return value;
	return `${m[1]}/${Number(m[2])}/${Number(m[3])}`;
}

/** 2026-10-11 -> 10月11日 */
export function formatMonthDay(value: string | undefined | null): string {
	if (!value) return "-";
	const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value.trim());
	if (!m) return value;
	return `${Number(m[2])}月${Number(m[3])}日`;
}

/** 时间精确到分钟：2026/10/11 14:32 */
export function formatDateTimeMinute(value: string | Date | undefined | null): string {
	if (!value) return "-";
	const d = value instanceof Date ? value : new Date(value);
	if (Number.isNaN(d.getTime())) return typeof value === "string" ? value : "-";
	const hh = String(d.getHours()).padStart(2, "0");
	const mm = String(d.getMinutes()).padStart(2, "0");
	return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${hh}:${mm}`;
}

export function formatDayDiff(
	v: number | null | undefined,
	gap?: string | null,
	dataDate?: string,
	emptyAsZeroGap = false,
): string {
	if (v != null && Number.isFinite(v)) return signedMoney(v);
	if (gap && gap.trim()) return gap;
	if (emptyAsZeroGap) return "无产出";
	if (!dataDate) return "缺前日";
	const prev = addDays(dataDate, -1);
	return `缺 ${md(prev)}`;
}

export function formatRatePct(v: number | undefined | null, dp = 2): string {
	if (v == null || !Number.isFinite(v) || v < 0) return "-";
	return `${(v * 100).toFixed(dp)}%`;
}

/** 目标偏离倍率：×1.32；无目标或无产出返回空串 */
export function formatRatio(actualValue: number | null | undefined, targetValue: number | null | undefined): string {
	if (actualValue == null || targetValue == null || !Number.isFinite(actualValue) || !Number.isFinite(targetValue)) {
		return "";
	}
	if (actualValue <= 0 || targetValue <= 0) return "";
	return `×${(actualValue / targetValue).toFixed(2)}`;
}

/** 阈值偏离语义档位：>=1.5 bad, >1.05 warn, >0 ok */
export function ratioTone(
	actualValue: number | null | undefined,
	targetValue: number | null | undefined,
): "bad" | "warn" | "ok" | "muted" {
	if (actualValue == null || targetValue == null || !Number.isFinite(actualValue) || !Number.isFinite(targetValue)) {
		return "muted";
	}
	if (actualValue <= 0 || targetValue <= 0) return "muted";
	const r = actualValue / targetValue;
	if (r >= 1.5) return "bad";
	if (r > 1.05) return "warn";
	return "ok";
}

export function metricToneClass(
	actualValue: number | null | undefined,
	targetValue?: number | null,
	variant: "default" | "highlight-only" = "default",
): string {
	if (actualValue == null || !Number.isFinite(actualValue)) return "text-muted";
	if (actualValue < 0) return "text-negative font-semibold";
	const tone = ratioTone(actualValue, targetValue);
	if (tone === "bad") return "text-negative font-medium";
	if (tone === "warn") return "text-warn font-medium";
	if (tone === "ok") return variant === "highlight-only" ? "text-ink" : "text-positive";
	return "text-ink";
}

export function healthStatusTone(status: string | null | undefined): "bad" | "warn" | "ok" | "neutral" {
	if (status === "严重超标" || status === "无产出" || status === "high") return "bad";
	if (status === "偏高" || status === "略超" || status === "medium") return "warn";
	if (status === "正常" || status === "达标" || status === "ok") return "ok";
	return "neutral";
}

export function formatWan(n: number | null | undefined): string {
	if (n == null || !Number.isFinite(n)) return "-";
	if (Math.abs(n) >= 10000) return `${(n / 10000).toFixed(1)} 万`;
	return yuan(n);
}

export async function copyPlainText(text: string): Promise<boolean> {
	try {
		if (navigator.clipboard?.writeText) {
			await navigator.clipboard.writeText(text);
			return true;
		}
	} catch {
		/* fallback below for non-HTTPS origins */
	}
	try {
		const ta = document.createElement("textarea");
		ta.value = text;
		ta.setAttribute("readonly", "");
		ta.style.position = "fixed";
		ta.style.left = "-9999px";
		ta.style.top = "0";
		document.body.appendChild(ta);
		ta.select();
		const ok = document.execCommand("copy");
		ta.remove();
		return ok;
	} catch {
		return false;
	}
}
