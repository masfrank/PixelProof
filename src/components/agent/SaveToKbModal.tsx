import { BookmarkPlus, X } from "lucide-react";
import { useId, useRef } from "react";
import { TERMINOLOGY } from "../../config/brand";
import { Button, useDialogController } from "../ui";

export interface KbSaveModalDraft {
	title: string;
	content: string;
	groupName: string;
	visibility: "team" | "manager" | "private";
}

export function SaveToKbModal({
	draft,
	canSeeAll,
	busy,
	onChange,
	onClose,
	onSubmit,
}: {
	draft: KbSaveModalDraft | null;
	canSeeAll: boolean;
	busy: boolean;
	onChange: (next: KbSaveModalDraft | null) => void;
	onClose: () => void;
	onSubmit: () => void;
}) {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const titleId = useId();
	const rendered = useDialogController(dialogRef, Boolean(draft), onClose);

	return (
		<dialog
			ref={dialogRef}
			{...({ closedby: "any" } as Record<string, string>)}
			aria-labelledby={titleId}
			className="wb-dialog m-auto w-[min(92vw,520px)] overflow-hidden rounded-[8px] border border-rule bg-panel p-0 text-ink shadow-[0_24px_72px_color-mix(in_oklab,var(--color-ink)_22%,transparent)]"
		>
			{rendered && draft ? (
				<form
					data-testid="save-to-kb-modal"
					className="flex flex-col"
					onSubmit={(e) => {
						e.preventDefault();
						onSubmit();
					}}
				>
					<div className="flex items-center justify-between gap-3 border-b border-rule px-5 py-3.5">
						<h2 id={titleId} className="m-0 flex items-center gap-2 text-heading font-semibold text-ink">
							<BookmarkPlus className="size-4 text-primary" aria-hidden="true" />
							<span>存入团队知识库</span>
						</h2>
						<button
							type="button"
							aria-label="关闭"
							onClick={onClose}
							className="inline-flex min-h-7 min-w-7 items-center justify-center rounded-[5px] text-quiet hover:bg-raised hover:text-ink"
						>
							<X className="size-4" aria-hidden="true" />
						</button>
					</div>

					<div className="flex flex-col gap-3 px-5 py-4">
						<p className="m-0 text-table text-quiet">保存前会自动隐藏链接、密钥与个人手机号等敏感信息。</p>
						<label className="flex flex-col gap-1">
							<span className="text-table font-medium text-muted">条目标题</span>
							<input
								type="text"
								autoFocus
								required
								value={draft.title}
								onChange={(e) => onChange({ ...draft, title: e.target.value })}
								placeholder="请输入条目标题"
								className="min-h-9 rounded-[5px] border border-rule bg-panel px-2.5 text-sm text-ink focus:border-primary focus:outline-none"
							/>
						</label>
						<label className="flex flex-col gap-1">
							<span className="text-table font-medium text-muted">内容正文</span>
							<textarea
								rows={4}
								required
								value={draft.content}
								onChange={(e) => onChange({ ...draft, content: e.target.value })}
								className="rounded-[5px] border border-rule bg-panel px-2.5 py-2 text-sm leading-relaxed text-ink focus:border-primary focus:outline-none"
							/>
						</label>
						<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
							<label className="flex flex-col gap-1">
								<span className="text-table font-medium text-muted">适用{TERMINOLOGY.groupLabel}</span>
								<input
									type="text"
									value={draft.groupName}
									onChange={(e) => onChange({ ...draft, groupName: e.target.value })}
									placeholder="留空默认全部分组"
									className="min-h-9 rounded-[5px] border border-rule bg-panel px-2.5 text-sm text-ink focus:border-primary focus:outline-none"
								/>
							</label>
							<label className="flex flex-col gap-1">
								<span className="text-table font-medium text-muted">可见范围</span>
								<select
									aria-label="知识条目可见范围"
									value={draft.visibility}
									onChange={(e) => onChange({ ...draft, visibility: e.target.value as "team" | "manager" | "private" })}
									className="min-h-9 rounded-[5px] border border-rule bg-panel px-2.5 text-sm text-ink focus:border-primary focus:outline-none"
								>
									<option value="team">团队共享</option>
									{canSeeAll ? <option value="manager">仅主管可见</option> : null}
									<option value="private">仅本人可见</option>
								</select>
							</label>
						</div>
					</div>

					<div className="flex items-center justify-end gap-2 border-t border-rule px-5 py-3">
						<Button size="sm" variant="quiet" onClick={onClose}>
							取消
						</Button>
						<button
							type="submit"
							disabled={busy}
							className="inline-flex min-h-8 items-center justify-center rounded-[5px] border border-primary/45 bg-primary-soft px-3 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-ink disabled:opacity-50"
						>
							{busy ? "保存中…" : "确认存入"}
						</button>
					</div>
				</form>
			) : null}
		</dialog>
	);
}
