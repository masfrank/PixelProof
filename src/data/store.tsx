import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useRef,
	useState,
	type ReactNode,
} from "react";
import { ApiError, isAbortError, setUnauthorizedHandler, tokenStore } from "../api/client";
import { domainApi, type ApiRule } from "../api/domain";
import { type AccentPresetId } from "../config/themePresets";
import { today } from "../lib/format";
import { RULE_DISPLAY } from "../lib/ruleMeta";
import type { AlertStats, GroupSummary, RuleConfig, User, WaiverRecord } from "../types";
import {
	ACCENT_STORAGE_KEY,
	readStoredAccent,
	readStoredTheme,
	readSystemTheme,
	runThemeViewTransition,
	syncThemeDom,
	THEME_STORAGE_KEY,
	type ResolvedTheme,
	type ThemeMode,
} from "./theme";

interface Toast {
	id: number;
	text: string;
	tone: "ok" | "warn";
}

export interface UserPrefs {
	range: "1" | "3" | "7" | "14";
	caliber: "settled" | "realtime";
	onlyOpenAlerts: boolean;
}

interface Store {
	ready: boolean;
	loading: boolean;
	refreshing: boolean;
	error: string;
	dataVersion: number;
	user: User | null;
	canSeeAll: boolean;
	canEditRules: boolean;
	dataDate: string;
	setDataDate: (d: string) => void;
	dataDates: string[];
	entityCount: number;
	groupCount: number;
	groups: GroupSummary[];
	rules: RuleConfig[];
	waivers: WaiverRecord[];
	alertStats: AlertStats;
	statusDist: Record<string, number>;
	prefs: UserPrefs;
	theme: ThemeMode;
	resolvedTheme: ResolvedTheme;
	systemTheme: ResolvedTheme;
	accent: AccentPresetId;
	setTheme: (t: ThemeMode) => void;
	toggleTheme: () => void;
	setAccent: (a: AccentPresetId) => void;
	login: (username: string, password: string) => Promise<void>;
	logout: () => void;
	reload: () => Promise<void>;
	savePrefs: (patch: Partial<UserPrefs>) => void;
	saveRule: (key: string, value: string) => Promise<void>;
	createWaiver: (input: { entityId: string; reason: string; days?: number; endDate?: string }) => Promise<void>;
	cancelWaiver: (id: number) => Promise<void>;
	toast: (text: string, tone?: "ok" | "warn") => void;
}

const Ctx = createContext<Store | null>(null);
const ToastCtx = createContext<Toast[]>([]);

const USER_KEY = "wb-user";
const PREFS_KEY = "wb-prefs";

const PREFS_DEFAULT: UserPrefs = {
	range: "7",
	caliber: "settled",
	onlyOpenAlerts: true,
};

syncThemeDom(readStoredTheme(), readSystemTheme(), readStoredAccent());

const toRule = (r: ApiRule): RuleConfig => {
	const meta = RULE_DISPLAY[r.rule_key];
	return {
		rule_key: r.rule_key,
		name: meta?.name || r.rule_name || r.rule_key,
		kind: (meta?.kind ?? "money") as RuleConfig["kind"],
		unit: meta?.unit ?? "",
		description: meta?.description || r.description,
		rule_value: r.rule_value,
		active: r.is_active,
		updated_at: r.updated_at ?? "",
		updated_by: r.updated_by ?? "",
	};
};

const readUser = (): User | null => {
	if (!tokenStore.get()) return null;
	try {
		const raw = localStorage.getItem(USER_KEY);
		return raw ? (JSON.parse(raw) as User) : null;
	} catch {
		return null;
	}
};

const readPrefs = (): UserPrefs => {
	try {
		const raw = localStorage.getItem(PREFS_KEY);
		return raw ? { ...PREFS_DEFAULT, ...(JSON.parse(raw) as Partial<UserPrefs>) } : PREFS_DEFAULT;
	} catch {
		return PREFS_DEFAULT;
	}
};

const resolveUserRole = (roles?: Array<string | { key?: string; code?: string; name?: string }>): User["role"] => {
	const tokens = (roles ?? []).map((r) =>
		(typeof r === "string" ? r : `${r.key ?? ""} ${r.code ?? ""} ${r.name ?? ""}`).toLowerCase(),
	);
	if (tokens.some((t) => t.includes("admin") || t.includes("super") || t.includes("管理员"))) return "admin";
	if (tokens.some((t) => t.includes("manager") || t.includes("lead") || t.includes("主管"))) return "manager";
	return "operator";
};

export function StoreProvider({ children }: { children: ReactNode }) {
	const [user, setUser] = useState<User | null>(readUser);
	const [ready, setReady] = useState(false);
	const [loading, setLoading] = useState(false);
	const [refreshing, setRefreshing] = useState(false);
	const [error, setError] = useState("");
	const [dataVersion, setDataVersion] = useState(0);
	const [dataDate, setDataDateState] = useState(today());
	const [dataDates, setDataDates] = useState<string[]>([]);
	const [entityCount, setEntityCount] = useState(0);
	const [groupCount, setGroupCount] = useState(0);
	const [groups, setGroups] = useState<GroupSummary[]>([]);
	const [rules, setRules] = useState<RuleConfig[]>([]);
	const [waivers, setWaivers] = useState<WaiverRecord[]>([]);
	const [alertStats, setAlertStats] = useState<AlertStats>({
		open: 0,
		high_severity: 0,
		resolved_today: 0,
		total_today: 0,
	});
	const [statusDist, setStatusDist] = useState<Record<string, number>>({});
	const [toasts, setToasts] = useState<Toast[]>([]);
	const [prefs, setPrefs] = useState<UserPrefs>(readPrefs);
	const [theme, setThemeState] = useState<ThemeMode>(readStoredTheme);
	const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(readSystemTheme);
	const [accent, setAccentState] = useState<AccentPresetId>(readStoredAccent);
	const resolvedTheme: ResolvedTheme = theme === "system" ? systemTheme : theme;

	useEffect(() => {
		const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
		if (!mq) return;
		const onChange = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? "night" : "paper");
		mq.addEventListener("change", onChange);
		return () => mq.removeEventListener("change", onChange);
	}, []);

	useEffect(() => {
		const onStorage = (e: StorageEvent) => {
			if (e.key === THEME_STORAGE_KEY) setThemeState(readStoredTheme());
			if (e.key === ACCENT_STORAGE_KEY) setAccentState(readStoredAccent());
		};
		window.addEventListener("storage", onStorage);
		return () => window.removeEventListener("storage", onStorage);
	}, []);

	useEffect(() => {
		syncThemeDom(theme, systemTheme, accent);
	}, [theme, systemTheme, accent]);

	const setTheme = useCallback(
		(t: ThemeMode) => {
			try {
				if (t === "system") localStorage.removeItem(THEME_STORAGE_KEY);
				else localStorage.setItem(THEME_STORAGE_KEY, t);
			} catch {
				/* ignore */
			}
			runThemeViewTransition(() => {
				syncThemeDom(t, systemTheme, accent);
			});
			setThemeState(t);
		},
		[accent, systemTheme],
	);

	const toggleTheme = useCallback(() => {
		setTheme(resolvedTheme === "night" ? "paper" : "night");
	}, [resolvedTheme, setTheme]);

	const setAccent = useCallback(
		(nextAccent: AccentPresetId) => {
			try {
				localStorage.setItem(ACCENT_STORAGE_KEY, nextAccent);
			} catch {
				/* ignore */
			}
			runThemeViewTransition(() => {
				syncThemeDom(theme, systemTheme, nextAccent);
			});
			setAccentState(nextAccent);
		},
		[theme, systemTheme],
	);

	const dateRef = useRef(dataDate);
	const manualDateRef = useRef(false);
	dateRef.current = dataDate;
	const readyRef = useRef(ready);
	readyRef.current = ready;
	const bootAbortRef = useRef<AbortController | null>(null);
	const bootSeqRef = useRef(0);

	const toast = useCallback((text: string, tone: "ok" | "warn" = "ok") => {
		const id = Date.now() + Math.random();
		setToasts((prev) => [...prev, { id, text, tone }]);
		window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3600);
	}, []);

	const resetSessionState = useCallback(() => {
		bootAbortRef.current?.abort();
		bootSeqRef.current += 1;
		setUser(null);
		setReady(false);
		setGroups([]);
		setRules([]);
		setWaivers([]);
		setEntityCount(0);
		setGroupCount(0);
		setAlertStats({ open: 0, high_severity: 0, resolved_today: 0, total_today: 0 });
		setStatusDist({});
		manualDateRef.current = false;
	}, []);

	useEffect(() => {
		setUnauthorizedHandler(() => {
			resetSessionState();
			tokenStore.clear();
			localStorage.removeItem(USER_KEY);
		});
	}, [resetSessionState]);

	const loadBootstrap = useCallback(
		async (overrideDate?: string, opts?: { silent?: boolean; bumpVersion?: boolean }) => {
			bootAbortRef.current?.abort();
			const ac = new AbortController();
			bootAbortRef.current = ac;
			const seq = ++bootSeqRef.current;

			const blocking = !readyRef.current && !opts?.silent;
			if (blocking) setLoading(true);
			else setRefreshing(true);
			setError("");
			const targetDate = overrideDate ?? (manualDateRef.current ? dateRef.current : undefined);
			try {
				const boot = await domainApi.bootstrap(targetDate ? { data_date: targetDate } : undefined, ac.signal);
				if (seq !== bootSeqRef.current || ac.signal.aborted) return;

				const dates = [...(boot.data_dates ?? [])].sort((a, b) => b.localeCompare(a));
				if (targetDate && !overrideDate && dates.length > 0 && !dates.includes(targetDate)) {
					manualDateRef.current = false;
					void loadBootstrap(dates[0], { silent: true, bumpVersion: opts?.bumpVersion });
					return;
				}
				setDataDates(dates);
				const chosenDate =
					overrideDate ??
					(manualDateRef.current && dates.includes(dateRef.current)
						? dateRef.current
						: boot.data_date || dates[0] || today());
				setDataDateState(chosenDate);
				setEntityCount(boot.entity_count ?? 0);
				setGroupCount(boot.group_count ?? (boot.groups?.length || 0));
				setGroups(boot.groups ?? []);
				setAlertStats(
					boot.alert_stats ?? { open: 0, high_severity: 0, resolved_today: 0, total_today: 0 },
				);
				setStatusDist(boot.status_dist ?? {});
				setRules((boot.rules ?? []).map(toRule));
				if (boot.waivers) setWaivers(boot.waivers);
				setReady(true);
				if (opts?.bumpVersion !== false) {
					setDataVersion((v) => v + 1);
				}
			} catch (e) {
				if (seq !== bootSeqRef.current || ac.signal.aborted || isAbortError(e)) return;
				const msg = e instanceof ApiError ? e.message : "加载数据失败";
				if (blocking) setError(msg);
				toast(msg, "warn");
			} finally {
				if (seq === bootSeqRef.current) {
					if (blocking) setLoading(false);
					setRefreshing(false);
				}
			}
		},
		[toast],
	);

	useEffect(() => {
		if (tokenStore.get()) void loadBootstrap();
	}, [loadBootstrap]);

	const setDataDate = useCallback(
		(d: string) => {
			if (!d || d === dateRef.current) return;
			manualDateRef.current = true;
			setDataDateState(d);
			void loadBootstrap(d, { silent: true, bumpVersion: false });
		},
		[loadBootstrap],
	);

	const login = useCallback(
		async (username: string, password: string) => {
			const res = await domainApi.login(username, password);
			tokenStore.set(res.access_token);
			tokenStore.setRefresh(res.refresh_token ?? "");
			const role = resolveUserRole(
				res.user.roles?.length ? res.user.roles : res.user.role ? [res.user.role] : [],
			);
			const nextUser: User = {
				id: res.user.id,
				name: res.user.nickname || res.user.username,
				username: res.user.username,
				email: res.user.email ?? "",
				role,
				scope: res.user.scope ? [res.user.scope] : [],
			};
			localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
			setUser(nextUser);
			await loadBootstrap();
		},
		[loadBootstrap],
	);

	const logout = useCallback(() => {
		tokenStore.clear();
		localStorage.removeItem(USER_KEY);
		resetSessionState();
	}, [resetSessionState]);

	const reload = useCallback(async () => {
		await loadBootstrap(undefined, { silent: false });
	}, [loadBootstrap]);

	const savePrefs = useCallback((patch: Partial<UserPrefs>) => {
		setPrefs((prev) => {
			const next = { ...prev, ...patch };
			try {
				localStorage.setItem(PREFS_KEY, JSON.stringify(next));
			} catch {
				/* ignore */
			}
			return next;
		});
	}, []);

	const saveRule = useCallback(
		async (key: string, value: string) => {
			const updated = await domainApi.saveRule(key, value);
			setRules((prev) => prev.map((r) => (r.rule_key === key ? toRule(updated) : r)));
			toast(`规则「${RULE_DISPLAY[key]?.name || key}」已更新`);
			setDataVersion((v) => v + 1);
		},
		[toast],
	);

	const createWaiver = useCallback(
		async (input: { entityId: string; reason: string; days?: number; endDate?: string }) => {
			const created = await domainApi.createWaiver({
				entity_id: input.entityId,
				reason: input.reason,
				days: input.days,
				end_date: input.endDate,
			});
			setWaivers((prev) => [created, ...prev]);
			toast("已创建豁免保护");
			setDataVersion((v) => v + 1);
		},
		[toast],
	);

	const cancelWaiver = useCallback(
		async (id: number) => {
			await domainApi.cancelWaiver(id);
			setWaivers((prev) => prev.filter((w) => w.id !== id));
			toast("已取消豁免");
			setDataVersion((v) => v + 1);
		},
		[toast],
	);

	const canSeeAll = user?.role === "admin" || user?.role === "manager";
	const canEditRules = user?.role === "admin" || user?.role === "manager";

	return (
		<Ctx.Provider
			value={{
				ready,
				loading,
				refreshing,
				error,
				dataVersion,
				user,
				canSeeAll,
				canEditRules,
				dataDate,
				setDataDate,
				dataDates,
				entityCount,
				groupCount,
				groups,
				rules,
				waivers,
				alertStats,
				statusDist,
				prefs,
				theme,
				resolvedTheme,
				systemTheme,
				accent,
				setTheme,
				toggleTheme,
				setAccent,
				login,
				logout,
				reload,
				savePrefs,
				saveRule,
				createWaiver,
				cancelWaiver,
				toast,
			}}
		>
			<ToastCtx.Provider value={toasts}>{children}</ToastCtx.Provider>
		</Ctx.Provider>
	);
}

export function useStore(): Store {
	const ctx = useContext(Ctx);
	if (!ctx) throw new Error("useStore must be used within StoreProvider");
	return ctx;
}

export function useToasts(): Toast[] {
	return useContext(ToastCtx);
}
