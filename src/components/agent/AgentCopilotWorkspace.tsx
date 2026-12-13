import type { StreamSmoothingPreset } from "@lobehub/streamdown";
import { useChat } from "@ai-sdk/react";
import {
	ActionBarPrimitive,
	AssistantRuntimeProvider,
	MessagePrimitive,
	ThreadPrimitive,
	useAuiState,
} from "@assistant-ui/react";
import { useAISDKRuntime } from "@assistant-ui/react-ai-sdk";
import { DefaultChatTransport, type UIMessage } from "ai";
import {
	ArrowDown,
	BookmarkPlus,
	Bot,
	Check,
	Copy,
	ExternalLink,
	History,
	Loader2,
	PanelLeftOpen,
	PanelRightClose,
	PanelRightOpen,
	Pin,
	Plus,
	RotateCcw,
	Save,
	Settings,
	ShieldAlert,
	Trash2,
	X,
} from "lucide-react";
import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useId,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
	agentApi,
	type ApiAgentHealth,
	type ApiAgentSettings,
	type ApiAgentSkill,
	type ApiAgentThreadSummary,
	type ApiAttachedObject,
	type ApiGatewayModel,
	type ApiKnowledgeSearchHit,
	type ApiMemoryState,
	type ApiPinnedFact,
} from "../../api/agent";
import { API_BASE, isAbortError, tokenStore, tryRefreshToken } from "../../api/client";
import { TERMINOLOGY } from "../../config/brand";
import { useCopilotSync } from "../../data/copilotSync";
import { useStore } from "../../data/store";
import { Pill } from "../ui";
import type { AgentEntityCardItem } from "./AgentEntityCards";
import type { AgentHitlToolOutput } from "./AgentHitlCard";
import {
	AgentToolRegistrations,
	MarkdownTextPart,
	ReasoningTracePart,
	ToolTraceFallback,
} from "./AgentToolUIs";
import { ComposerBar } from "./ComposerBar";
import type { ContextBreakdownData } from "./ContextBreakdownMeter";
import { InspectorPanel, type InspectorTab } from "./InspectorPanel";
import { SaveToKbModal, type KbSaveModalDraft } from "./SaveToKbModal";
import { ThreadSidebar } from "./ThreadSidebar";

const DEFAULT_VISIBLE_SKILL_IDS = new Set(["daily-triage", "entity-diagnose", "chart-viz", "sop-consult"]);

const FALLBACK_SKILLS: ApiAgentSkill[] = [
	{
		id: "daily-triage",
		slash: "/daily-triage",
		name: "每日异常巡检",
		role: "运营专员",
		summary: "排查今日无产出、严重超标及待处理的异常业务节点，支持直接发起人工确认处置单。",
		samplePrompt: "/daily-triage 排查今日异常节点：列出无产出与严重超标节点，并生成健康状态分布图与待处理建议。",
	},
	{
		id: "entity-diagnose",
		slash: "/diagnose",
		name: "单节点深度诊断",
		role: "专员 / 主管",
		summary: "按阈值偏离、规则命中、14 日指标走势分析单个业务节点的波动根因。",
		samplePrompt: "/diagnose 帮我挑选当前投入最高且偏离阈值的业务节点，输出完整走势诊断。",
	},
	{
		id: "chart-viz",
		slash: "/chart",
		name: "按条件出图",
		role: "全部角色",
		summary: "按条件拉取实时台账数据，生成双轴趋势图、分组排行图、堆叠图与健康分布图，支持导出 CSV。",
		samplePrompt: "/chart 画一张近 7 天分日投入与单位成本趋势图，并按业务分组画今日投入排行图。",
	},
	{
		id: "sop-consult",
		slash: "/sop-consult",
		name: "运营制度与口径查询",
		role: "全部角色",
		summary: "检索团队运营制度、历史复盘结论与指标口径说明，输出带编号引用依据的实操指引。",
		samplePrompt: "/sop-consult 结合团队知识库，说明连续无产出熔断线、冷启动观察期及规则优先级，并附引用编号。",
	},
	{
		id: "exec-brief",
		slash: "/exec-brief",
		name: "经营周报 / 月报",
		role: "业务主管",
		summary: "汇总多业务分组投入结构、达标率、止损复盘，并生成可一键复制的周期简报文本。",
		samplePrompt: "/exec-brief 生成近 7 天经营简报：汇总分组结构、达标率与异常处理复盘。",
	},
	{
		id: "rule-simulator",
		slash: "/rule-simulator",
		name: "规则阈值试算",
		role: "业务主管",
		summary: "基于历史数据试算阈值调整影响，对比命中数变化、预估优化规模与潜在误判影响。",
		samplePrompt: "/rule-simulator 基于近 7 天数据试算把严重超标倍数从 1.5 调至 1.4 后的命中变化与潜在误判。",
	},
];

function routeLabelForPath(pathname: string): string {
	if (pathname === "/") return "总览";
	if (pathname.startsWith("/entities/")) return "节点详情";
	if (pathname.startsWith("/entities")) return "节点台账";
	if (pathname.startsWith("/rules")) return "规则中心";
	if (pathname.startsWith("/settings")) return "系统设置";
	if (pathname.startsWith("/copilot")) return "助手工作台";
	return "当前页面";
}

const STREAM_SMOOTHING_KEY = "wb.agent.streamSmoothing";
const STREAM_SMOOTHING_ORDER: StreamSmoothingPreset[] = ["balanced", "realtime", "silky"];

function readStreamSmoothing(): StreamSmoothingPreset {
	try {
		const raw = localStorage.getItem(STREAM_SMOOTHING_KEY);
		if (raw === "balanced" || raw === "realtime" || raw === "silky") return raw;
	} catch {
		/* ignore */
	}
	return "balanced";
}

function buildFollowUpPrompts(parts: ReadonlyArray<Record<string, unknown>> | undefined): string[] {
	const toolNames = new Set<string>();
	for (const p of parts ?? []) {
		const t = String(p?.type ?? "");
		if (t.startsWith("tool-")) toolNames.add(t.slice(5));
		else if (typeof p?.toolName === "string" && p.toolName) toolNames.add(p.toolName);
	}
	const out: string[] = [];
	const push = (q: string) => {
		if (!out.includes(q) && out.length < 3) out.push(q);
	};
	if (toolNames.has("get_entity_timeline") || toolNames.has("list_entities")) {
		push("列出该分组需优先处置的异常节点");
		push("对比近 7 天分日投入与单位成本");
	}
	if (toolNames.has("simulate_rules")) {
		push("查看受影响最大的 5 个节点");
		push("整理成规则调整说明文本");
	}
	if (toolNames.has("get_overview_briefing") || toolNames.has("query_analytics") || toolNames.has("list_alerts")) {
		push(`列出${TERMINOLOGY.zeroOutputLabel}最高的 5 个节点`);
		push("整理成周期同步简报");
	}
	push("整理成可直接复制的团队简报");
	push("列出今日最需优先处理的 3 项");
	return out.slice(0, 3);
}

interface MessageActionsCtxValue {
	onPinToSession: (text: string) => void;
	onSaveToTeamKb: (text: string) => void;
	onOpenCitation: (citationId: string) => void;
	onOpenEntity: (entityId: string) => void;
	onQuickFollowUp: (prompt: string) => void;
	streamSmoothing: StreamSmoothingPreset;
}

const MessageActionsCtx = createContext<MessageActionsCtxValue | null>(null);

function formatChatError(raw?: string): string {
	const msg = (raw || "").trim();
	if (!msg) return "对话连接意外中断，请稍后重试或检查模型设置。";
	if (/ECONNREFUSED|fetch failed|502|504|Mastra|sidecar|Failed to fetch|network/i.test(msg)) {
		return "智能助手服务暂时不可达，请稍后重试或检查模型设置。";
	}
	if (msg.startsWith("{") && msg.endsWith("}")) {
		try {
			const parsed = JSON.parse(msg) as { message?: string; error?: string };
			const inner = parsed.message || parsed.error || "";
			if (/ECONNREFUSED|fetch failed|502|504|Mastra|sidecar|Failed to fetch|network/i.test(inner)) {
				return "智能助手服务暂时不可达，请稍后重试或检查模型设置。";
			}
			if (parsed.message) return parsed.message;
			if (parsed.error) return parsed.error;
		} catch {
			/* ignore */
		}
	}
	return msg;
}

function getToolPartOutput(part: Record<string, unknown>): { toolName: string; output: unknown } | null {
	const typeStr = String(part.type || "");
	let toolName = "";
	if (typeStr.startsWith("tool-")) toolName = typeStr.slice(5);
	else if (typeof part.toolName === "string") toolName = part.toolName;
	if (!toolName) return null;
	const output = part.output ?? part.result;
	if (!output || typeof output !== "object") return null;
	return { toolName, output };
}

function extractThreadArtifacts(messages: UIMessage[]): {
	citations: ApiKnowledgeSearchHit[];
	entities: AgentEntityCardItem[];
	hitls: AgentHitlToolOutput[];
	ragTokens: number;
	conversationTokens: number;
} {
	const citationMap = new Map<string, ApiKnowledgeSearchHit>();
	const entityMap = new Map<string, AgentEntityCardItem>();
	const hitlMap = new Map<string, AgentHitlToolOutput>();
	let ragChars = 0;
	let convChars = 0;

	for (const m of messages) {
		for (const rawPart of m.parts ?? []) {
			const part = rawPart as unknown as Record<string, unknown>;
			const serialized = JSON.stringify(part);
			const parsed = getToolPartOutput(part);
			if (parsed?.toolName === "search_knowledge") {
				ragChars += serialized.length;
				const resp = parsed.output as { hits?: unknown };
				if (Array.isArray(resp.hits)) {
					for (const h of resp.hits as ApiKnowledgeSearchHit[]) {
						if (!h || typeof h !== "object") continue;
						const key = h.citation_id || (h.id ? `KB-${h.id}` : "");
						if (key && !citationMap.has(key)) citationMap.set(key, h);
					}
				}
			} else {
				convChars += serialized.length;
				if (parsed?.toolName === "render_entity_cards") {
					const payload = parsed.output as { items?: unknown };
					if (Array.isArray(payload.items)) {
						for (const item of payload.items as AgentEntityCardItem[]) {
							if (!item || typeof item !== "object") continue;
							const key = `${item.entityId || item.entityName}`;
							if (!entityMap.has(key)) entityMap.set(key, item);
						}
					}
				} else if (parsed?.toolName === "propose_hitl_action") {
					const prop = parsed.output as AgentHitlToolOutput;
					if (typeof prop?.runId === "string" && prop.runId) hitlMap.set(prop.runId, prop);
				}
			}
		}
	}

	return {
		citations: [...citationMap.values()],
		entities: [...entityMap.values()],
		hitls: [...hitlMap.values()],
		ragTokens: Math.round(ragChars / 3.4),
		conversationTokens: Math.round(convChars / 3.6),
	};
}

function detectAtMentionQuery(draft: string): { active: boolean; query: string; startIdx: number } {
	const idx = draft.lastIndexOf("@");
	if (idx < 0) return { active: false, query: "", startIdx: -1 };
	if (idx > 0 && !/\s/.test(draft[idx - 1])) {
		return { active: false, query: "", startIdx: -1 };
	}
	const after = draft.slice(idx + 1);
	if (/\s/.test(after)) return { active: false, query: "", startIdx: -1 };
	return { active: true, query: after, startIdx: idx };
}

interface CopilotRequestMeta {
	threadId: string;
	dataDate: string;
	route: string;
	search: string;
	activeSkillId: string;
	modelOverride: string;
	attachedObjects: ApiAttachedObject[];
	pinnedFacts: ApiPinnedFact[];
}

const copilotMetaById = new Map<string, CopilotRequestMeta>();

function createCopilotTransport(getMeta: () => CopilotRequestMeta) {
	return new DefaultChatTransport<UIMessage>({
		api: `${API_BASE}/agent/chat`,
		headers: () => {
			const meta = getMeta();
			const h: Record<string, string> = {};
			const tok = tokenStore.get();
			if (tok) h.Authorization = `Bearer ${tok}`;
			if (meta.modelOverride) h["X-Agent-Model-Override"] = meta.modelOverride;
			return h;
		},
		body: () => {
			const meta = getMeta();
			const filters: Record<string, string> = {};
			if (meta.search) {
				const sp = new URLSearchParams(meta.search);
				sp.forEach((v, k) => {
					if (v) filters[k] = v;
				});
			}
			return {
				threadId: meta.threadId,
				workbenchContext: {
					dataDate: meta.dataDate || undefined,
					route: meta.route,
					filters: Object.keys(filters).length > 0 ? filters : undefined,
					activeSkill: meta.activeSkillId || undefined,
					attachedObjects: meta.attachedObjects.length > 0 ? meta.attachedObjects : undefined,
					pinnedFacts: meta.pinnedFacts.length > 0 ? meta.pinnedFacts : undefined,
				},
			};
		},
		fetch: async (input, init) => {
			let res = await window.fetch(input, init);
			if (res.status === 401) {
				const refreshed = await tryRefreshToken();
				if (refreshed) {
					const nextTok = tokenStore.get();
					const headers = new Headers(init?.headers);
					if (nextTok) headers.set("Authorization", `Bearer ${nextTok}`);
					res = await window.fetch(input, { ...init, headers });
				}
			}
			return res;
		},
	});
}

export function AgentCopilotWorkspace({
	mode,
	active = true,
	titleId,
	onClose,
}: {
	mode: "drawer" | "workbench";
	active?: boolean;
	titleId?: string;
	onClose?: () => void;
}) {
	const instanceId = useId();
	const { dataDate, user, canSeeAll, toast } = useStore();
	const {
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
	} = useCopilotSync();
	const location = useLocation();
	const navigate = useNavigate();

	const [threads, setThreads] = useState<ApiAgentThreadSummary[]>([]);
	const [showThreadsDrawer, setShowThreadsDrawer] = useState(false);
	const [leftOpen, setLeftOpen] = useState(() => (typeof window !== "undefined" ? window.innerWidth >= 1280 : true));
	const [rightOpen, setRightOpen] = useState(() => (typeof window !== "undefined" ? window.innerWidth >= 1536 : false));
	const [inspectorTab, setInspectorTab] = useState<InspectorTab>("evidence");
	const [confirmDeleteThreadId, setConfirmDeleteThreadId] = useState<string | null>(null);
	const [kbRefreshRev, setKbRefreshRev] = useState(0);
	const [highlightedCitationId, setHighlightedCitationId] = useState<string | null>(null);
	const citationHighlightTimerRef = useRef<number | null>(null);
	const citationScrollTimerRef = useRef<number | null>(null);
	const [streamSmoothing, setStreamSmoothing] = useState<StreamSmoothingPreset>(readStreamSmoothing);
	const [loadingHistory, setLoadingHistory] = useState(false);
	const threadAbortRef = useRef<AbortController | null>(null);
	const activeSelectTargetRef = useRef<string | null>(null);
	const threadOpSeqRef = useRef(0);
	const loadedThreadKeyRef = useRef<string>("");

	const [health, setHealth] = useState<ApiAgentHealth | null>(null);
	const [settings, setSettings] = useState<ApiAgentSettings | null>(null);
	const [models, setModels] = useState<ApiGatewayModel[]>([]);
	const [quickModelId, setQuickModelId] = useState<string>("");
	const [quickModelOverridden, setQuickModelOverridden] = useState(false);
	const quickModelOverriddenRef = useRef(false);
	const prevSettingsRevRef = useRef(settingsRev);
	const [savingQuickModel, setSavingQuickModel] = useState(false);

	const [skills, setSkills] = useState<ApiAgentSkill[]>(FALLBACK_SKILLS);
	const [showAllEmptySkills, setShowAllEmptySkills] = useState(false);
	const [activeSkill, setActiveSkill] = useState<ApiAgentSkill | null>(null);
	const [composerDraft, setComposerDraft] = useState("");
	const [slashManualOpen, setSlashManualOpen] = useState(false);
	const [slashDismissedDraft, setSlashDismissedDraft] = useState<string | null>(null);
	const [slashMenuIdx, setSlashMenuIdx] = useState(0);

	const [atManualOpen, setAtManualOpen] = useState(false);
	const [atDismissedIdx, setAtDismissedIdx] = useState<number | null>(null);
	const [atResults, setAtResults] = useState<ApiAttachedObject[]>([]);
	const [atLoading, setAtLoading] = useState(false);
	const [atMenuIdx, setAtMenuIdx] = useState(0);
	const composerContainerRef = useRef<HTMLDivElement>(null);
	const composerInputRef = useRef<HTMLTextAreaElement>(null);
	const slashMenuRef = useRef<HTMLDivElement>(null);
	const atMenuRef = useRef<HTMLDivElement>(null);

	const [memoryState, setMemoryState] = useState<ApiMemoryState | null>(null);
	const [workingMemoryDraft, setWorkingMemoryDraft] = useState("");
	const workingMemoryDirtyRef = useRef(false);
	const syncRevRef = useRef(syncRev);
	const activeThreadIdRef = useRef(activeThreadId);
	const chatStatusRef = useRef<string>("ready");
	const [savingWorkingMemory, setSavingWorkingMemory] = useState(false);
	const [pinnedFacts, setPinnedFacts] = useState<ApiPinnedFact[]>([]);
	const [pinBusy, setPinBusy] = useState(false);
	const pinBusyRef = useRef(false);
	const [kbSaveModal, setKbSaveModal] = useState<KbSaveModalDraft | null>(null);

	useLayoutEffect(() => {
		activeThreadIdRef.current = activeThreadId;
		syncRevRef.current = Math.max(syncRevRef.current, syncRev);
		quickModelOverriddenRef.current = quickModelOverridden;
		copilotMetaById.set(instanceId, {
			threadId: activeThreadId,
			dataDate,
			route: location.pathname,
			search: location.search,
			activeSkillId: activeSkill?.id || "",
			modelOverride: quickModelId && settings && quickModelId !== settings.model_id ? quickModelId : "",
			attachedObjects,
			pinnedFacts,
		});
	}, [
		instanceId,
		syncRev,
		quickModelOverridden,
		activeThreadId,
		dataDate,
		location.pathname,
		location.search,
		activeSkill?.id,
		quickModelId,
		settings,
		attachedObjects,
		pinnedFacts,
	]);

	useEffect(() => {
		return () => {
			copilotMetaById.delete(instanceId);
		};
	}, [instanceId]);

	const [transport] = useState(() =>
		createCopilotTransport(
			() =>
				copilotMetaById.get(instanceId) ?? {
					threadId: "",
					dataDate: "",
					route: "/",
					search: "",
					activeSkillId: "",
					modelOverride: "",
					attachedObjects: [],
					pinnedFacts: [],
				},
		),
	);

	const refreshMemoryState = useCallback(async (tid: string, skillId?: string, signal?: AbortSignal, forceDraft = false) => {
		if (!tid) return;
		try {
			const ms = await agentApi.getMemoryState(tid, skillId, signal);
			if (signal?.aborted || tid !== activeThreadIdRef.current) return;
			setMemoryState(ms);
			if (forceDraft || !workingMemoryDirtyRef.current) {
				setWorkingMemoryDraft(ms.workingMemory || "");
				workingMemoryDirtyRef.current = false;
			}
			setPinnedFacts(ms.pinnedFacts ?? []);
		} catch {
			/* ignore when sidecar offline */
		}
	}, []);

	const cancelInFlightThreadLoad = useCallback(() => {
		++threadOpSeqRef.current;
		threadAbortRef.current?.abort();
		threadAbortRef.current = null;
		activeSelectTargetRef.current = null;
	}, []);

	const bumpSyncWithLocalKey = useCallback(
		(threadId: string) => {
			const nextRev = syncRevRef.current + 1;
			syncRevRef.current = nextRev;
			loadedThreadKeyRef.current = `${threadId}#${nextRev}`;
			bumpSyncRev();
		},
		[bumpSyncRev],
	);

	const refreshThreads = useCallback(async () => {
		try {
			const res = await agentApi.listThreads();
			setThreads(res.threads ?? []);
		} catch {
			/* ignore */
		}
	}, []);

	const chat = useChat<UIMessage>({
		id: `wb-copilot-${mode}`,
		transport,
		onFinish: ({ isAbort }) => {
			if (isAbort) return;
			const curMeta = copilotMetaById.get(instanceId);
			const finishedThreadId = curMeta?.threadId || activeThreadIdRef.current;
			bumpSyncWithLocalKey(finishedThreadId);
			void refreshThreads();
			void refreshMemoryState(finishedThreadId, curMeta?.activeSkillId || "");
		},
		onError: (err) => {
			toast(formatChatError(err.message), "warn");
		},
	});

	const chatSendMessageRef = useRef(chat.sendMessage);
	const chatClearErrorRef = useRef(chat.clearError);
	useLayoutEffect(() => {
		chatStatusRef.current = chat.status;
		chatSendMessageRef.current = chat.sendMessage;
		chatClearErrorRef.current = chat.clearError;
		pinBusyRef.current = pinBusy;
	}, [chat.status, chat.sendMessage, chat.clearError, pinBusy]);

	const runtime = useAISDKRuntime(chat);

	useEffect(() => {
		if (!active) return;
		const ac = new AbortController();
		let alive = true;
		void Promise.all([
			agentApi.health(ac.signal).catch(() => null),
			agentApi.models(undefined, ac.signal).catch(() => null),
			agentApi.skills(ac.signal).catch(() => null),
			agentApi.listThreads(ac.signal).catch(() => null),
		]).then(([h, m, sk, th]) => {
			if (!alive) return;
			if (h) {
				setHealth(h);
				setSettings(h.settings);
				if (settingsRev !== prevSettingsRevRef.current) {
					prevSettingsRevRef.current = settingsRev;
					setQuickModelOverridden(false);
					setQuickModelId(h.settings.model_id);
				} else if (!quickModelOverriddenRef.current) {
					setQuickModelId(h.settings.model_id);
				}
			}
			if (m?.models?.length) setModels(m.models);
			if (sk?.length) setSkills(sk);
			if (th?.threads) setThreads(th.threads);
		});
		return () => {
			alive = false;
			ac.abort();
		};
	}, [active, settingsRev]);

	useEffect(() => {
		if (!active || !activeThreadId) return;
		const ac = new AbortController();
		void Promise.resolve().then(() => {
			if (!ac.signal.aborted) {
				void refreshMemoryState(activeThreadId, activeSkill?.id, ac.signal, false);
			}
		});
		return () => ac.abort();
	}, [active, activeThreadId, activeSkill?.id, refreshMemoryState]);

	useEffect(() => {
		if (!active || !activeThreadId) {
			cancelInFlightThreadLoad();
			const ac = new AbortController();
			void Promise.resolve().then(() => {
				if (!ac.signal.aborted && !threadAbortRef.current) setLoadingHistory(false);
			});
			return () => ac.abort();
		}
		const key = `${activeThreadId}#${syncRev}`;
		if (loadedThreadKeyRef.current === key) {
			if (!activeSelectTargetRef.current) setLoadingHistory(false);
			return;
		}
		if (chat.status === "streaming" || chat.status === "submitted") return;

		const ac = new AbortController();
		threadAbortRef.current?.abort();
		threadAbortRef.current = ac;
		activeSelectTargetRef.current = null;
		void Promise.resolve().then(() => {
			if (ac.signal.aborted) return;
			setLoadingHistory(true);
			void agentApi
				.getThreadMessages(activeThreadId, ac.signal)
				.then((res) => {
					if (ac.signal.aborted || chatStatusRef.current === "streaming" || chatStatusRef.current === "submitted") {
						return;
					}
					loadedThreadKeyRef.current = key;
					chat.setMessages((res.messages ?? []) as unknown as UIMessage[]);
					if (Array.isArray(res.pinnedFacts)) setPinnedFacts(res.pinnedFacts);
				})
				.catch(() => {
					if (!ac.signal.aborted) loadedThreadKeyRef.current = key;
				})
				.finally(() => {
					if (threadAbortRef.current === ac) {
						threadAbortRef.current = null;
						setLoadingHistory(false);
					}
				});
		});
		return () => {
			ac.abort();
			if (threadAbortRef.current === ac) {
				threadAbortRef.current = null;
				setLoadingHistory(false);
			}
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [active, activeThreadId, syncRev, cancelInFlightThreadLoad]);

	useEffect(() => cancelInFlightThreadLoad, [cancelInFlightThreadLoad]);

	const slashMatches = useMemo(() => {
		const trimmed = composerDraft.trim();
		if (slashManualOpen) {
			if (!trimmed || trimmed.includes(" ")) return skills;
			if (!trimmed.startsWith("/")) {
				const q = trimmed.toLowerCase();
				return skills.filter((s) => s.slash.toLowerCase().includes(q) || s.id.toLowerCase().includes(q) || s.name.toLowerCase().includes(q));
			}
		}
		if (!trimmed.startsWith("/") || trimmed.includes(" ")) return [];
		if (slashDismissedDraft === trimmed) return [];
		const q = trimmed.toLowerCase();
		return skills.filter(
			(s) => s.slash.toLowerCase().startsWith(q) || s.id.toLowerCase().includes(q.slice(1)) || s.name.toLowerCase().includes(q.slice(1)),
		);
	}, [composerDraft, skills, slashManualOpen, slashDismissedDraft]);
	const slashMenuOpen = slashMatches.length > 0;

	const atMention = useMemo(() => detectAtMentionQuery(composerDraft), [composerDraft]);
	const atTypedOpen = atMention.active && atDismissedIdx !== atMention.startIdx;
	const atMenuOpen = !slashMenuOpen && (atManualOpen || atTypedOpen);
	const atSearchQuery = atMention.active ? atMention.query : "";

	useEffect(() => {
		if (!atMenuOpen) return;
		const ac = new AbortController();
		const timer = window.setTimeout(() => {
			if (ac.signal.aborted) return;
			setAtLoading(true);
			void agentApi
				.searchContextObjects(atSearchQuery, dataDate, ac.signal)
				.then((res) => {
					if (!ac.signal.aborted) {
						setAtResults(res.items ?? []);
						setAtMenuIdx(0);
					}
				})
				.catch(() => {
					if (!ac.signal.aborted) setAtResults([]);
				})
				.finally(() => {
					if (!ac.signal.aborted) setAtLoading(false);
				});
		}, 120);
		return () => {
			window.clearTimeout(timer);
			ac.abort();
		};
	}, [atMenuOpen, atSearchQuery, dataDate]);

	const handleNavigate = useCallback(
		(route: string) => {
			navigate(route);
			onClose?.();
		},
		[navigate, onClose],
	);

	const openLeftSidebar = useCallback(() => {
		setLeftOpen(true);
		if (typeof window !== "undefined" && window.innerWidth < 1024) setRightOpen(false);
	}, []);

	const openRightInspector = useCallback((tab?: InspectorTab) => {
		if (tab) setInspectorTab(tab);
		setRightOpen(true);
		if (typeof window !== "undefined" && window.innerWidth < 1024) setLeftOpen(false);
	}, []);

	useEffect(() => {
		return () => {
			if (citationHighlightTimerRef.current !== null) window.clearTimeout(citationHighlightTimerRef.current);
			if (citationScrollTimerRef.current !== null) window.clearTimeout(citationScrollTimerRef.current);
		};
	}, []);

	const handleOpenCitation = useCallback(
		(citationId: string) => {
			const cid = citationId.toUpperCase();
			if (mode === "workbench") {
				openRightInspector("evidence");
				setHighlightedCitationId(cid);
				if (citationHighlightTimerRef.current !== null) window.clearTimeout(citationHighlightTimerRef.current);
				citationHighlightTimerRef.current = window.setTimeout(() => setHighlightedCitationId(null), 2400);
				if (citationScrollTimerRef.current !== null) window.clearTimeout(citationScrollTimerRef.current);
				citationScrollTimerRef.current = window.setTimeout(() => {
					const target = document.querySelector<HTMLElement>(`[data-citation-id="${CSS.escape(cid)}"]`);
					target?.scrollIntoView({ behavior: "smooth", block: "nearest" });
				}, 80);
				return;
			}
			const exactCard = document.querySelector<HTMLElement>(`[data-citation-id="${CSS.escape(cid)}"]`);
			const inlineEl = exactCard ?? document.querySelector<HTMLElement>("[data-testid='agent-citation-cards']");
			if (inlineEl) inlineEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
			else toast(`已定位参考条目 [${cid}]，可在助手工作台右侧栏查看详情`);
		},
		[mode, openRightInspector, toast],
	);

	const handleOpenEntity = useCallback(
		(entityId: string) => {
			handleNavigate(`/entities/${encodeURIComponent(entityId)}`);
		},
		[handleNavigate],
	);

	const handleQuickFollowUp = useCallback((prompt: string) => {
		const clean = prompt.trim();
		if (!clean || chatStatusRef.current === "streaming" || chatStatusRef.current === "submitted") return;
		++threadOpSeqRef.current;
		threadAbortRef.current?.abort();
		threadAbortRef.current = null;
		activeSelectTargetRef.current = null;
		setLoadingHistory(false);
		chatClearErrorRef.current();
		setSlashManualOpen(false);
		setAtManualOpen(false);
		void chatSendMessageRef.current({ text: clean });
	}, []);

	const cycleStreamSmoothing = useCallback(() => {
		setStreamSmoothing((prev) => {
			const next = STREAM_SMOOTHING_ORDER[(STREAM_SMOOTHING_ORDER.indexOf(prev) + 1) % STREAM_SMOOTHING_ORDER.length] ?? "balanced";
			try {
				localStorage.setItem(STREAM_SMOOTHING_KEY, next);
			} catch {
				/* ignore */
			}
			return next;
		});
	}, []);

	const clearComposerText = useCallback(() => {
		setComposerDraft("");
		setSlashManualOpen(false);
		setSlashDismissedDraft(null);
		setSlashMenuIdx(0);
		setAtManualOpen(false);
		setAtDismissedIdx(null);
		try {
			runtime.thread.composer.setText("");
		} catch {
			/* ignore */
		}
	}, [runtime]);

	const closeAtMenu = useCallback(() => {
		setAtManualOpen(false);
		setAtDismissedIdx(null);
		if (atMention.active && atMention.startIdx >= 0) {
			const cleaned = composerDraft.slice(0, atMention.startIdx);
			setComposerDraft(cleaned);
			try {
				runtime.thread.composer.setText(cleaned);
			} catch {
				/* ignore */
			}
		}
	}, [atMention, composerDraft, runtime]);

	useEffect(() => {
		if (!slashMenuOpen && !atMenuOpen) return;
		const onPointerDown = (e: MouseEvent) => {
			if (composerContainerRef.current && !composerContainerRef.current.contains(e.target as Node)) {
				setSlashManualOpen(false);
				setAtManualOpen(false);
				const trimmed = composerDraft.trim();
				if (trimmed.startsWith("/")) setSlashDismissedDraft(trimmed);
				if (atMention.active && atMention.startIdx >= 0) setAtDismissedIdx(atMention.startIdx);
			}
		};
		const onKeyDownCapture = (e: KeyboardEvent) => {
			if (e.key !== "Escape") return;
			e.preventDefault();
			e.stopPropagation();
			if (slashMenuOpen) {
				if (composerDraft.trim().startsWith("/")) clearComposerText();
				else setSlashManualOpen(false);
				return;
			}
			if (atMenuOpen) closeAtMenu();
		};
		document.addEventListener("mousedown", onPointerDown);
		document.addEventListener("keydown", onKeyDownCapture, true);
		return () => {
			document.removeEventListener("mousedown", onPointerDown);
			document.removeEventListener("keydown", onKeyDownCapture, true);
		};
	}, [slashMenuOpen, atMenuOpen, composerDraft, atMention, clearComposerText, closeAtMenu]);

	useEffect(() => {
		if (!slashMenuOpen) return;
		slashMenuRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
	}, [slashMenuOpen, slashMenuIdx]);

	useEffect(() => {
		if (!atMenuOpen) return;
		atMenuRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
	}, [atMenuOpen, atMenuIdx]);

	const attachBusinessObject = useCallback(
		(obj: ApiAttachedObject) => {
			addAttachedObject(obj);
			setAtManualOpen(false);
			setAtDismissedIdx(null);
			if (atMention.active && atMention.startIdx >= 0) {
				const stripped = composerDraft.slice(0, atMention.startIdx).trimEnd();
				const nextText = stripped ? `${stripped} ` : "";
				setComposerDraft(nextText);
				try {
					runtime.thread.composer.setText(nextText);
				} catch {
					/* ignore */
				}
			}
		},
		[addAttachedObject, atMention, composerDraft, runtime],
	);

	const handleNewThread = async () => {
		const opSeq = ++threadOpSeqRef.current;
		threadAbortRef.current?.abort();
		threadAbortRef.current = null;
		activeSelectTargetRef.current = null;
		setLoadingHistory(false);
		if (chat.status === "streaming" || chat.status === "submitted") await chat.stop();
		if (threadOpSeqRef.current !== opSeq) return;
		chat.clearError();
		const nextId = createFreshThreadId();
		activeThreadIdRef.current = nextId;
		loadedThreadKeyRef.current = `${nextId}#${syncRevRef.current}`;
		chat.setMessages([]);
		setPinnedFacts([]);
		setActiveSkill(null);
		clearAttachedObjects();
		clearComposerText();
		setShowThreadsDrawer(false);
		setConfirmDeleteThreadId(null);
	};

	const handleSelectThread = async (targetId: string) => {
		if (targetId === activeThreadId && !activeSelectTargetRef.current) {
			setShowThreadsDrawer(false);
			return;
		}
		if (targetId === activeThreadId && activeSelectTargetRef.current) {
			++threadOpSeqRef.current;
			threadAbortRef.current?.abort();
			threadAbortRef.current = null;
			activeSelectTargetRef.current = null;
			setLoadingHistory(false);
			setShowThreadsDrawer(false);
			return;
		}
		const opSeq = ++threadOpSeqRef.current;
		threadAbortRef.current?.abort();
		const ac = new AbortController();
		threadAbortRef.current = ac;
		activeSelectTargetRef.current = targetId;
		setShowThreadsDrawer(false);
		setConfirmDeleteThreadId(null);
		if (typeof window !== "undefined" && window.innerWidth < 1024) setLeftOpen(false);
		try {
			if (chat.status === "streaming" || chat.status === "submitted") await chat.stop();
			chat.clearError();
			if (ac.signal.aborted || threadOpSeqRef.current !== opSeq) return;
			setLoadingHistory(true);
			const [res, ms] = await Promise.all([
				agentApi.getThreadMessages(targetId, ac.signal),
				agentApi.getMemoryState(targetId, undefined, ac.signal).catch(() => null),
			]);
			if (ac.signal.aborted || threadOpSeqRef.current !== opSeq) return;
			activeThreadIdRef.current = targetId;
			loadedThreadKeyRef.current = `${targetId}#${syncRevRef.current}`;
			setActiveThreadId(targetId);
			chat.setMessages((res.messages ?? []) as unknown as UIMessage[]);
			setPinnedFacts(res.pinnedFacts ?? ms?.pinnedFacts ?? []);
			if (ms) {
				setMemoryState(ms);
				if (!workingMemoryDirtyRef.current) setWorkingMemoryDraft(ms.workingMemory || "");
			}
			clearComposerText();
		} catch (e) {
			if (!isAbortError(e) && !ac.signal.aborted) {
				toast(e instanceof Error ? e.message : "加载历史对话失败", "warn");
			}
		} finally {
			if (threadAbortRef.current === ac) {
				threadAbortRef.current = null;
				activeSelectTargetRef.current = null;
				setLoadingHistory(false);
			}
		}
	};

	const handleDeleteThread = async (targetId: string) => {
		try {
			await agentApi.deleteThread(targetId);
			setThreads((prev) => prev.filter((t) => t.id !== targetId));
			setConfirmDeleteThreadId(null);
			if (targetId === activeThreadIdRef.current) void handleNewThread();
			toast("已删除该对话");
		} catch (e) {
			toast(e instanceof Error ? e.message : "删除失败", "warn");
		}
	};

	const handleRenameThread = async (targetId: string, clean: string): Promise<boolean> => {
		try {
			const res = await agentApi.renameThread(targetId, clean);
			setThreads((prev) => prev.map((t) => (t.id === targetId ? { ...t, title: res.title || clean } : t)));
			toast("对话标题已更新");
			return true;
		} catch (e) {
			toast(e instanceof Error ? e.message : "重命名失败", "warn");
			return false;
		}
	};

	const handleSaveQuickModel = async () => {
		if (!quickModelId || savingQuickModel) return;
		setSavingQuickModel(true);
		try {
			const meta = models.find((m) => m.id === quickModelId);
			const saved = await agentApi.saveSettings({
				scope: settings?.can_edit_global ? "global" : "user",
				model_id: quickModelId,
				display_name: meta?.display_name || quickModelId,
				reasoning_effort: settings?.reasoning_effort,
				context_length: meta?.context_length || settings?.context_length || 128000,
			});
			setSettings(saved);
			setQuickModelId(saved.model_id);
			setQuickModelOverridden(false);
			bumpSettingsRev();
			toast(`已保存默认模型：${saved.display_name}`);
		} catch (e) {
			toast(e instanceof Error ? e.message : "保存模型失败", "warn");
		} finally {
			setSavingQuickModel(false);
		}
	};

	const triggerSkill = (skill: ApiAgentSkill) => {
		if (chat.status === "streaming" || chat.status === "submitted") return;
		++threadOpSeqRef.current;
		threadAbortRef.current?.abort();
		threadAbortRef.current = null;
		activeSelectTargetRef.current = null;
		setLoadingHistory(false);
		chat.clearError();
		clearComposerText();
		setActiveSkill(skill);
		const curMeta = copilotMetaById.get(instanceId);
		if (curMeta) curMeta.activeSkillId = skill.id;
		void chat.sendMessage({ text: skill.samplePrompt });
	};

	const handlePinToSession = useCallback(
		async (text: string) => {
			const clean = text.trim().slice(0, 600);
			if (!clean || pinBusyRef.current) return;
			const targetThreadId = activeThreadId;
			pinBusyRef.current = true;
			setPinBusy(true);
			try {
				const res = await agentApi.pinFact({
					threadId: targetThreadId,
					target: "session",
					text: clean,
					dataDate,
				});
				if (targetThreadId === activeThreadIdRef.current) {
					setPinnedFacts(res.pinnedFacts ?? []);
					bumpSyncWithLocalKey(targetThreadId);
				}
				toast("已加入对话备忘，后续追问会自动参考");
				if (mode === "workbench") openRightInspector("memory");
			} catch (e) {
				toast(e instanceof Error ? e.message : "添加备忘失败", "warn");
			} finally {
				pinBusyRef.current = false;
				setPinBusy(false);
			}
		},
		[activeThreadId, bumpSyncWithLocalKey, dataDate, mode, openRightInspector, toast],
	);

	const handleOpenSaveTeamKb = useCallback((text: string) => {
		const trimmed = text.trim();
		const firstLine = trimmed.split("\n")[0]?.replace(/^#+\s*/, "").slice(0, 42) || "运营分析结论";
		setKbSaveModal({
			title: firstLine,
			content: trimmed.slice(0, 2500),
			groupName: "",
			visibility: "team",
		});
	}, []);

	const handleSubmitSaveTeamKb = async () => {
		if (!kbSaveModal || !kbSaveModal.title.trim() || !kbSaveModal.content.trim() || pinBusy) return;
		const targetThreadId = activeThreadId;
		setPinBusy(true);
		try {
			const res = await agentApi.pinFact({
				threadId: targetThreadId,
				target: "team_kb",
				title: kbSaveModal.title.trim(),
				text: kbSaveModal.content.trim(),
				groupName: kbSaveModal.groupName.trim() || "全部分组",
				dataDate,
				visibility: kbSaveModal.visibility,
			});
			if (targetThreadId === activeThreadIdRef.current) {
				setPinnedFacts(res.pinnedFacts ?? []);
				bumpSyncWithLocalKey(targetThreadId);
			}
			setKbSaveModal(null);
			setKbRefreshRev((v) => v + 1);
			toast(res.kbItem?.citation_id ? `已存入团队知识库 [${res.kbItem.citation_id}]` : "已存入团队知识库");
			if (mode === "workbench") openRightInspector("kb");
		} catch (e) {
			toast(e instanceof Error ? e.message : "存入团队知识库失败", "warn");
		} finally {
			setPinBusy(false);
		}
	};

	const handleDeletePin = async (pinId: string) => {
		const targetThreadId = activeThreadId;
		try {
			const res = await agentApi.deletePin(pinId, targetThreadId);
			if (targetThreadId === activeThreadIdRef.current) {
				setPinnedFacts(res.pinnedFacts ?? []);
				bumpSyncWithLocalKey(targetThreadId);
			}
			toast("已移除备忘");
		} catch (e) {
			toast(e instanceof Error ? e.message : "移除失败", "warn");
		}
	};

	const handleSaveWorkingMemory = async () => {
		if (savingWorkingMemory) return;
		setSavingWorkingMemory(true);
		try {
			const res = await agentApi.saveWorkingMemory(activeThreadId, workingMemoryDraft);
			workingMemoryDirtyRef.current = false;
			setWorkingMemoryDraft(res.workingMemory);
			toast(res.redactedHits?.length ? `常用备注已保存（已自动隐藏 ${res.redactedHits.length} 处敏感信息）` : "常用备注已保存");
			void refreshMemoryState(activeThreadId, activeSkill?.id, undefined, true);
		} catch (e) {
			toast(e instanceof Error ? e.message : "保存常用备注失败", "warn");
		} finally {
			setSavingWorkingMemory(false);
		}
	};

	const emptySkills = useMemo(() => {
		if (showAllEmptySkills) return skills;
		const primary = skills.filter((s) => DEFAULT_VISIBLE_SKILL_IDS.has(s.id));
		return primary.length > 0 ? primary.slice(0, 4) : skills.slice(0, 4);
	}, [skills, showAllEmptySkills]);

	const artifacts = useMemo(() => extractThreadArtifacts(chat.messages), [chat.messages]);

	const activeModelMeta = useMemo(() => models.find((m) => m.id === quickModelId) ?? null, [models, quickModelId]);
	const contextLimit = activeModelMeta?.context_length || settings?.context_length || 128000;

	const breakdownData: ContextBreakdownData = useMemo(() => {
		const base = memoryState?.breakdownBase;
		const systemTokens = base?.systemTokens ?? 1150;
		const skillTokens = activeSkill ? Math.max(base?.skillTokens ?? 0, 260) : 0;
		const memoryTokens =
			(base?.workingMemoryTokens ?? 0) +
			(base?.observationTokens ?? 0) +
			(base?.pinnedTokens ?? Math.round(pinnedFacts.reduce((a, p) => a + p.text.length, 0) / 3.2));
		return {
			systemTokens,
			skillTokens,
			ragTokens: artifacts.ragTokens,
			memoryTokens,
			conversationTokens: artifacts.conversationTokens,
			totalTokens: systemTokens + skillTokens + artifacts.ragTokens + memoryTokens + artifacts.conversationTokens,
			contextLimit,
			compressionThreshold: base?.compressionThreshold ?? 18000,
			omState: memoryState?.observationalMemory ?? null,
		};
	}, [memoryState, activeSkill, pinnedFacts, artifacts, contextLimit]);

	const isStreaming = chat.status === "streaming" || chat.status === "submitted";
	const modelChangedFromSaved = Boolean(quickModelId && settings && quickModelId !== settings.model_id);
	const scopeDesc = canSeeAll ? "全局" : user?.name || "授权范围";

	const modelOptions = useMemo(() => {
		const top = models.filter((m) => m.recommended || m.tool_call).slice(0, 40);
		if (quickModelId && !top.some((m) => m.id === quickModelId)) {
			const exact = models.find((m) => m.id === quickModelId);
			if (exact) return [exact, ...top];
		}
		return top;
	}, [models, quickModelId]);

	const msgActionsVal = useMemo<MessageActionsCtxValue>(
		() => ({
			onPinToSession: (text) => void handlePinToSession(text),
			onSaveToTeamKb: handleOpenSaveTeamKb,
			onOpenCitation: handleOpenCitation,
			onOpenEntity: handleOpenEntity,
			onQuickFollowUp: handleQuickFollowUp,
			streamSmoothing,
		}),
		[handlePinToSession, handleOpenSaveTeamKb, handleOpenCitation, handleOpenEntity, handleQuickFollowUp, streamSmoothing],
	);

	const isWorkbench = mode === "workbench";
	const showOfflineWarn = health !== null && (!health.sidecar_reachable || !health.gateway_reachable);
	const drawerPageLabel = routeLabelForPath(location.pathname);

	return (
		<AssistantRuntimeProvider runtime={runtime}>
			<MessageActionsCtx.Provider value={msgActionsVal}>
				<AgentToolRegistrations onNavigate={handleNavigate} />

				<div data-testid={isWorkbench ? "copilot-workbench-root" : "agent-copilot-root"} className="relative flex h-full min-h-0 w-full overflow-hidden bg-surface text-ink">
					{isWorkbench && (leftOpen || rightOpen) ? (
						<div
							aria-hidden="true"
							onClick={() => {
								setLeftOpen(false);
								setRightOpen(false);
							}}
							className="absolute inset-0 z-20 bg-ink/20 lg:hidden"
						/>
					) : null}

					{isWorkbench && leftOpen ? (
						<ThreadSidebar
							threads={threads}
							skills={skills}
							activeThreadId={activeThreadId}
							confirmDeleteThreadId={confirmDeleteThreadId}
							onSetConfirmDeleteThreadId={setConfirmDeleteThreadId}
							onSelectThread={(id) => void handleSelectThread(id)}
							onNewThread={() => void handleNewThread()}
							onDeleteThread={(id) => void handleDeleteThread(id)}
							onRenameThread={handleRenameThread}
							onCloseSidebar={() => setLeftOpen(false)}
						/>
					) : null}

					<div className="flex min-h-0 min-w-0 flex-1 flex-col bg-panel">
						<div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-rule bg-rail px-3 sm:px-4">
							<div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
								{isWorkbench && !leftOpen ? (
									<>
										<button
											type="button"
											aria-label="展开历史对话栏"
											onClick={openLeftSidebar}
											className="inline-flex min-h-7 min-w-7 shrink-0 items-center justify-center rounded-[5px] border border-rule bg-panel text-muted hover:text-ink"
										>
											<PanelLeftOpen className="size-3.5" aria-hidden="true" />
										</button>
										<button
											type="button"
											title="新对话"
											onClick={() => void handleNewThread()}
											className="inline-flex min-h-7 shrink-0 items-center gap-1 rounded-[5px] border border-rule bg-panel px-2 text-table font-medium text-ink transition-colors hover:border-quiet hover:bg-raised"
										>
											<Plus className="size-3.5" aria-hidden="true" />
											<span className="hidden sm:inline">新对话</span>
										</button>
									</>
								) : null}
								<span className="grid size-7 shrink-0 place-items-center rounded-[5px] bg-primary-soft text-primary">
									<Bot className="size-4" aria-hidden="true" />
								</span>
								<h1 id={titleId} className="m-0 shrink-0 text-body font-semibold text-ink">
									{TERMINOLOGY.copilotLabel}
								</h1>
								{isWorkbench ? (
									<span className="hidden truncate text-table text-quiet sm:inline">
										· {dataDate || "最新"} · {scopeDesc}
									</span>
								) : null}
								{isWorkbench && pinnedFacts.length > 0 ? (
									<button
										type="button"
										onClick={() => openRightInspector("memory")}
										className="hidden items-center gap-0.5 rounded bg-primary-soft px-1.5 py-0.5 text-table font-medium text-primary md:inline-flex"
									>
										<Pin className="size-3" aria-hidden="true" />
										<span>备忘 {pinnedFacts.length}</span>
									</button>
								) : null}
								{isWorkbench && !rightOpen && artifacts.hitls.length > 0 ? (
									<button
										type="button"
										onClick={() => openRightInspector("actions")}
										className="hidden items-center gap-1 rounded bg-warn-soft px-1.5 py-0.5 text-table font-medium text-warn md:inline-flex"
									>
										<ShieldAlert className="size-3" aria-hidden="true" />
										<span>待确认 {artifacts.hitls.length}</span>
									</button>
								) : null}
							</div>

							<div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
								{showOfflineWarn ? <Pill tone="warn">{health?.sidecar_reachable ? "模型网关离线" : "助手服务离线"}</Pill> : null}

								<select
									aria-label="切换分析模型"
									data-testid="agent-quick-model-select"
									value={quickModelId}
									onChange={(e) => {
										const nextId = e.target.value;
										setQuickModelId(nextId);
										setQuickModelOverridden(Boolean(nextId && settings && nextId !== settings.model_id));
									}}
									className="min-h-7 max-w-[132px] min-w-0 truncate rounded-[5px] border border-rule bg-surface px-2 text-table text-ink focus:border-primary focus:outline-none sm:max-w-[172px] md:max-w-[200px]"
								>
									{!modelOptions.some((m) => m.id === quickModelId) && quickModelId ? (
										<option value={quickModelId}>{quickModelId}</option>
									) : null}
									{modelOptions.map((m) => (
										<option key={m.id} value={m.id}>
											{m.display_name}
										</option>
									))}
								</select>

								{modelChangedFromSaved ? (
									<button
										type="button"
										data-testid="agent-quick-model-save"
										disabled={savingQuickModel}
										onClick={() => void handleSaveQuickModel()}
										className="inline-flex min-h-7 shrink-0 items-center gap-1 rounded-[5px] border border-primary/40 bg-primary-soft px-2 text-table font-medium text-primary transition-colors hover:bg-primary hover:text-primary-ink disabled:opacity-50"
									>
										{savingQuickModel ? <Loader2 className="size-3 animate-spin" aria-hidden="true" /> : <Save className="size-3" aria-hidden="true" />}
										<span className="hidden sm:inline">保存默认</span>
									</button>
								) : null}

								{!isWorkbench ? (
									<>
										<button
											type="button"
											title="打开完整助手工作台"
											data-testid="open-full-workbench-btn"
											onClick={() => {
												bumpSyncRev();
												handleNavigate("/copilot");
											}}
											className="inline-flex min-h-7 items-center gap-1 rounded-[5px] border border-rule bg-panel px-2 text-table font-medium text-ink transition-colors hover:border-quiet hover:bg-raised"
										>
											<ExternalLink className="size-3.5" aria-hidden="true" />
											<span className="hidden sm:inline">全屏工作台</span>
										</button>
										<button
											type="button"
											title="新对话"
											onClick={() => void handleNewThread()}
											className="inline-flex min-h-7 min-w-7 items-center justify-center rounded-[5px] border border-rule bg-panel px-1.5 text-table text-muted transition-colors hover:border-quiet hover:text-ink"
										>
											<Plus className="size-3.5" aria-hidden="true" />
										</button>
										<button
											type="button"
											title="历史对话"
											aria-label="查看历史会话"
											aria-expanded={showThreadsDrawer}
											onClick={() => setShowThreadsDrawer((v) => !v)}
											className={`inline-flex min-h-7 min-w-7 items-center justify-center rounded-[5px] border px-1.5 transition-colors ${
												showThreadsDrawer ? "border-primary bg-primary-soft text-primary" : "border-rule bg-panel text-muted hover:border-quiet hover:text-ink"
											}`}
										>
											<History className="size-3.5" aria-hidden="true" />
										</button>
									</>
								) : null}

								<button
									type="button"
									title="前往模型与知识库设置"
									aria-label="前往完整模型设置"
									onClick={() => handleNavigate("/settings?tab=assistant")}
									className="inline-flex min-h-7 min-w-7 items-center justify-center rounded-[5px] border border-rule bg-panel text-muted transition-colors hover:border-quiet hover:text-ink"
								>
									<Settings className="size-3.5" aria-hidden="true" />
								</button>

								{isWorkbench ? (
									<button
										type="button"
										title={rightOpen ? "收起右侧备忘与依据栏" : "展开右侧备忘与依据栏"}
										aria-label={rightOpen ? "收起右侧栏" : "展开右侧栏"}
										onClick={() => {
											if (rightOpen) setRightOpen(false);
											else openRightInspector();
										}}
										className="relative inline-flex min-h-7 min-w-7 items-center justify-center rounded-[5px] border border-rule bg-panel text-muted transition-colors hover:border-quiet hover:text-ink"
									>
										{rightOpen ? <PanelRightClose className="size-3.5" aria-hidden="true" /> : <PanelRightOpen className="size-3.5" aria-hidden="true" />}
										{!rightOpen && artifacts.hitls.length > 0 ? (
											<span aria-hidden="true" className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-warn" />
										) : null}
									</button>
								) : onClose ? (
									<button
										type="button"
										aria-label={`关闭${TERMINOLOGY.copilotLabel}`}
										onClick={onClose}
										className="inline-flex min-h-7 min-w-7 items-center justify-center rounded-[5px] text-quiet transition-colors hover:bg-raised hover:text-ink"
									>
										<X className="size-4" aria-hidden="true" />
									</button>
								) : null}
							</div>
						</div>

						{!isWorkbench && showThreadsDrawer ? (
							<div className="max-h-56 overflow-y-auto border-b border-rule bg-surface px-4 py-2.5">
								<div className="mb-1.5 flex items-center justify-between text-table font-medium text-muted">
									<span>历史对话（{threads.length}）</span>
									<button type="button" onClick={() => void refreshThreads()} className="text-primary hover:underline">
										刷新
									</button>
								</div>
								{threads.length === 0 ? (
									<div className="py-3 text-center text-table text-quiet">暂无历史对话</div>
								) : (
									<div className="flex flex-col gap-1">
										{threads.map((t) => {
											const confirmingDelete = confirmDeleteThreadId === t.id;
											return (
												<div
													key={t.id}
													className={`flex items-center justify-between gap-2 rounded-[5px] border px-2.5 py-1.5 text-table ${
														t.id === activeThreadId
															? "border-primary bg-primary-soft/60 text-ink"
															: "border-rule-soft bg-panel text-muted hover:border-rule hover:text-ink"
													}`}
												>
													{confirmingDelete ? (
														<div className="flex min-w-0 flex-1 items-center justify-between gap-2">
															<span className="truncate text-negative">确认删除此对话？</span>
															<div className="flex shrink-0 items-center gap-1.5">
																<button
																	type="button"
																	onClick={() => void handleDeleteThread(t.id)}
																	className="rounded bg-negative-soft px-1.5 py-0.5 font-medium text-negative"
																>
																	删除
																</button>
																<button
																	type="button"
																	onClick={() => setConfirmDeleteThreadId(null)}
																	className="rounded px-1.5 py-0.5 text-quiet hover:text-ink"
																>
																	取消
																</button>
															</div>
														</div>
													) : (
														<>
															<button
																type="button"
																onClick={() => void handleSelectThread(t.id)}
																className="min-w-0 flex-1 truncate text-left font-medium"
																title={t.title || "新对话"}
															>
																{t.title || "新对话"}
															</button>
															<button
																type="button"
																aria-label="删除会话"
																onClick={() => setConfirmDeleteThreadId(t.id)}
																className="shrink-0 rounded p-0.5 text-quiet hover:bg-negative-soft hover:text-negative"
															>
																<Trash2 className="size-3" aria-hidden="true" />
															</button>
														</>
													)}
												</div>
											);
										})}
									</div>
								)}
							</div>
						) : null}

						<SaveToKbModal
							draft={kbSaveModal}
							canSeeAll={canSeeAll}
							busy={pinBusy}
							onChange={setKbSaveModal}
							onClose={() => setKbSaveModal(null)}
							onSubmit={() => void handleSubmitSaveTeamKb()}
						/>

						<ThreadPrimitive.Root className="flex min-h-0 flex-1 flex-col">
							<div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
								<ThreadPrimitive.Viewport className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
									<div className={`@container ${isWorkbench ? "mx-auto w-full max-w-[920px]" : "w-full"}`}>
										{loadingHistory ? (
											<div className="flex items-center justify-center gap-2 py-12 text-sm text-quiet">
												<Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
												<span>正在加载历史对话…</span>
											</div>
										) : null}

										{!loadingHistory ? (
											<ThreadPrimitive.Empty>
												<div className="flex flex-col gap-3 pt-1 pb-4">
													<p className="m-0 text-sm text-muted">直接提问，或点选下方常用运营模板。</p>
													<div className="grid grid-cols-1 gap-2 @[500px]:grid-cols-2">
														{emptySkills.map((skill) => (
															<button
																key={skill.id}
																type="button"
																data-testid={`skill-chip-${skill.id}`}
																disabled={isStreaming}
																onClick={() => triggerSkill(skill)}
																className="flex flex-col items-start gap-1 rounded-[6px] border border-rule bg-panel p-2.5 text-left transition-colors hover:border-primary hover:bg-primary-soft/35 disabled:opacity-50"
															>
																<div className="flex w-full items-center justify-between gap-2">
																	<span className="truncate text-sm font-semibold text-ink">{skill.name}</span>
																	<span className="shrink-0 text-table text-quiet">{skill.role}</span>
																</div>
																<p className="m-0 line-clamp-2 text-table leading-5 text-muted">{skill.summary}</p>
															</button>
														))}
													</div>

													{skills.length > 4 ? (
														<div>
															<button
																type="button"
																data-testid="toggle-all-skills-btn"
																onClick={() => setShowAllEmptySkills((v) => !v)}
																className="inline-flex items-center gap-1 rounded-[5px] border border-rule bg-panel px-2.5 py-1 text-table text-muted transition-colors hover:border-quiet hover:text-ink"
															>
																{showAllEmptySkills ? "收起模板列表" : `展开全部模板 (${skills.length})`}
															</button>
														</div>
													) : null}
												</div>
											</ThreadPrimitive.Empty>
										) : null}

										<ThreadPrimitive.Messages
											components={{
												UserMessage: CopilotUserMessage,
												AssistantMessage: CopilotAssistantMessage,
											}}
										/>

										{chat.error ? (
											<div role="alert" className="mt-3 rounded-[6px] border border-negative/30 bg-negative-soft px-3 py-2 text-sm text-negative">
												{formatChatError(chat.error.message)}
											</div>
										) : null}
									</div>
								</ThreadPrimitive.Viewport>

								<ThreadPrimitive.ScrollToBottom
									aria-label="回到底部"
									className="absolute bottom-3 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-rule bg-panel/95 px-3 py-1.5 text-table font-medium text-ink shadow-md backdrop-blur-xs transition-all hover:border-primary hover:text-primary disabled:pointer-events-none disabled:translate-y-1 disabled:opacity-0"
								>
									<ArrowDown className="size-3.5" aria-hidden="true" />
									<span>回到底部</span>
								</ThreadPrimitive.ScrollToBottom>
							</div>

							<ComposerBar
								isWorkbench={isWorkbench}
								drawerPageLabel={drawerPageLabel}
								dataDate={dataDate}
								scopeDesc={scopeDesc}
								isStreaming={isStreaming}
								composerContainerRef={composerContainerRef}
								composerInputRef={composerInputRef}
								slashMenuRef={slashMenuRef}
								atMenuRef={atMenuRef}
								slashMenuOpen={slashMenuOpen}
								slashMatches={slashMatches}
								slashMenuIdx={slashMenuIdx}
								atMenuOpen={atMenuOpen}
								atLoading={atLoading}
								atResults={atResults}
								atMenuIdx={atMenuIdx}
								activeSkill={activeSkill}
								attachedObjects={attachedObjects}
								composerDraft={composerDraft}
								streamSmoothing={streamSmoothing}
								breakdownData={breakdownData}
								onTriggerSkill={triggerSkill}
								onClearActiveSkill={() => setActiveSkill(null)}
								onCloseAtMenu={closeAtMenu}
								onAttachObject={attachBusinessObject}
								onRemoveObject={removeAttachedObject}
								onClearObjects={clearAttachedObjects}
								onToggleSlashMenu={() => {
									const nextOpen = !slashMenuOpen;
									setAtManualOpen(false);
									if (atMention.active && atMention.startIdx >= 0) setAtDismissedIdx(atMention.startIdx);
									setSlashDismissedDraft(null);
									setSlashManualOpen(nextOpen);
									setSlashMenuIdx(0);
									if (nextOpen) composerInputRef.current?.focus();
								}}
								onToggleAtMenu={() => {
									const nextOpen = !atMenuOpen;
									setSlashManualOpen(false);
									const trimmed = composerDraft.trim();
									if (trimmed.startsWith("/")) setSlashDismissedDraft(trimmed);
									setAtDismissedIdx(null);
									setAtManualOpen(nextOpen);
									if (nextOpen) composerInputRef.current?.focus();
								}}
								onDraftChange={(nextVal) => {
									setSlashDismissedDraft(null);
									setAtDismissedIdx(null);
									const nextTrimmed = nextVal.trim();
									if (nextTrimmed.startsWith("/") || nextVal.includes(" ")) {
										setSlashManualOpen(false);
									} else if (slashManualOpen && nextTrimmed) {
										const q = nextTrimmed.toLowerCase();
										const hasMatch = skills.some(
											(s) => s.slash.toLowerCase().includes(q) || s.id.toLowerCase().includes(q) || s.name.toLowerCase().includes(q),
										);
										if (!hasMatch) setSlashManualOpen(false);
									}
									setComposerDraft(nextVal);
									setSlashMenuIdx(0);
								}}
								onClearComposer={clearComposerText}
								onDismissSlashMenu={() => setSlashManualOpen(false)}
								onSetSlashMenuIdx={setSlashMenuIdx}
								onSetAtMenuIdx={setAtMenuIdx}
								onSubmitReset={() => {
									++threadOpSeqRef.current;
									threadAbortRef.current?.abort();
									threadAbortRef.current = null;
									activeSelectTargetRef.current = null;
									setLoadingHistory(false);
									setComposerDraft("");
									setSlashManualOpen(false);
									setSlashDismissedDraft(null);
									setAtManualOpen(false);
									setAtDismissedIdx(null);
								}}
								onStopStream={() => void chat.stop()}
								onCycleSmoothing={cycleStreamSmoothing}
							/>
						</ThreadPrimitive.Root>
					</div>

					{isWorkbench && rightOpen ? (
						<InspectorPanel
							activeTab={inspectorTab}
							onTabChange={setInspectorTab}
							onClose={() => setRightOpen(false)}
							citations={artifacts.citations}
							entities={artifacts.entities}
							hitls={artifacts.hitls}
							highlightedCitationId={highlightedCitationId}
							pinnedFacts={pinnedFacts}
							pinBusy={pinBusy}
							onPinToSession={(text) => void handlePinToSession(text)}
							onDeletePin={(id) => void handleDeletePin(id)}
							workingMemoryDraft={workingMemoryDraft}
							onWorkingMemoryChange={(next) => {
								workingMemoryDirtyRef.current = true;
								setWorkingMemoryDraft(next);
							}}
							savingWorkingMemory={savingWorkingMemory}
							onSaveWorkingMemory={() => void handleSaveWorkingMemory()}
							kbRefreshRev={kbRefreshRev}
							onNavigate={handleNavigate}
						/>
					) : null}
				</div>
			</MessageActionsCtx.Provider>
		</AssistantRuntimeProvider>
	);
}

function CopilotUserTextPart({ text }: { text: string }) {
	return <div className="whitespace-pre-wrap">{text}</div>;
}

const USER_MESSAGE_PARTS_COMPONENTS = { Text: CopilotUserTextPart };

function CopilotUserMessage() {
	return (
		<MessagePrimitive.Root data-testid="agent-user-message" className="mb-3 flex justify-end">
			<div className="max-w-[85%] rounded-[8px] border border-primary/25 bg-primary-soft px-3.5 py-2.5 text-sm leading-relaxed text-ink">
				<MessagePrimitive.Parts components={USER_MESSAGE_PARTS_COMPONENTS} />
			</div>
		</MessagePrimitive.Root>
	);
}

function CopilotTextPart({ text }: { text: string }) {
	const actions = useContext(MessageActionsCtx);
	const isRunning = useAuiState((s) => s.message.status?.type === "running");
	return (
		<MarkdownTextPart
			text={text}
			streaming={isRunning}
			smoothing={actions?.streamSmoothing ?? "balanced"}
			onCitationClick={actions?.onOpenCitation}
			onEntityClick={actions?.onOpenEntity}
		/>
	);
}

function CopilotReasoningPart({ text }: { text: string }) {
	const isRunning = useAuiState((s) => s.message.status?.type === "running");
	const hasAnswerStarted = useAuiState((s) =>
		(s.message.parts ?? []).some((p) => p.type === "text" && typeof p.text === "string" && p.text.length > 0),
	);
	return <ReasoningTracePart text={text} streaming={isRunning} hasAnswerStarted={hasAnswerStarted} />;
}

const ASSISTANT_MESSAGE_PARTS_COMPONENTS = {
	Text: CopilotTextPart,
	Reasoning: CopilotReasoningPart,
	tools: { Fallback: ToolTraceFallback },
};

function CopilotAssistantMessage() {
	const [copied, setCopied] = useState(false);
	const copyTimerRef = useRef<number | null>(null);
	const actions = useContext(MessageActionsCtx);
	const msgParts = useAuiState((s) => s.message.parts);
	const isRunning = useAuiState((s) => s.message.status?.type === "running");
	const isLast = useAuiState((s) => s.message.isLast);

	useEffect(() => {
		return () => {
			if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
		};
	}, []);

	const hasAnyVisiblePart = (msgParts ?? []).some((p) => {
		const part = p as unknown as { type?: string; text?: string };
		if (part.type === "text" || part.type === "reasoning") return Boolean(part.text?.trim());
		return Boolean(part.type);
	});

	const followUps = useMemo(
		() =>
			!isRunning && isLast && hasAnyVisiblePart
				? buildFollowUpPrompts(msgParts as unknown as ReadonlyArray<Record<string, unknown>>)
				: [],
		[hasAnyVisiblePart, isLast, isRunning, msgParts],
	);

	const extractPlainText = () => {
		const parts = (msgParts ?? []) as ReadonlyArray<{ type?: string; text?: string }>;
		return parts
			.filter((p) => p?.type === "text" && typeof p.text === "string")
			.map((p) => p.text)
			.join("\n\n")
			.trim();
	};

	return (
		<MessagePrimitive.Root
			data-testid="agent-assistant-message"
			className="mb-5 flex flex-col gap-2 border-b border-rule-soft/70 pb-3 text-sm text-ink last:border-b-0"
		>
			{isRunning && !hasAnyVisiblePart ? (
				<div data-testid="agent-waiting-indicator" className="flex items-center gap-2 py-1 text-table text-muted">
					<Loader2 className="size-3.5 animate-spin text-primary" aria-hidden="true" />
					<span>正在调取运营数据并整理结论…</span>
				</div>
			) : null}

			<MessagePrimitive.Parts components={ASSISTANT_MESSAGE_PARTS_COMPONENTS} />

			{!isRunning ? (
				<>
					<div className="mt-1 flex flex-wrap items-center justify-end gap-3 pt-1">
						<ActionBarPrimitive.Root className="flex items-center gap-3">
							<ActionBarPrimitive.Copy
								onClick={() => {
									setCopied(true);
									if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
									copyTimerRef.current = window.setTimeout(() => setCopied(false), 1600);
								}}
								className="inline-flex items-center gap-1 text-table text-quiet transition-colors hover:text-ink"
							>
								{copied ? (
									<>
										<Check className="size-3 text-positive" aria-hidden="true" />
										<span className="text-positive">已复制</span>
									</>
								) : (
									<>
										<Copy className="size-3" aria-hidden="true" />
										<span>复制回答</span>
									</>
								)}
							</ActionBarPrimitive.Copy>

							{isLast ? (
								<ActionBarPrimitive.Reload
									data-testid="msg-reload-btn"
									title="重新生成本条回答"
									className="inline-flex items-center gap-1 text-table text-quiet transition-colors hover:text-ink disabled:opacity-45"
								>
									<RotateCcw className="size-3" aria-hidden="true" />
									<span>重新生成</span>
								</ActionBarPrimitive.Reload>
							) : null}
						</ActionBarPrimitive.Root>

						{actions ? (
							<>
								<button
									type="button"
									data-testid="msg-pin-session-btn"
									onClick={() => {
										const text = extractPlainText();
										if (text) actions.onPinToSession(text);
									}}
									className="inline-flex items-center gap-1 text-table text-quiet transition-colors hover:text-primary"
								>
									<Pin className="size-3" aria-hidden="true" />
									<span>加入对话备忘</span>
								</button>
								<button
									type="button"
									data-testid="msg-save-kb-btn"
									onClick={() => {
										const text = extractPlainText();
										if (text) actions.onSaveToTeamKb(text);
									}}
									className="inline-flex items-center gap-1 text-table text-quiet transition-colors hover:text-primary"
								>
									<BookmarkPlus className="size-3" aria-hidden="true" />
									<span>存入知识库</span>
								</button>
							</>
						) : null}
					</div>

					{actions && followUps.length > 0 ? (
						<div data-testid="agent-followup-chips" className="mt-1.5 flex flex-wrap items-center gap-1.5">
							<span className="text-table text-faint">继续追问：</span>
							{followUps.map((q) => (
								<button
									key={q}
									type="button"
									data-testid="agent-followup-chip"
									onClick={() => actions.onQuickFollowUp(q)}
									className="inline-flex items-center rounded-[5px] border border-rule bg-panel px-2 py-1 text-table text-muted transition-colors hover:border-primary/60 hover:bg-primary-soft/35 hover:text-ink"
								>
									{q}
								</button>
							))}
						</div>
					) : null}
				</>
			) : null}
		</MessagePrimitive.Root>
	);
}
