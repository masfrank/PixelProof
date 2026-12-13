import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { ApiAttachedObject } from "../api/agent";
import { useStore } from "./store";

function storageKeyForUser(userId?: number): string {
	return `wb-copilot-active-thread:${userId || "anon"}`;
}

function makeNewThreadId(userId?: number): string {
	return `wb-${userId || 0}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function readStoredThreadId(userId?: number): string {
	try {
		const saved = sessionStorage.getItem(storageKeyForUser(userId));
		if (saved && saved.trim()) return saved.trim();
	} catch {
		/* ignore storage error */
	}
	return makeNewThreadId(userId);
}

interface CopilotSyncContextValue {
	activeThreadId: string;
	setActiveThreadId: (id: string) => void;
	createFreshThreadId: () => string;
	attachedObjects: ApiAttachedObject[];
	addAttachedObject: (obj: ApiAttachedObject) => void;
	removeAttachedObject: (type: string, id: string) => void;
	clearAttachedObjects: () => void;
	syncRev: number;
	bumpSyncRev: () => void;
	settingsRev: number;
	bumpSettingsRev: () => void;
}

const CopilotSyncCtx = createContext<CopilotSyncContextValue | null>(null);

export function CopilotSyncProvider({ children }: { children: ReactNode }) {
	const { user } = useStore();
	const userId = user?.id;
	const prevUserIdRef = useRef<number | undefined>(userId);
	const [activeThreadId, setActiveThreadIdState] = useState<string>(() => readStoredThreadId(userId));
	const [attachedObjects, setAttachedObjects] = useState<ApiAttachedObject[]>([]);
	const [syncRev, setSyncRev] = useState(0);
	const [settingsRev, setSettingsRev] = useState(0);

	useEffect(() => {
		if (prevUserIdRef.current !== userId) {
			prevUserIdRef.current = userId;
			setActiveThreadIdState(readStoredThreadId(userId));
			setAttachedObjects([]);
			setSyncRev((v) => v + 1);
		}
	}, [userId]);

	const setActiveThreadId = useCallback(
		(id: string) => {
			setActiveThreadIdState(id);
			try {
				sessionStorage.setItem(storageKeyForUser(userId), id);
			} catch {
				/* ignore */
			}
		},
		[userId],
	);

	const createFreshThreadId = useCallback(() => {
		const next = makeNewThreadId(userId);
		setActiveThreadId(next);
		return next;
	}, [setActiveThreadId, userId]);

	const addAttachedObject = useCallback((obj: ApiAttachedObject) => {
		setAttachedObjects((prev) => {
			if (prev.some((x) => x.type === obj.type && x.id === obj.id)) return prev;
			return [...prev.slice(-7), obj];
		});
	}, []);

	const removeAttachedObject = useCallback((type: string, id: string) => {
		setAttachedObjects((prev) => prev.filter((x) => !(x.type === type && x.id === id)));
	}, []);

	const clearAttachedObjects = useCallback(() => {
		setAttachedObjects([]);
	}, []);

	const bumpSyncRev = useCallback(() => {
		setSyncRev((v) => v + 1);
	}, []);

	const bumpSettingsRev = useCallback(() => {
		setSettingsRev((v) => v + 1);
	}, []);

	return (
		<CopilotSyncCtx.Provider
			value={{
				activeThreadId,
				setActiveThreadId,
				createFreshThreadId,
				attachedObjects,
				addAttachedObject,
				removeAttachedObject,
				clearAttachedObjects,
				syncRev,
				bumpSyncRev,
				settingsRev,
				bumpSettingsRev,
			}}
		>
			{children}
		</CopilotSyncCtx.Provider>
	);
}

export function useCopilotSync(): CopilotSyncContextValue {
	const ctx = useContext(CopilotSyncCtx);
	if (!ctx) {
		throw new Error("useCopilotSync must be used within CopilotSyncProvider");
	}
	return ctx;
}
