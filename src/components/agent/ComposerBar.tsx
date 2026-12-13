import type { StreamSmoothingPreset } from "@lobehub/streamdown";
import { ComposerPrimitive } from "@assistant-ui/react";
import { AtSign, Loader2, Send, Square, X } from "lucide-react";
import type { RefObject } from "react";
import type { ApiAgentSkill, ApiAttachedObject } from "../../api/agent";
import { TERMINOLOGY } from "../../config/brand";
import { Pill } from "../ui";
import { SkillBadge } from "./AgentToolUIs";
import { ContextBreakdownMeter, type ContextBreakdownData } from "./ContextBreakdownMeter";

const OBJ_TYPE_LABEL: Record<ApiAttachedObject["type"], string> = {
	entity: TERMINOLOGY.entitySingular,
	group: TERMINOLOGY.groupLabel,
	rule: TERMINOLOGY.ruleLabel,
	kb: "知识库",
};

const STREAM_SMOOTHING_LABELS: Record<StreamSmoothingPreset, string> = {
	balanced: "均衡",
	realtime: "极速",
	silky: "顺滑",
};

export function ComposerBar({
	isWorkbench,
	drawerPageLabel,
	dataDate,
	scopeDesc,
	isStreaming,
	composerContainerRef,
	composerInputRef,
	slashMenuRef,
	atMenuRef,
	slashMenuOpen,
	slashMatches,
	slashMenuIdx,
	atMenuOpen,
	atLoading,
	atResults,
	atMenuIdx,
	activeSkill,
	attachedObjects,
	composerDraft,
	streamSmoothing,
	breakdownData,
	onTriggerSkill,
	onClearActiveSkill,
	onCloseAtMenu,
	onAttachObject,
	onRemoveObject,
	onClearObjects,
	onToggleSlashMenu,
	onToggleAtMenu,
	onDraftChange,
	onClearComposer,
	onDismissSlashMenu,
	onSetSlashMenuIdx,
	onSetAtMenuIdx,
	onSubmitReset,
	onStopStream,
	onCycleSmoothing,
}: {
	isWorkbench: boolean;
	drawerPageLabel: string;
	dataDate: string;
	scopeDesc: string;
	isStreaming: boolean;
	composerContainerRef: RefObject<HTMLDivElement | null>;
	composerInputRef: RefObject<HTMLTextAreaElement | null>;
	slashMenuRef: RefObject<HTMLDivElement | null>;
	atMenuRef: RefObject<HTMLDivElement | null>;
	slashMenuOpen: boolean;
	slashMatches: ApiAgentSkill[];
	slashMenuIdx: number;
	atMenuOpen: boolean;
	atLoading: boolean;
	atResults: ApiAttachedObject[];
	atMenuIdx: number;
	activeSkill: ApiAgentSkill | null;
	attachedObjects: ApiAttachedObject[];
	composerDraft: string;
	streamSmoothing: StreamSmoothingPreset;
	breakdownData: ContextBreakdownData;
	onTriggerSkill: (skill: ApiAgentSkill) => void;
	onClearActiveSkill: () => void;
	onCloseAtMenu: () => void;
	onAttachObject: (obj: ApiAttachedObject) => void;
	onRemoveObject: (type: string, id: string) => void;
	onClearObjects: () => void;
	onToggleSlashMenu: () => void;
	onToggleAtMenu: () => void;
	onDraftChange: (val: string) => void;
	onClearComposer: () => void;
	onDismissSlashMenu: () => void;
	onSetSlashMenuIdx: (idx: number | ((prev: number) => number)) => void;
	onSetAtMenuIdx: (idx: number | ((prev: number) => number)) => void;
	onSubmitReset: () => void;
	onStopStream: () => void;
	onCycleSmoothing: () => void;
}) {
	return (
		<div className="shrink-0 border-t border-rule bg-rail px-4 pt-2.5 pb-2.5">
			<div ref={composerContainerRef} className={`relative ${isWorkbench ? "mx-auto w-full max-w-[920px]" : "w-full"}`}>
				{slashMenuOpen ? (
					<div
						ref={slashMenuRef}
						role="listbox"
						aria-label="选择内置技能"
						className="absolute right-0 bottom-full left-0 z-20 mb-2 max-h-60 overflow-y-auto rounded-[6px] border border-rule bg-panel shadow-lg"
					>
						{slashMatches.map((sk, idx) => (
							<button
								key={sk.id}
								type="button"
								role="option"
								aria-selected={idx === slashMenuIdx}
								disabled={isStreaming}
								onClick={() => onTriggerSkill(sk)}
								className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-table transition-colors disabled:opacity-50 ${
									idx === slashMenuIdx ? "bg-selected text-ink" : "text-muted hover:bg-raised"
								}`}
							>
								<span className="flex min-w-0 items-center gap-2">
									<code className="shrink-0 font-semibold text-primary">{sk.slash}</code>
									<span className="shrink-0 font-medium text-ink">{sk.name}</span>
									<span className="truncate text-quiet">{sk.summary}</span>
								</span>
								<span className="shrink-0 text-table text-quiet">{sk.role}</span>
							</button>
						))}
					</div>
				) : null}

				{atMenuOpen ? (
					<div
						ref={atMenuRef}
						role="listbox"
						aria-label="选择引用业务对象"
						data-testid="at-object-menu"
						className="absolute right-0 bottom-full left-0 z-20 mb-2 max-h-56 overflow-y-auto rounded-[6px] border border-rule bg-panel shadow-lg"
					>
						<div className="flex items-center justify-between border-b border-rule-soft bg-raised/40 px-3 py-1.5 text-table text-quiet">
							<span>
								引用业务对象（{TERMINOLOGY.entitySingular} / {TERMINOLOGY.groupLabel} / 规则 / 知识库）
							</span>
							<button type="button" onClick={onCloseAtMenu} className="text-quiet hover:text-ink">
								关闭 (Esc)
							</button>
						</div>
						{atLoading ? (
							<div className="flex items-center gap-2 px-3 py-3 text-table text-quiet">
								<Loader2 className="size-3.5 animate-spin text-primary" aria-hidden="true" />
								正在查找…
							</div>
						) : atResults.length === 0 ? (
							<div className="px-3 py-3 text-table text-quiet">未找到匹配的业务对象或知识条目</div>
						) : (
							atResults.map((obj, idx) => (
								<button
									key={`${obj.type}:${obj.id}`}
									type="button"
									role="option"
									aria-selected={idx === atMenuIdx}
									onClick={() => onAttachObject(obj)}
									className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-table transition-colors ${
										idx === atMenuIdx ? "bg-selected text-ink" : "text-muted hover:bg-raised"
									}`}
								>
									<span className="flex min-w-0 items-center gap-2">
										<Pill tone="neutral">{OBJ_TYPE_LABEL[obj.type] || obj.type}</Pill>
										<span className="truncate font-medium text-ink" title={obj.label}>
											{obj.label}
										</span>
									</span>
									<span className="max-w-[45%] shrink-0 truncate text-table text-quiet" title={obj.subtitle || obj.id}>
										{obj.subtitle || obj.id}
									</span>
								</button>
							))
						)}
					</div>
				) : null}

				{activeSkill ? (
					<div className="mb-2 flex items-center justify-between gap-2">
						<SkillBadge slash={activeSkill.slash} name={activeSkill.name} />
						<button type="button" onClick={onClearActiveSkill} className="text-table text-quiet hover:text-ink">
							取消模板
						</button>
					</div>
				) : null}

				{attachedObjects.length > 0 ? (
					<div data-testid="attached-context-chips" className="mb-2 flex flex-wrap items-center gap-1.5">
						{attachedObjects.map((obj) => (
							<span
								key={`${obj.type}:${obj.id}`}
								className="inline-flex items-center gap-1 rounded-[4px] border border-primary/35 bg-primary-soft px-2 py-0.5 text-table font-medium text-ink"
							>
								<span className="text-primary">@{OBJ_TYPE_LABEL[obj.type] || obj.type}</span>
								<span className="max-w-[160px] truncate" title={obj.label}>
									{obj.label}
								</span>
								<button
									type="button"
									aria-label={`移除引用 ${obj.label}`}
									onClick={() => onRemoveObject(obj.type, obj.id)}
									className="ml-0.5 rounded text-quiet hover:text-negative"
								>
									<X className="size-3" aria-hidden="true" />
								</button>
							</span>
						))}
						<button type="button" onClick={onClearObjects} className="text-table text-quiet hover:text-negative">
							清空
						</button>
					</div>
				) : null}

				<ComposerPrimitive.Root className="flex items-end gap-1.5 sm:gap-2" onSubmit={onSubmitReset}>
					<button
						type="button"
						title="选择任务模板 (/)"
						aria-label="选择任务模板"
						data-testid="slash-skill-trigger"
						onClick={onToggleSlashMenu}
						className={`inline-flex h-[42px] w-8 shrink-0 items-center justify-center rounded-[6px] border font-mono text-sm font-semibold transition-colors sm:w-9 ${
							slashMenuOpen ? "border-primary bg-primary-soft text-primary" : "border-rule bg-surface text-muted hover:border-quiet hover:text-ink"
						}`}
					>
						/
					</button>

					<button
						type="button"
						title={`引用业务对象（${TERMINOLOGY.entitySingular} / ${TERMINOLOGY.groupLabel} / 规则 / 知识库）`}
						aria-label="引用业务对象"
						data-testid="at-object-trigger"
						onClick={onToggleAtMenu}
						className={`inline-flex h-[42px] w-8 shrink-0 items-center justify-center rounded-[6px] border text-sm transition-colors sm:w-9 ${
							atMenuOpen ? "border-primary bg-primary-soft text-primary" : "border-rule bg-surface text-muted hover:border-quiet hover:text-ink"
						}`}
					>
						<AtSign className="size-4" aria-hidden="true" />
					</button>

					<ComposerPrimitive.Input
						ref={composerInputRef}
						autoFocus
						rows={2}
						placeholder={`输入问题，/ 选模板，@ 引用${TERMINOLOGY.entitySingular}或${TERMINOLOGY.groupLabel}…`}
						aria-label={`向${TERMINOLOGY.copilotLabel}提问`}
						data-testid="agent-composer-input"
						onChange={(e) => onDraftChange(e.target.value)}
						onKeyDown={(e) => {
							if (e.nativeEvent.isComposing || e.keyCode === 229) return;
							if (slashMenuOpen) {
								if (e.key === "Escape") {
									e.preventDefault();
									e.stopPropagation();
									if (composerDraft.trim().startsWith("/")) onClearComposer();
									else onDismissSlashMenu();
									return;
								}
								if (e.key === "ArrowDown") {
									e.preventDefault();
									onSetSlashMenuIdx((i) => (i + 1) % slashMatches.length);
									return;
								}
								if (e.key === "ArrowUp") {
									e.preventDefault();
									onSetSlashMenuIdx((i) => (i - 1 + slashMatches.length) % slashMatches.length);
									return;
								}
								if (e.key === "Enter" && !e.shiftKey) {
									e.preventDefault();
									if (isStreaming) return;
									const picked = slashMatches[slashMenuIdx] || slashMatches[0];
									if (picked) onTriggerSkill(picked);
									return;
								}
							}
							if (atMenuOpen) {
								if (e.key === "Escape") {
									e.preventDefault();
									e.stopPropagation();
									onCloseAtMenu();
									return;
								}
								if (atResults.length > 0) {
									if (e.key === "ArrowDown") {
										e.preventDefault();
										onSetAtMenuIdx((i) => (i + 1) % atResults.length);
										return;
									}
									if (e.key === "ArrowUp") {
										e.preventDefault();
										onSetAtMenuIdx((i) => (i - 1 + atResults.length) % atResults.length);
										return;
									}
									if (e.key === "Enter" && !e.shiftKey) {
										e.preventDefault();
										const picked = atResults[atMenuIdx] || atResults[0];
										if (picked) onAttachObject(picked);
										return;
									}
								}
							}
						}}
						className="min-h-[42px] max-h-32 min-w-0 flex-1 resize-y rounded-[6px] border border-rule bg-surface px-3 py-2 text-sm text-ink placeholder:text-faint focus:border-primary focus:outline-none"
					/>
					{isStreaming ? (
						<button
							type="button"
							onClick={onStopStream}
							aria-label="停止生成"
							className="inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-[6px] border border-negative/40 bg-negative-soft px-3 text-sm font-medium text-negative transition-opacity hover:opacity-90"
						>
							<Square className="size-3.5 fill-current" aria-hidden="true" />
							停止
						</button>
					) : (
						<ComposerPrimitive.Send
							data-testid="agent-composer-send"
							className="inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-[6px] border border-primary bg-primary px-3.5 text-sm font-medium text-primary-ink transition-opacity hover:opacity-90 disabled:opacity-45"
						>
							<Send className="size-3.5" aria-hidden="true" />
							发送
						</ComposerPrimitive.Send>
					)}
				</ComposerPrimitive.Root>

				<div className="mt-1.5 flex items-center justify-between gap-2 text-table text-quiet">
					<span className="min-w-0 flex-1 truncate">
						{!isWorkbench ? `当前页面：${drawerPageLabel} · ${dataDate || "最新"} · 权限：${scopeDesc}` : `权限范围：${scopeDesc}`}
					</span>
					<div className="flex shrink-0 items-center gap-2">
						<button
							type="button"
							data-testid="stream-smoothing-toggle"
							title="切换回答流式输出节奏（均衡 / 极速 / 顺滑）"
							onClick={onCycleSmoothing}
							className="inline-flex items-center rounded border border-rule-soft bg-panel px-1.5 py-0.5 text-table text-quiet transition-colors hover:border-rule hover:text-ink"
						>
							节奏：{STREAM_SMOOTHING_LABELS[streamSmoothing]}
						</button>
						<ContextBreakdownMeter data={breakdownData} placement="top" />
					</div>
				</div>
			</div>
		</div>
	);
}
