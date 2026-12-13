export const MIN_LAST_N = 2;
export const MAX_LAST_N = 90;
export const LAST_N_WINDOWS = [3, 5, 7, 14, 21, 31] as const;

export type LastNDateMode = `last${number}`;
export type DateRangeMode = "day" | "all" | "custom" | LastNDateMode;

export interface DatePresetOption {
	id: DateRangeMode;
	label: string;
}

export function lastNMode(n: number): LastNDateMode {
	return `last${n}`;
}

export function lastNLabel(n: number): string {
	return `近 ${n} 日`;
}

export function lastNPreset(n: number): DatePresetOption {
	return { id: lastNMode(n), label: lastNLabel(n) };
}

export function lastNFromMode(mode: string): number | null {
	const matched = /^last(\d+)$/.exec(mode);
	if (!matched) return null;
	const n = Number(matched[1]);
	if (!Number.isInteger(n) || n < MIN_LAST_N || n > MAX_LAST_N) return null;
	return n;
}

export function isDateRangeMode(mode: string): mode is DateRangeMode {
	return mode === "day" || mode === "all" || mode === "custom" || lastNFromMode(mode) != null;
}

const lastNPresets: DatePresetOption[] = LAST_N_WINDOWS.map(lastNPreset);

export const WORKBENCH_DATE_PRESETS: DatePresetOption[] = [
	{ id: "day", label: "单日" },
	...lastNPresets,
	{ id: "all", label: "全部" },
	{ id: "custom", label: "自定义" },
];

export const TIMELINE_DATE_PRESETS: DatePresetOption[] = [
	...lastNPresets,
	{ id: "custom", label: "自定义" },
];

export function shiftIsoDays(isoDate: string, deltaDays: number): string {
	const parts = isoDate.split("-").map(Number);
	if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return isoDate;
	const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
	dt.setUTCDate(dt.getUTCDate() + deltaDays);
	const yy = dt.getUTCFullYear();
	const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
	const dd = String(dt.getUTCDate()).padStart(2, "0");
	return `${yy}-${mm}-${dd}`;
}

export function resolvePresetRange(
	mode: DateRangeMode | string,
	opts: { endDate?: string; oldestDate?: string; startDate?: string } = {},
): { startDate: string; endDate: string } {
	const end = opts.endDate || "";
	const oldest = opts.oldestDate || "";
	const lastN = lastNFromMode(mode);
	if (lastN != null) {
		return end ? { startDate: shiftIsoDays(end, 1 - lastN), endDate: end } : { startDate: "", endDate: "" };
	}
	switch (mode) {
		case "day":
			return { startDate: end, endDate: end };
		case "all":
			return { startDate: oldest || end, endDate: end };
		default:
			return { startDate: opts.startDate || "", endDate: end || opts.startDate || "" };
	}
}

export interface DateQuery {
	data_date?: string;
	start_date?: string;
	end_date?: string;
}

export function buildDateQuery(filter: {
	dateMode: DateRangeMode;
	dataDate: string;
	startDate: string;
	endDate: string;
	anchorDate?: string;
	oldestDate?: string;
}): DateQuery {
	const mode = filter.dateMode;
	if (mode === "day") {
		const day = filter.endDate || filter.dataDate;
		return day ? { data_date: day } : {};
	}
	if (filter.startDate || filter.endDate) {
		const q: DateQuery = {};
		if (filter.startDate) q.start_date = filter.startDate;
		if (filter.endDate) q.end_date = filter.endDate;
		return q;
	}
	if (mode === "custom") return {};
	if (mode === "all") {
		const s = filter.oldestDate || "";
		const e = filter.anchorDate || filter.dataDate || "";
		const q: DateQuery = {};
		if (s) q.start_date = s;
		if (e) q.end_date = e;
		return q;
	}
	const lastN = lastNFromMode(mode);
	const end = filter.anchorDate || filter.dataDate || filter.endDate;
	if (!lastN || !end) return {};
	return {
		start_date: shiftIsoDays(end, 1 - lastN),
		end_date: end,
	};
}
