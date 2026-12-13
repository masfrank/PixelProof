import { useCallback, useEffect, useMemo, useState } from "react";
import {
	domainApi,
	type ApiFieldMetaItem,
	type ApiFieldPresetItem,
	type ApiSavedViewPreset,
	type ViewScope,
} from "../api/domain";

interface UseColumnPrefsOptions {
	scope: ViewScope;
	fallbackCols: string[];
	toast?: (msg: string, tone?: "ok" | "warn") => void;
}

export function useColumnPrefs({ scope, fallbackCols, toast }: UseColumnPrefsOptions) {
	const [fields, setFields] = useState<ApiFieldMetaItem[]>([]);
	const [presets, setPresets] = useState<ApiFieldPresetItem[]>([]);
	const [defaultCols, setDefaultCols] = useState<string[]>(fallbackCols);
	const [visibleCols, setVisibleCols] = useState<string[]>(fallbackCols);
	const [activePreset, setActivePreset] = useState("core");
	const [density, setDensity] = useState<"comfortable" | "compact">("comfortable");
	const [sortBy, setSortBy] = useState("");
	const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
	const [savedViews, setSavedViews] = useState<ApiSavedViewPreset[]>([]);
	const [customizerOpen, setCustomizerOpen] = useState(false);

	useEffect(() => {
		let alive = true;
		Promise.all([domainApi.fieldCatalog(scope), domainApi.viewPref(scope)])
			.then(([cat, pref]) => {
				if (!alive) return;
				setFields(cat.fields ?? []);
				setPresets(cat.presets ?? []);
				const def = cat.default_cols?.length ? cat.default_cols : fallbackCols;
				setDefaultCols(def);
				setVisibleCols(pref.visible_cols?.length ? pref.visible_cols : def);
				setActivePreset(pref.active_preset || cat.presets?.[0]?.key || "core");
				setDensity(pref.density === "compact" ? "compact" : "comfortable");
				if (pref.sort_by) setSortBy(pref.sort_by);
				if (pref.sort_order === "asc" || pref.sort_order === "desc") setSortOrder(pref.sort_order);
				setSavedViews(pref.saved_views ?? []);
			})
			.catch(() => {
				/* fallback to defaultCols when catalog endpoint is unavailable */
			});
		return () => {
			alive = false;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [scope]);

	const fieldMap = useMemo(() => {
		const m = new Map<string, ApiFieldMetaItem>();
		for (const f of fields) m.set(f.field_key, f);
		return m;
	}, [fields]);

	const persist = useCallback(
		async (patch: {
			visible_cols?: string[];
			active_preset?: string;
			density?: "comfortable" | "compact";
			sort_by?: string;
			sort_order?: "asc" | "desc";
			saved_views?: ApiSavedViewPreset[];
		}) => {
			try {
				const resp = await domainApi.saveViewPref(scope, {
					visible_cols: patch.visible_cols ?? visibleCols,
					active_preset: patch.active_preset ?? activePreset,
					density: patch.density ?? density,
					sort_by: patch.sort_by ?? sortBy,
					sort_order: patch.sort_order ?? sortOrder,
					saved_views: patch.saved_views ?? savedViews,
				});
				if (resp.visible_cols?.length) setVisibleCols(resp.visible_cols);
				if (resp.saved_views) setSavedViews(resp.saved_views);
			} catch (e) {
				toast?.(e instanceof Error ? e.message : "保存列配置失败", "warn");
			}
		},
		[scope, visibleCols, activePreset, density, sortBy, sortOrder, savedViews, toast],
	);

	const applyCols = useCallback(
		(cols: string[], meta?: { preset?: string; density?: "comfortable" | "compact" }) => {
			const nextPreset = meta?.preset ?? "custom";
			const nextDensity = meta?.density ?? density;
			setVisibleCols(cols);
			setActivePreset(nextPreset);
			if (meta?.density) setDensity(meta.density);
			void persist({ visible_cols: cols, active_preset: nextPreset, density: nextDensity });
		},
		[density, persist],
	);

	const updateDensity = useCallback(
		(next: "comfortable" | "compact") => {
			setDensity(next);
			void persist({ density: next });
		},
		[persist],
	);

	const saveNamedView = useCallback(
		(name: string) => {
			const id = `sv_${Date.now()}`;
			const next = [...savedViews.slice(-4), { id, name, visible_cols: visibleCols, density }];
			setSavedViews(next);
			setActivePreset(id);
			void persist({ saved_views: next, active_preset: id });
		},
		[savedViews, visibleCols, density, persist],
	);

	const applySavedView = useCallback(
		(v: ApiSavedViewPreset) => {
			const nextDensity = v.density ?? density;
			setVisibleCols(v.visible_cols);
			setDensity(nextDensity);
			setActivePreset(v.id);
			void persist({ visible_cols: v.visible_cols, density: nextDensity, active_preset: v.id });
		},
		[density, persist],
	);

	const deleteSavedView = useCallback(
		(id: string) => {
			const next = savedViews.filter((v) => v.id !== id);
			const nextPreset = activePreset === id ? "custom" : activePreset;
			setSavedViews(next);
			setActivePreset(nextPreset);
			void persist({ saved_views: next, active_preset: nextPreset });
		},
		[savedViews, activePreset, persist],
	);

	return {
		fields,
		fieldMap,
		presets,
		defaultCols,
		visibleCols,
		activePreset,
		density,
		sortBy,
		sortOrder,
		savedViews,
		customizerOpen,
		setCustomizerOpen,
		applyCols,
		updateDensity,
		saveNamedView,
		applySavedView,
		deleteSavedView,
		persistSort: (sb: string, so: "asc" | "desc") => {
			setSortBy(sb);
			setSortOrder(so);
		},
	};
}
