import { Check, History, PanelLeftClose, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import type { ApiAgentSkill, ApiAgentThreadSummary } from "../../api/agent";

function bucketLabelForThread(t: ApiAgentThreadSummary): "今天" | "近 7 天" | "更早" {
	const raw = t.updatedAt || t.createdAt;
	if (!raw) return "更早";
	const ts = Date.parse(raw);
	if (Number.isNaN(ts)) return "更早";
	const diffDays = (Date.now() - ts) / 86_400_000;
	if (diffDays < 1) return "今天";
	if (diffDays < 7) return "近 7 天";
	return "更早";
}

export function ThreadSidebar({
	threads,
	skills,
	activeThreadId,
	confirmDeleteThreadId,
	onSetConfirmDeleteThreadId,
	onSelectThread,
	onNewThread,
	onDeleteThread,
	onRenameThread,
	onCloseSidebar,
}: {
	threads: ApiAgentThreadSummary[];
	skills: ApiAgentSkill[];
	activeThreadId: string;
	confirmDeleteThreadId: string | null;
	onSetConfirmDeleteThreadId: (id: string | null) => void;
	onSelectThread: (id: string) => void;
	onNewThread: () => void;
	onDeleteThread: (id: string) => void;
	onRenameThread: (id: string, title: string) => Promise<boolean>;
	onCloseSidebar: () => void;
}) {
	const [threadSearch, setThreadSearch] = useState("");
	const [threadSkillFilter, setThreadSkillFilter] = useState("");
	const [editingThreadId, setEditingThreadId] = useState<string | null>(null);
	const [editingThreadTitle, setEditingThreadTitle] = useState("");

	const filteredGroupedThreads = useMemo(() => {
		const kw = threadSearch.trim().toLowerCase();
		const filtered = threads.filter((t) => {
			const sk = String(t.metadata?.skill || "");
			if (threadSkillFilter && sk !== threadSkillFilter) return false;
			if (!kw) return true;
			return (
				(t.title || "").toLowerCase().includes(kw) ||
				sk.toLowerCase().includes(kw) ||
				String(t.metadata?.dataDate || "").includes(kw)
			);
		});
		const groups: Array<{ label: "今天" | "近 7 天" | "更早"; items: ApiAgentThreadSummary[] }> = [
			{ label: "今天", items: [] },
			{ label: "近 7 天", items: [] },
			{ label: "更早", items: [] },
		];
		for (const t of filtered) {
			const bucket = bucketLabelForThread(t);
			const g = groups.find((x) => x.label === bucket);
			g?.items.push(t);
		}
		return groups.filter((g) => g.items.length > 0);
	}, [threads, threadSearch, threadSkillFilter]);

	const submitRename = async (id: string) => {
		const clean = editingThreadTitle.trim();
		if (!clean) {
			setEditingThreadId(null);
			return;
		}
		const ok = await onRenameThread(id, clean);
		if (ok) setEditingThreadId(null);
	};

	return (
		<aside
			aria-label="历史对话"
			data-testid="workbench-thread-archive"
			className="absolute inset-y-0 left-0 z-30 flex w-[264px] shrink-0 flex-col border-r border-rule bg-rail shadow-lg lg:static lg:z-auto lg:shadow-none"
		>
			<div className="flex h-12 items-center justify-between gap-2 border-b border-rule px-3">
				<div className="flex items-center gap-1.5 text-sm font-semibold text-ink">
					<History className="size-3.5 text-primary" aria-hidden="true" />
					<span>历史对话</span>
					<span className="tnum text-table font-normal text-quiet">({threads.length})</span>
				</div>
				<div className="flex items-center gap-1">
					<button
						type="button"
						title="新对话"
						onClick={onNewThread}
						className="inline-flex min-h-7 items-center gap-1 rounded-[5px] border border-rule bg-panel px-2 text-table font-medium text-ink transition-colors hover:border-quiet hover:bg-raised"
					>
						<Plus className="size-3.5" aria-hidden="true" />
						新对话
					</button>
					<button
						type="button"
						aria-label="收起历史对话栏"
						onClick={onCloseSidebar}
						className="inline-flex min-h-7 min-w-7 items-center justify-center rounded-[5px] text-quiet hover:bg-raised hover:text-ink"
					>
						<PanelLeftClose className="size-4" aria-hidden="true" />
					</button>
				</div>
			</div>

			<div className="flex flex-col gap-1.5 border-b border-rule-soft p-2.5">
				<div className="relative">
					<Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-quiet" aria-hidden="true" />
					<input
						type="search"
						value={threadSearch}
						onChange={(e) => setThreadSearch(e.target.value)}
						placeholder="搜索对话标题或日期…"
						className="min-h-8 w-full rounded-[5px] border border-rule bg-panel pr-2 pl-7 text-table text-ink placeholder:text-faint focus:border-primary focus:outline-none"
					/>
				</div>
				<select
					aria-label="按任务模板筛选历史对话"
					value={threadSkillFilter}
					onChange={(e) => setThreadSkillFilter(e.target.value)}
					className="min-h-7 w-full rounded-[5px] border border-rule bg-panel px-2 text-table text-muted focus:border-primary focus:outline-none"
				>
					<option value="">全部任务模板</option>
					{skills.map((s) => (
						<option key={s.id} value={s.id}>
							{s.name}
						</option>
					))}
				</select>
			</div>

			<div className="flex-1 overflow-y-auto p-2">
				{filteredGroupedThreads.length === 0 ? (
					<div className="py-8 text-center text-table text-quiet">暂无匹配的历史对话</div>
				) : (
					<div className="flex flex-col gap-3">
						{filteredGroupedThreads.map((grp) => (
							<div key={grp.label} className="flex flex-col gap-1">
								<div className="px-1.5 text-table font-medium text-quiet">{grp.label}</div>
								{grp.items.map((t) => {
									const skId = String(t.metadata?.skill || "");
									const skMeta = skills.find((s) => s.id === skId);
									const isCur = t.id === activeThreadId;
									const confirmingDelete = confirmDeleteThreadId === t.id;
									return (
										<div
											key={t.id}
											className={`group flex items-start justify-between gap-1.5 rounded-[5px] border px-2.5 py-2 text-table transition-colors ${
												isCur
													? "border-primary bg-primary-soft/65 text-ink"
													: "border-transparent bg-panel/70 text-muted hover:border-rule hover:bg-panel hover:text-ink"
											}`}
										>
											{editingThreadId === t.id ? (
												<form
													className="flex min-w-0 flex-1 items-center gap-1"
													onSubmit={(e) => {
														e.preventDefault();
														void submitRename(t.id);
													}}
												>
													<input
														autoFocus
														value={editingThreadTitle}
														onChange={(e) => setEditingThreadTitle(e.target.value)}
														onKeyDown={(e) => {
															if (e.key === "Escape") {
																e.stopPropagation();
																setEditingThreadId(null);
															}
														}}
														aria-label="编辑会话标题"
														className="min-h-6 min-w-0 flex-1 rounded border border-primary bg-panel px-1.5 text-table text-ink focus:outline-none"
													/>
													<button
														type="submit"
														aria-label="保存会话标题"
														className="shrink-0 rounded p-0.5 text-positive hover:bg-positive-soft"
													>
														<Check className="size-3.5" aria-hidden="true" />
													</button>
												</form>
											) : confirmingDelete ? (
												<div className="flex min-w-0 flex-1 items-center justify-between gap-2 py-0.5">
													<span className="truncate text-table text-negative">确认删除此对话？</span>
													<div className="flex shrink-0 items-center gap-1">
														<button
															type="button"
															onClick={() => onDeleteThread(t.id)}
															className="rounded bg-negative-soft px-1.5 py-0.5 text-table font-medium text-negative hover:opacity-90"
														>
															删除
														</button>
														<button
															type="button"
															onClick={() => onSetConfirmDeleteThreadId(null)}
															className="rounded px-1.5 py-0.5 text-table text-quiet hover:text-ink"
														>
															取消
														</button>
													</div>
												</div>
											) : (
												<>
													<button
														type="button"
														onClick={() => onSelectThread(t.id)}
														className="min-w-0 flex-1 overflow-hidden text-left"
													>
														<div className="line-clamp-2 break-words leading-5 font-medium text-ink" title={t.title || "新对话"}>
															{t.title || "新对话"}
														</div>
														{skMeta || t.metadata?.dataDate ? (
															<div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-table text-quiet">
																{skMeta ? <span className="truncate text-primary">{skMeta.name}</span> : null}
																{t.metadata?.dataDate ? <span className="tnum">{String(t.metadata.dataDate)}</span> : null}
															</div>
														) : null}
													</button>
													<div className="flex w-0 shrink-0 items-center gap-0.5 overflow-hidden opacity-0 transition-opacity group-focus-within:w-auto group-focus-within:overflow-visible group-focus-within:opacity-100 group-hover:w-auto group-hover:overflow-visible group-hover:opacity-100">
														<button
															type="button"
															aria-label="重命名会话"
															onClick={() => {
																onSetConfirmDeleteThreadId(null);
																setEditingThreadId(t.id);
																setEditingThreadTitle(t.title || "");
															}}
															className="rounded p-1 text-quiet hover:bg-raised hover:text-ink"
														>
															<Pencil className="size-3" aria-hidden="true" />
														</button>
														<button
															type="button"
															aria-label="删除会话"
															onClick={() => onSetConfirmDeleteThreadId(t.id)}
															className="rounded p-1 text-quiet hover:bg-negative-soft hover:text-negative"
														>
															<Trash2 className="size-3" aria-hidden="true" />
														</button>
													</div>
												</>
											)}
										</div>
									);
								})}
							</div>
						))}
					</div>
				)}
			</div>
		</aside>
	);
}
