/** 统一的请求层：JWT、自动刷新、响应信封、错误、401 处理。 */

const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? "/api/v1";
export const API_BASE = BASE;
const TOKEN_KEY = "wb-token";
const REFRESH_KEY = "wb-refresh-token";

export const tokenStore = {
	get: () => localStorage.getItem(TOKEN_KEY) ?? "",
	set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
	getRefresh: () => localStorage.getItem(REFRESH_KEY) ?? "",
	setRefresh: (t: string) => {
		if (t) localStorage.setItem(REFRESH_KEY, t);
		else localStorage.removeItem(REFRESH_KEY);
	},
	clear: () => {
		localStorage.removeItem(TOKEN_KEY);
		localStorage.removeItem(REFRESH_KEY);
	},
};

export const isAbortError = (err: unknown): boolean =>
	(err instanceof DOMException && err.name === "AbortError") ||
	(typeof err === "object" && err !== null && (err as { name?: string }).name === "AbortError");

export class ApiError extends Error {
	status: number;
	code: number;
	constructor(message: string, status = 0, code = -1) {
		super(message);
		this.status = status;
		this.code = code;
	}
}

interface Envelope<T> {
	code: number;
	message: string;
	data: T;
}

type Query = Record<string, string | number | boolean | undefined | null>;

const buildUrl = (path: string, query?: Query) => {
	const url = new URL(BASE + path, window.location.origin);
	if (query) {
		for (const [k, v] of Object.entries(query)) {
			if (v === undefined || v === null || v === "") continue;
			url.searchParams.set(k, String(v));
		}
	}
	return url.toString();
};

let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (fn: () => void) => {
	onUnauthorized = fn;
};

let refreshPromise: Promise<boolean> | null = null;

export async function tryRefreshToken(): Promise<boolean> {
	const refreshToken = tokenStore.getRefresh();
	if (!refreshToken) return false;
	if (!refreshPromise) {
		refreshPromise = (async () => {
			try {
				const res = await fetch(buildUrl("/auth/refresh"), {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ refresh_token: refreshToken }),
				});
				if (!res.ok) return false;
				const json = (await res.json()) as Envelope<{ access_token?: string; refresh_token?: string }>;
				if (json.code !== 0 || !json.data?.access_token) return false;
				tokenStore.set(json.data.access_token);
				if (json.data.refresh_token) tokenStore.setRefresh(json.data.refresh_token);
				return true;
			} catch {
				return false;
			} finally {
				refreshPromise = null;
			}
		})();
	}
	return refreshPromise;
}

export async function request<T>(
	path: string,
	options: {
		method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
		query?: Query;
		body?: unknown;
		form?: FormData;
		raw?: boolean;
		skipAuthRefresh?: boolean;
		signal?: AbortSignal;
	} = {},
): Promise<T> {
	const doFetch = async () => {
		const token = tokenStore.get();
		const headers: Record<string, string> = {};
		if (token) headers.Authorization = `Bearer ${token}`;
		if (options.body !== undefined) headers["Content-Type"] = "application/json";
		try {
			return await fetch(buildUrl(path, options.query), {
				method: options.method ?? "GET",
				headers,
				body: options.form ?? (options.body !== undefined ? JSON.stringify(options.body) : undefined),
				signal: options.signal,
			});
		} catch (e) {
			if (isAbortError(e) || options.signal?.aborted) throw e;
			throw new ApiError("无法连接数据服务，请稍后重试或联系管理员", 0);
		}
	};

	let res = await doFetch();

	if (res.status === 401 && !options.skipAuthRefresh && !path.startsWith("/auth/")) {
		const refreshed = await tryRefreshToken();
		if (refreshed) {
			res = await doFetch();
		}
	}

	if (res.status === 401) {
		tokenStore.clear();
		onUnauthorized?.();
		throw new ApiError("登录已过期，请重新登录", 401, 401);
	}

	if (options.raw) {
		if (!res.ok) {
			let msg = `请求失败（${res.status}）`;
			try {
				const errJson = (await res.json()) as Partial<Envelope<unknown>>;
				if (errJson.message) msg = errJson.message;
			} catch {
				/* non-JSON fallback */
			}
			throw new ApiError(msg, res.status);
		}
		return (await res.blob()) as unknown as T;
	}

	const text = await res.text();
	let json: Envelope<T> | null = null;
	try {
		json = text ? (JSON.parse(text) as Envelope<T>) : null;
	} catch {
		throw new ApiError(`服务返回格式异常（${res.status}）`, res.status);
	}

	if (!res.ok || !json || json.code !== 0) {
		const msg = json?.message || `请求失败（${res.status}）`;
		throw new ApiError(msg, res.status, json?.code ?? -1);
	}
	return json.data;
}

export async function requestAll<T>(
	path: string,
	query: Query,
	pick: (page: { page: number; page_size: number }) => Query,
	signal?: AbortSignal,
): Promise<T[]> {
	const size = 200;
	let page = 1;
	const out: T[] = [];
	for (let guard = 0; guard < 60; guard++) {
		const data = await request<{ list: T[]; total?: number }>(path, {
			query: { ...query, ...pick({ page, page_size: size }) },
			signal,
		});
		const list = data.list ?? [];
		out.push(...list);
		const total = data.total ?? out.length;
		if (list.length === 0 || out.length >= total) break;
		page += 1;
	}
	return out;
}
