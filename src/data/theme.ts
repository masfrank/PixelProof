import { DEFAULT_ACCENT_PRESET, isAccentPresetId, type AccentPresetId } from "../config/themePresets";

export type ThemeMode = "system" | "night" | "paper";
export type ResolvedTheme = "night" | "paper";

export const THEME_STORAGE_KEY = "wb-theme";
export const ACCENT_STORAGE_KEY = "wb-accent";

export function readStoredTheme(): ThemeMode {
	try {
		const raw = localStorage.getItem(THEME_STORAGE_KEY);
		if (raw === "paper" || raw === "light") return "paper";
		if (raw === "night" || raw === "dark") return "night";
		return "system";
	} catch {
		return "system";
	}
}

export function readSystemTheme(): ResolvedTheme {
	try {
		if (typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
			return "night";
		}
	} catch {
		/* ignore matchMedia errors */
	}
	return "paper";
}

export function readStoredAccent(): AccentPresetId {
	try {
		const raw = localStorage.getItem(ACCENT_STORAGE_KEY);
		if (isAccentPresetId(raw)) return raw;
	} catch {
		/* ignore storage errors */
	}
	return DEFAULT_ACCENT_PRESET;
}

export function syncThemeDom(mode: ThemeMode, sys: ResolvedTheme, accent: AccentPresetId): ResolvedTheme {
	const resolved: ResolvedTheme = mode === "system" ? sys : mode;
	if (typeof document !== "undefined") {
		document.documentElement.dataset.theme = resolved;
		document.documentElement.dataset.accent = accent;
		const meta = document.querySelector('meta[name="color-scheme"]');
		if (meta) {
			meta.setAttribute("content", mode === "paper" ? "light" : mode === "night" ? "dark" : "light dark");
		}
	}
	return resolved;
}

export function runThemeViewTransition(applyDom: () => void): void {
	if (typeof document === "undefined") return;
	const root = document.documentElement;
	const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
	const docWithVT = document as Document & {
		startViewTransition?: (cb: () => void) => { finished: Promise<void> };
	};
	root.classList.add("wb-theme-switching");
	if (!reduced && typeof docWithVT.startViewTransition === "function") {
		const vt = docWithVT.startViewTransition(applyDom);
		void vt.finished.finally(() => {
			root.classList.remove("wb-theme-switching");
		});
	} else {
		applyDom();
		window.setTimeout(() => root.classList.remove("wb-theme-switching"), 180);
	}
}
