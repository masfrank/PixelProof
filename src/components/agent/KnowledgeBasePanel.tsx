import { BookOpen, Loader2, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
	agentApi,
	type ApiKnowledgeChunk,
	type ApiKnowledgeSearchResp,
	type ApiKnowledgeStats,
} from "../../api/agent";
import { TERMINOLOGY } from "../../config/brand";
import { useStore } from "../../data/store";
import { Button, Pill } from "../ui";

const LAYER_TABS = [
	{ key: "", label: "全部" },
	{ key: "static_sop", label: "运营制度" },
	{ key: "dynamic_feedback", label: "历史复盘" },
	{ key: "semantic_catalog", label: "指标口径" },
	{ key: "pinned_fact", label: "对话备忘" },
];

const LAYER_NAME: Record<string, string> = {
	static_sop: "运营制度",
	dynamic_feedback: "历史复盘",
	semantic_catalog: "指标口径",
	pinned_fact: "对话备忘",
};

const VIS_NAME: Record<string, string> = {
	public: "全员可见",
	team: "团队共享",
	manager: "仅主管",
	private: "仅本人",
};

export function KnowledgeBasePanel({
	compact = false,
	refreshSignal = 0,
}: {
	compact?: boolean;
	refreshSignal?: number;
}) {
	const { canSeeAll, dataDate, toast, user } = useStore();
	const [stats, setStats] = useState<ApiKnowledgeStats | null>(null);
	const [items, setItems] = useState<ApiKnowledgeChunk[]>([]);
	const [layer, setLayer] = useState("");
	const [loading, setLoading] = useState(true);
	const [syncing, setSyncing] = useState(false);
	const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

	const [searchQuery, setSearchQuery] = useState("");
	const [searching, setSearching] = useState(false);
	const [searchResp, setSearchResp] = useState<ApiKnowledgeSearchResp | null>(null);

	const [showCreate, setShowCreate] = useState(false);
	const [draftTitle, setDraftTitle] = useState("");
	const [draftContent, setDraftContent] = useState("");
	const [draftGroup, setDraftGroup] = useState("");
	const [draftVisibility, setDraftVisibility] = useState<"team" | "manager" | "private">("team");
	const [creating, setCreating] = useState(false);

	const loadAll = useCallback(async (selectedLayer: string, signal?: AbortSignal) => {
		setLoading(true);
		try {
			const [st, list] = await Promise.all([
				agentApi.knowledgeStats(signal),
				agentApi.listKnowledge({ layer: selectedLayer || undefined, limit: 80 }, signal),
			]);
			setStats(st);
			setItems(list.items ?? []);
		} catch {
			/* ignore abort */
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		const ac = new AbortController();
		void Promise.resolve().then(() => {
			if (!ac.signal.aborted) {
				void loadAll(layer, ac.signal);
			}
		});
		return () => ac.abort();
	}, [layer, loadAll, refreshSignal]);

	const handleSync = async () => {
		if (!canSeeAll || syncing) return;
		setSyncing(true);
		try {
			const res = await agentApi.syncKnowledge();
			toast(`同步完成：运营制度 ${res.static_count} 条 / 历史复盘 ${res.dynamic_count} 条 / 指标口径 ${res.semantic_count} 条`);
			await loadAll(layer);
		} catch (e) {
			toast(e instanceof Error ? e.message : "知识库同步失败", "warn");
		} finally {
			setSyncing(false);
		}
	};

	const handleSearch = async () => {
		const q = searchQuery.trim();
		if (!q) {
			setSearchResp(null);
			return;
		}
		setSearching(true);
		try {
			const res = await agentApi.searchKnowledge({ query: q, layer: layer || undefined, top_k: 6 });
			setSearchResp(res);
		} catch (e) {
			toast(e instanceof Error ? e.message : "搜索失败", "warn");
		} finally {
			setSearching(false);
		}
	};

	const handleCreate = async () => {
		if (!draftTitle.trim() || !draftContent.trim() || creating) return;
		setCreating(true);
		try {
			await agentApi.createKnowledge({
				title: draftTitle.trim(),
				content: draftContent.trim(),
				layer: canSeeAll ? "static_sop" : "pinned_fact",
				source_type: canSeeAll ? "manual_doc" : "chat_conclusion",
				group_name: draftGroup.trim() || "全部分组",
				data_date: dataDate || "",
				visibility: draftVisibility,
			});
			toast("已保存至团队知识库");
			setDraftTitle("");
			setDraftContent("");
			setShowCreate(false);
			await loadAll(layer);
		} catch (e) {
			toast(e instanceof Error ? e.message : "保存知识条目失败", "warn");
		} finally {
			setCreating(false);
		}
	};

	const handleDelete = async (id: number) => {
		try {
			await agentApi.deleteKnowledge(id);
			setItems((prev) => prev.filter((x) => x.id !== id));
			setConfirmDeleteId(null);
			toast("已删除该知识条目");
			void agentApi.knowledgeStats().then(setStats).catch(() => {});
		} catch (e) {
			toast(e instanceof Error ? e.message : "删除失败", "warn");
		}
	};

	return (
		<div data-testid="knowledge-base-panel" className="flex flex-col gap-3">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<div className="flex items-center gap-2">
					<span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
						<BookOpen className="size-4 text-primary" aria-hidden="true" />
						<span>团队知识库</span>
					</span>
					<span className="tnum text-table text-quiet">共 {stats?.total_chunks ?? 0} 条</span>
				</div>
				<div className="flex items-center gap-1.5">
					<Button size="sm" variant="outline" onClick={() => setShowCreate((v) => !v)} icon={<Plus className="size-3.5" />}>
						新增条目
					</Button>
					{canSeeAll ? (
						<Button
							size="sm"
							variant={compact ? "outline" : "primary"}
							disabled={syncing}
							onClick={() => void handleSync()}
							icon={<RefreshCw className={`size-3.5 ${syncing ? "animate-spin" : ""}`} />}
						>
							{syncing ? "同步中…" : "同步知识库"}
						</Button>
					) : null}
				</div>
			</div>

			{showCreate ? (
				<div className="flex flex-col gap-2 rounded-[6px] border border-primary/30 bg-surface p-3">
					<div className="text-table font-semibold text-ink">新增制度或复盘</div>
					<input
						type="text"
						value={draftTitle}
						onChange={(e) => setDraftTitle(e.target.value)}
						placeholder="条目标题，例如：异常熔断与止损操作指引"
						className="min-h-8 rounded-[5px] border border-rule bg-panel px-2.5 text-table text-ink focus:border-primary focus:outline-none"
					/>
					<textarea
						rows={3}
						value={draftContent}
						onChange={(e) => setDraftContent(e.target.value)}
						placeholder="正文内容（支持业务规则、处理标准、复盘结论等）…"
						className="rounded-[5px] border border-rule bg-panel px-2.5 py-1.5 text-table text-ink focus:border-primary focus:outline-none"
					/>
					<div className="flex flex-wrap items-center gap-2">
						<input
							type="text"
							value={draftGroup}
							onChange={(e) => setDraftGroup(e.target.value)}
							placeholder={`${TERMINOLOGY.groupLabel}（留空=全部分组）`}
							className="min-h-8 w-40 rounded-[5px] border border-rule bg-panel px-2 text-table text-ink focus:border-primary focus:outline-none"
						/>
						<select
							aria-label="知识条目可见范围"
							value={draftVisibility}
							onChange={(e) => setDraftVisibility(e.target.value as "team" | "manager" | "private")}
							className="min-h-8 rounded-[5px] border border-rule bg-panel px-2 text-table text-ink focus:border-primary focus:outline-none"
						>
							<option value="team">团队共享</option>
							{canSeeAll ? <option value="manager">仅主管可见</option> : null}
							<option value="private">仅我本人</option>
						</select>
						<div className="ml-auto flex items-center gap-1.5">
							<Button size="sm" variant="quiet" onClick={() => setShowCreate(false)}>
								取消
							</Button>
							<Button size="sm" variant="outline" disabled={creating || !draftTitle.trim() || !draftContent.trim()} onClick={() => void handleCreate()}>
								{creating ? "保存中…" : "保存条目"}
							</Button>
						</div>
					</div>
				</div>
			) : null}

			<form
				className="flex items-center gap-1.5"
				onSubmit={(e) => {
					e.preventDefault();
					void handleSearch();
				}}
			>
				<div className="relative flex-1">
					<Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-quiet" aria-hidden="true" />
					<input
						type="search"
						data-testid="kb-hybrid-search-input"
						value={searchQuery}
						onChange={(e) => {
							setSearchQuery(e.target.value);
							if (!e.target.value.trim()) setSearchResp(null);
						}}
						placeholder="搜索运营规范、阈值定义或复盘结论…"
						className="min-h-8 w-full rounded-[5px] border border-rule bg-panel pr-2.5 pl-8 text-table text-ink placeholder:text-faint focus:border-primary focus:outline-none"
					/>
				</div>
				<Button size="sm" variant="outline" type="submit" disabled={searching}>
					{searching ? <Loader2 className="size-3.5 animate-spin" /> : "搜索"}
				</Button>
			</form>

			{searchResp ? (
				<div data-testid="kb-search-results" className="rounded-[6px] border border-primary/30 bg-primary-soft/25 p-2.5">
					<div className="mb-2 flex items-center justify-between text-table text-muted">
						<span>
							找到 <strong className="tnum text-ink">{searchResp.hits.length}</strong> 条相关内容
						</span>
						<button
							type="button"
							onClick={() => {
								setSearchQuery("");
								setSearchResp(null);
							}}
							className="text-primary hover:underline"
						>
							清除结果
						</button>
					</div>
					{searchResp.hits.length === 0 ? (
						<div className="py-2 text-center text-table text-quiet">无匹配知识条目</div>
					) : (
						<div className="flex flex-col gap-1.5">
							{searchResp.hits.map((h) => (
								<div key={h.citation_id} className="rounded-[5px] border border-rule-soft bg-panel p-2 text-table">
									<div className="flex items-center justify-between gap-2">
										<span className="truncate font-semibold text-ink" title={h.title}>
											<code className="mr-1 text-primary">[{h.citation_id}]</code>
											{h.title}
										</span>
										<span className="tnum shrink-0 text-table text-primary">相关度 {(h.score * 100).toFixed(0)}%</span>
									</div>
									<p className="mt-1 mb-0 line-clamp-2 text-table leading-4 text-muted">{h.snippet}</p>
								</div>
							))}
						</div>
					)}
				</div>
			) : null}

			<div role="tablist" aria-label="知识库分类筛选" className={`flex items-center gap-1.5 ${compact ? "flex-wrap" : "overflow-x-auto"}`}>
				{LAYER_TABS.map((t) => {
					const active = layer === t.key;
					const cnt = t.key ? stats?.by_layer?.[t.key] ?? 0 : stats?.total_chunks ?? 0;
					return (
						<button
							key={t.key || "all"}
							type="button"
							role="tab"
							aria-selected={active}
							onClick={() => setLayer(t.key)}
							className={`inline-flex shrink-0 items-center gap-1 rounded-[5px] border px-2.5 py-1 text-table transition-colors ${
								active ? "border-primary/40 bg-primary-soft font-semibold text-primary" : "border-rule-soft bg-panel text-muted hover:border-rule hover:text-ink"
							}`}
						>
							<span>{t.label}</span>
							<span className="tnum text-table text-quiet">{cnt}</span>
						</button>
					);
				})}
			</div>

			<div className={compact ? "flex flex-col gap-2" : "flex max-h-[520px] flex-col gap-2 overflow-y-auto"}>
				{loading ? (
					<div className="flex items-center justify-center gap-2 py-6 text-table text-quiet">
						<Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
						正在加载…
					</div>
				) : items.length === 0 ? (
					<div className="py-6 text-center text-table text-quiet">当前分类暂无知识条目</div>
				) : (
					items.map((it) => {
						const canDelete = canSeeAll || (user?.id && it.owner_user_id === user.id);
						const confirmingDelete = confirmDeleteId === it.id;
						return (
							<div key={it.id} className="rounded-[5px] border border-rule-soft bg-panel p-2.5 text-table">
								<div className="flex items-start justify-between gap-2">
									<div className="min-w-0 flex-1">
										<div className="flex flex-wrap items-center gap-1.5">
											<code className="rounded bg-raised px-1.5 py-0.5 text-table font-semibold text-primary">{it.citation_id}</code>
											<span className="truncate font-semibold text-ink" title={it.title}>
												{it.title}
											</span>
										</div>
										<div className="mt-1 flex flex-wrap items-center gap-1.5 text-table text-quiet">
											<Pill tone="neutral">{LAYER_NAME[it.layer] || it.layer}</Pill>
											<span>{VIS_NAME[it.visibility] || it.visibility}</span>
											{it.group_name ? <span>· {it.group_name}</span> : null}
										</div>
									</div>
									{canDelete ? (
										confirmingDelete ? (
											<div className="flex shrink-0 items-center gap-1.5 text-table">
												<button
													type="button"
													onClick={() => void handleDelete(it.id)}
													className="rounded bg-negative-soft px-2 py-0.5 font-medium text-negative hover:opacity-90"
												>
													确认删除
												</button>
												<button
													type="button"
													onClick={() => setConfirmDeleteId(null)}
													className="rounded px-1.5 py-0.5 text-quiet hover:text-ink"
												>
													取消
												</button>
											</div>
										) : (
											<button
												type="button"
												aria-label={`删除 ${it.title}`}
												onClick={() => setConfirmDeleteId(it.id)}
												className="shrink-0 rounded p-1 text-quiet hover:bg-negative-soft hover:text-negative"
											>
												<Trash2 className="size-3.5" aria-hidden="true" />
											</button>
										)
									) : null}
								</div>
								<p className="mt-1.5 mb-0 line-clamp-3 text-table leading-5 text-muted">{it.content}</p>
							</div>
						);
					})
				)}
			</div>
		</div>
	);
}
