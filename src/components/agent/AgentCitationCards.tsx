import { BookOpen, ChevronDown } from "lucide-react";
import { useState } from "react";
import type { ApiKnowledgeSearchHit, ApiKnowledgeSearchResp } from "../../api/agent";
import { Pill } from "../ui";

const LAYER_LABELS: Record<string, string> = {
	static_sop: "运营制度",
	dynamic_feedback: "历史复盘",
	semantic_catalog: "指标口径",
	pinned_fact: "对话备忘",
};

const LAYER_TONES: Record<string, "neutral" | "ok" | "warn"> = {
	static_sop: "neutral",
	dynamic_feedback: "warn",
	semantic_catalog: "ok",
	pinned_fact: "ok",
};

const SOURCE_LABELS: Record<string, string> = {
	manual_doc: "团队文档",
	chat_conclusion: "对话保存",
	sop_md: "制度文件",
	alert_feedback: "异常处理记录",
	waiver_feedback: "豁免记录",
	field_catalog: "字段口径表",
};

export function AgentCitationCards({ payload }: { payload: ApiKnowledgeSearchResp }) {
	const [expandedId, setExpandedId] = useState<string | null>(null);
	const hits: ApiKnowledgeSearchHit[] = Array.isArray(payload?.hits) ? payload.hits : [];

	return (
		<div data-testid="agent-citation-cards" className="my-2.5 overflow-hidden rounded-[6px] border border-rule bg-panel">
			<div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule-soft bg-raised/50 px-3.5 py-2">
				<div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-ink">
					<BookOpen className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
					<span className="truncate">参考制度与经验</span>
					<span className="tnum text-table font-normal text-quiet">({hits.length} 条)</span>
				</div>
			</div>

			{hits.length === 0 ? (
				<div className="px-3.5 py-3 text-table text-quiet">未在团队知识库中找到相关条目。</div>
			) : (
				<div className="divide-y divide-rule-soft">
					{hits.map((hit) => {
						const cid = hit.citation_id || `KB-${hit.id}`;
						const isOpen = expandedId === cid;
						return (
							<div key={cid} className="px-3.5 py-2.5">
								<button
									type="button"
									aria-expanded={isOpen}
									onClick={() => setExpandedId(isOpen ? null : cid)}
									className="flex w-full items-start justify-between gap-2 text-left"
								>
									<div className="min-w-0 flex-1">
										<div className="flex flex-wrap items-center gap-1.5">
											<code className="rounded bg-primary-soft px-1.5 py-0.5 text-table font-semibold text-primary">
												[{cid}]
											</code>
											<span className="truncate text-sm font-semibold text-ink" title={hit.title}>
												{hit.title}
											</span>
											<Pill tone={LAYER_TONES[hit.layer] || "neutral"}>{LAYER_LABELS[hit.layer] || hit.layer}</Pill>
											{hit.group_name ? <Pill tone="neutral">{hit.group_name}</Pill> : null}
										</div>
										<p className="mt-1 mb-0 line-clamp-2 text-table leading-5 text-muted">{hit.snippet || hit.content}</p>
									</div>
									<div className="flex shrink-0 flex-col items-end gap-1">
										<span className="tnum text-table text-quiet">
											相关度 {((Number.isFinite(Number(hit.score)) ? Number(hit.score) : 0) * 100).toFixed(0)}%
										</span>
										<ChevronDown
											className={`size-3.5 text-quiet transition-transform ${isOpen ? "rotate-180" : ""}`}
											aria-hidden="true"
										/>
									</div>
								</button>

								{isOpen ? (
									<div className="mt-2 rounded-[5px] border border-rule-soft bg-surface p-2.5 text-table leading-relaxed whitespace-pre-wrap text-ink">
										{hit.content}
										<div className="mt-2 flex flex-wrap items-center gap-3 border-t border-rule-soft pt-1.5 text-table text-quiet">
											<span>来源：{SOURCE_LABELS[hit.source_type] || hit.source_type}</span>
											{hit.data_date ? <span>数据日：{hit.data_date}</span> : null}
										</div>
									</div>
								) : null}
							</div>
						);
					})}
				</div>
			)}
		</div>
	);
}
