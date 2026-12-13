import { ArrowUpRight, BookOpen, CheckSquare, FileText, Layers, Pin, ShieldAlert, Trash2, X } from "lucide-react";
import { useState } from "react";
import type { ApiHitlActionType, ApiKnowledgeSearchHit, ApiPinnedFact } from "../../api/agent";
import { TERMINOLOGY } from "../../config/brand";
import { Button, Pill } from "../ui";
import type { AgentEntityCardItem } from "./AgentEntityCards";
import type { AgentHitlToolOutput } from "./AgentHitlCard";
import { KnowledgeBasePanel } from "./KnowledgeBasePanel";

export type InspectorTab = "evidence" | "memory" | "actions" | "kb";

const HITL_ACTION_LABEL: Record<ApiHitlActionType, string> = {
	resolve_alerts: "处置异常提醒",
	create_waiver: "创建豁免保护",
	export_records: "导出异常记录",
	export_report: "导出分析报表",
	update_rule: "修改规则阈值",
};

export function InspectorPanel({
	activeTab,
	onTabChange,
	onClose,
	citations,
	entities,
	hitls,
	highlightedCitationId,
	pinnedFacts,
	pinBusy,
	onPinToSession,
	onDeletePin,
	workingMemoryDraft,
	onWorkingMemoryChange,
	savingWorkingMemory,
	onSaveWorkingMemory,
	kbRefreshRev,
	onNavigate,
}: {
	activeTab: InspectorTab;
	onTabChange: (tab: InspectorTab) => void;
	onClose: () => void;
	citations: ApiKnowledgeSearchHit[];
	entities: AgentEntityCardItem[];
	hitls: AgentHitlToolOutput[];
	highlightedCitationId: string | null;
	pinnedFacts: ApiPinnedFact[];
	pinBusy: boolean;
	onPinToSession: (text: string) => void;
	onDeletePin: (pinId: string) => void;
	workingMemoryDraft: string;
	onWorkingMemoryChange: (next: string) => void;
	savingWorkingMemory: boolean;
	onSaveWorkingMemory: () => void;
	kbRefreshRev: number;
	onNavigate: (route: string) => void;
}) {
	const [manualPinText, setManualPinText] = useState("");

	const tabs: Array<{ id: InspectorTab; label: string; badge?: number }> = [
		{ id: "evidence", label: "依据与对象", badge: citations.length + entities.length },
		{ id: "memory", label: "对话备忘", badge: pinnedFacts.length },
		{ id: "actions", label: "待确认", badge: hitls.length },
		{ id: "kb", label: "知识库" },
	];

	return (
		<aside
			aria-label="依据、备忘与知识库面板"
			data-testid="workbench-inspector-panel"
			className="absolute inset-y-0 right-0 z-30 flex w-[min(92vw,348px)] shrink-0 flex-col border-l border-rule bg-rail shadow-lg lg:static lg:z-auto lg:w-[348px] lg:shadow-none"
		>
			<div className="flex items-center border-b border-rule px-2 pt-2">
				<div role="tablist" aria-label="辅助面板切换" className="flex min-w-0 flex-1 items-center">
					{tabs.map((tab, idx) => {
						const selected = activeTab === tab.id;
						return (
							<button
								key={tab.id}
								type="button"
								role="tab"
								id={`wb-tab-${tab.id}`}
								aria-selected={selected}
								tabIndex={selected ? 0 : -1}
								onClick={() => onTabChange(tab.id)}
								onKeyDown={(e) => {
									if (e.key === "ArrowRight") {
										e.preventDefault();
										const nextId = tabs[(idx + 1) % tabs.length].id;
										onTabChange(nextId);
										document.getElementById(`wb-tab-${nextId}`)?.focus();
									} else if (e.key === "ArrowLeft") {
										e.preventDefault();
										const nextId = tabs[(idx - 1 + tabs.length) % tabs.length].id;
										onTabChange(nextId);
										document.getElementById(`wb-tab-${nextId}`)?.focus();
									}
								}}
								className={`relative flex flex-1 items-center justify-center gap-1 px-1.5 pb-2 text-table whitespace-nowrap transition-colors ${
									selected
										? "font-semibold text-primary after:absolute after:inset-x-1 after:bottom-0 after:border-b-2 after:border-primary"
										: "text-muted hover:text-ink"
								}`}
							>
								<span>{tab.label}</span>
								{tab.badge && tab.badge > 0 ? (
									<span className="tnum rounded-full bg-primary-soft px-1.5 text-table font-semibold text-primary">
										{tab.badge}
									</span>
								) : null}
							</button>
						);
					})}
				</div>
				<button
					type="button"
					aria-label="关闭右侧栏"
					onClick={onClose}
					className="mb-1.5 inline-flex size-7 shrink-0 items-center justify-center rounded-[5px] text-quiet hover:bg-raised hover:text-ink lg:hidden"
				>
					<X className="size-4" aria-hidden="true" />
				</button>
			</div>

			<div className="flex-1 overflow-y-auto p-3.5">
				<div role="tabpanel" aria-labelledby="wb-tab-evidence" hidden={activeTab !== "evidence"}>
					<div className="flex flex-col gap-4">
						<section>
							<div className="mb-2 flex items-center gap-1.5 text-table font-semibold text-ink">
								<BookOpen className="size-3.5 text-primary" aria-hidden="true" />
								<span>知识库引用 ({citations.length})</span>
							</div>
							{citations.length === 0 ? (
								<div className="rounded-[5px] border border-rule-soft bg-panel p-3 text-table text-quiet">
									暂无引用；询问制度或口径后将在此显示来源。
								</div>
							) : (
								<div className="flex flex-col gap-2">
									{citations.map((c) => {
										const highlighted =
											highlightedCitationId != null && c.citation_id.toUpperCase() === highlightedCitationId.toUpperCase();
										return (
											<div
												key={c.citation_id}
												data-citation-id={c.citation_id}
												className={`rounded-[5px] border p-2.5 text-table transition-colors ${
													highlighted ? "border-primary bg-primary-soft/45" : "border-rule-soft bg-panel"
												}`}
											>
												<div className="flex items-center justify-between gap-1.5">
													<code className="font-semibold text-primary">[{c.citation_id}]</code>
													<span className="tnum text-table text-quiet">相关度 {(c.score * 100).toFixed(0)}%</span>
												</div>
												<div className="mt-0.5 font-medium text-ink" title={c.title}>
													{c.title}
												</div>
												<p className="mt-1 mb-0 line-clamp-3 text-table leading-4 text-muted">{c.snippet}</p>
											</div>
										);
									})}
								</div>
							)}
						</section>

						<section>
							<div className="mb-2 flex items-center gap-1.5 text-table font-semibold text-ink">
								<Layers className="size-3.5 text-primary" aria-hidden="true" />
								<span>
									涉及的{TERMINOLOGY.entityPlural} ({entities.length})
								</span>
							</div>
							{entities.length === 0 ? (
								<div className="rounded-[5px] border border-rule-soft bg-panel p-3 text-table text-quiet">
									暂无关联对象；对话提及{TERMINOLOGY.entitySingular}后可在此直达。
								</div>
							) : (
								<div className="flex flex-col gap-1.5">
									{entities.map((ent, idx) => (
										<div
											key={`${ent.entityId || ent.entityName}-${idx}`}
											className="flex items-center justify-between gap-2 rounded-[5px] border border-rule-soft bg-panel px-2.5 py-2 text-table"
										>
											<div className="min-w-0 flex-1">
												<div className="truncate font-medium text-ink" title={ent.entityName}>
													{ent.entityName}
												</div>
												{ent.groupName ? (
													<div className="truncate text-table text-quiet" title={ent.groupName}>
														{ent.groupName}
													</div>
												) : null}
											</div>
											<button
												type="button"
												onClick={() => onNavigate(ent.route || `/entities/${encodeURIComponent(ent.entityId)}`)}
												className="inline-flex shrink-0 items-center gap-0.5 text-table font-medium text-primary hover:underline"
											>
												查看
												<ArrowUpRight className="size-3" aria-hidden="true" />
											</button>
										</div>
									))}
								</div>
							)}
						</section>
					</div>
				</div>

				<div role="tabpanel" aria-labelledby="wb-tab-memory" hidden={activeTab !== "memory"}>
					<div className="flex flex-col gap-4">
						<section>
							<div className="mb-2 flex items-center justify-between text-table font-semibold text-ink">
								<span className="flex items-center gap-1.5">
									<Pin className="size-3.5 text-primary" aria-hidden="true" />
									本轮对话备忘 ({pinnedFacts.length})
								</span>
							</div>
							<form
								className="mb-2 flex items-center gap-1.5"
								onSubmit={(e) => {
									e.preventDefault();
									if (!manualPinText.trim()) return;
									const text = manualPinText.trim();
									setManualPinText("");
									onPinToSession(text);
								}}
							>
								<input
									type="text"
									data-testid="manual-pin-input"
									value={manualPinText}
									onChange={(e) => setManualPinText(e.target.value)}
									placeholder="记录一条本轮注意要点…"
									className="min-h-8 flex-1 rounded-[5px] border border-rule bg-panel px-2 text-table text-ink focus:border-primary focus:outline-none"
								/>
								<Button size="sm" variant="outline" type="submit" disabled={pinBusy}>
									添加
								</Button>
							</form>
							{pinnedFacts.length === 0 ? (
								<div className="rounded-[5px] border border-rule-soft bg-panel p-2.5 text-table text-quiet">
									点击回答底部「加入对话备忘」可固定要点。
								</div>
							) : (
								<div className="flex flex-col gap-1.5">
									{pinnedFacts.map((p) => (
										<div key={p.id} className="flex items-start justify-between gap-2 rounded-[5px] border border-rule-soft bg-panel p-2 text-table">
											<p className="m-0 flex-1 text-table leading-5 text-ink">{p.text}</p>
											<button
												type="button"
												aria-label="移除备忘"
												onClick={() => onDeletePin(p.id)}
												className="shrink-0 rounded p-0.5 text-quiet hover:text-negative"
											>
												<Trash2 className="size-3" aria-hidden="true" />
											</button>
										</div>
									))}
								</div>
							)}
						</section>

						<section>
							<div className="mb-1.5 flex items-center justify-between text-table font-semibold text-ink">
								<span className="flex items-center gap-1.5">
									<FileText className="size-3.5 text-primary" aria-hidden="true" />
									我的常用备注
								</span>
								<Button size="sm" variant="outline" disabled={savingWorkingMemory} onClick={onSaveWorkingMemory}>
									{savingWorkingMemory ? "保存中…" : "保存"}
								</Button>
							</div>
							<textarea
								rows={6}
								data-testid="working-memory-editor"
								value={workingMemoryDraft}
								onChange={(e) => onWorkingMemoryChange(e.target.value)}
								placeholder="记录负责的业务分组、常用口径或重点关注节点（跨对话生效，自动脱敏）…"
								className="w-full rounded-[5px] border border-rule bg-panel p-2 text-table leading-5 text-ink placeholder:text-faint focus:border-primary focus:outline-none"
							/>
						</section>
					</div>
				</div>

				<div role="tabpanel" aria-labelledby="wb-tab-actions" hidden={activeTab !== "actions"}>
					<div className="mb-2 flex items-center gap-1.5 text-table font-semibold text-ink">
						<CheckSquare className="size-3.5 text-primary" aria-hidden="true" />
						<span>待确认操作 ({hitls.length})</span>
					</div>
					{hitls.length === 0 ? (
						<div className="rounded-[5px] border border-rule-soft bg-panel p-3 text-table text-quiet">
							暂无待确认操作；涉及改动线上状态时会在此列出。
						</div>
					) : (
						<div className="flex flex-col gap-2">
							{hitls.map((h) => (
								<div key={h.runId} className="rounded-[5px] border border-rule-soft bg-panel p-2.5 text-table">
									<div className="flex items-start justify-between gap-2">
										<span className="flex items-center gap-1.5 font-semibold text-ink">
											<ShieldAlert className="size-3.5 shrink-0 text-warn" aria-hidden="true" />
											{h.title}
										</span>
										<Pill tone="neutral">{HITL_ACTION_LABEL[h.actionType] || h.actionType}</Pill>
									</div>
									<p className="mt-1 mb-0 text-table leading-4 text-muted">{h.summary}</p>
									<div className="mt-1.5 flex items-center justify-between gap-2 text-table text-quiet">
										<span>发起人：{h.initiatorName || "-"}</span>
										<button
											type="button"
											onClick={() => {
												document.querySelector(`[data-run-id="${h.runId}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
											}}
											className="font-medium text-primary hover:underline"
										>
											定位确认卡
										</button>
									</div>
								</div>
							))}
						</div>
					)}
				</div>

				<div role="tabpanel" aria-labelledby="wb-tab-kb" hidden={activeTab !== "kb"}>
					<KnowledgeBasePanel compact refreshSignal={kbRefreshRev} />
				</div>
			</div>
		</aside>
	);
}
