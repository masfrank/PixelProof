import { CachedMarkdown, Streamdown, type StreamdownProps, type StreamSmoothingPreset } from "@lobehub/streamdown";
import { Check, ChevronRight, Copy, Download, ListChecks, Loader2, Table2 } from "lucide-react";
import {
	Children,
	isValidElement,
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
	type ComponentPropsWithoutRef,
	type ReactElement,
	type ReactNode,
} from "react";
import remarkGfm from "remark-gfm";

type MarkdownComponents = NonNullable<StreamdownProps["components"]>;

interface MdastNode {
	type: string;
	value?: string;
	url?: string;
	children?: MdastNode[];
}

const SKIP_MDAST_TYPES = new Set(["code", "inlineCode", "link", "linkReference", "definition", "html"]);
const ENTITY_RE = /\[([A-Z]{2,6}-\d+)\]|\[#entity:([A-Za-z0-9_-]{2,40})\]|(节点\s*(?:ID)?[：:\s#]*)([A-Za-z0-9_-]{3,40})/gi;

function splitEntitiesInText(value: string): MdastNode[] | null {
	ENTITY_RE.lastIndex = 0;
	let match: RegExpExecArray | null = ENTITY_RE.exec(value);
	if (!match) return null;

	const out: MdastNode[] = [];
	let cursor = 0;
	while (match) {
		if (match.index > cursor) {
			out.push({ type: "text", value: value.slice(cursor, match.index) });
		}
		if (match[1]) {
			const cid = match[1].toUpperCase();
			out.push({
				type: "link",
				url: `#wb-kb:${cid}`,
				children: [{ type: "text", value: `[${cid}]` }],
			});
		} else if (match[2]) {
			const entityId = match[2];
			out.push({
				type: "link",
				url: `#wb-entity:${entityId}`,
				children: [{ type: "text", value: `[#${entityId}]` }],
			});
		} else if (match[4]) {
			if (match[3]) {
				out.push({ type: "text", value: match[3] });
			}
			const entityId = match[4];
			out.push({
				type: "link",
				url: `#wb-entity:${entityId}`,
				children: [{ type: "text", value: entityId }],
			});
		}
		cursor = match.index + match[0].length;
		match = ENTITY_RE.exec(value);
	}
	if (cursor < value.length) {
		out.push({ type: "text", value: value.slice(cursor) });
	}
	return out;
}

function walkMdast(node: MdastNode): void {
	if (!node.children || SKIP_MDAST_TYPES.has(node.type)) return;
	const nextChildren: MdastNode[] = [];
	let changed = false;
	for (const child of node.children) {
		if (child.type === "text" && typeof child.value === "string") {
			const parts = splitEntitiesInText(child.value);
			if (parts) {
				nextChildren.push(...parts);
				changed = true;
				continue;
			}
		}
		walkMdast(child);
		nextChildren.push(child);
	}
	if (changed) {
		node.children = nextChildren;
	}
}

function remarkWorkbenchEntities() {
	return (tree: MdastNode) => {
		walkMdast(tree);
	};
}

const REMARK_PLUGINS = [remarkGfm, remarkWorkbenchEntities];
const REASONING_REMARK_PLUGINS = [remarkGfm];
const STREAM_REMEND_OPTIONS = {
	htmlTags: false,
	linkMode: "text-only" as const,
	singleTilde: true,
};

const CODE_LANG_LABELS: Record<string, string> = {
	md: "简报文本",
	markdown: "简报文本",
	txt: "可直接复制文本",
	text: "可直接复制文本",
	sql: "SQL",
	json: "JSON",
	csv: "CSV",
	ts: "TypeScript",
	tsx: "TSX",
	js: "JavaScript",
	py: "Python",
	python: "Python",
	sh: "Shell",
	bash: "Shell",
};

const PROSE_WRAP_LANGUAGES = new Set(["", "md", "markdown", "txt", "text"]);

function extractNodeText(node: ReactNode): string {
	if (node == null || typeof node === "boolean") return "";
	if (typeof node === "string" || typeof node === "number") return String(node);
	if (Array.isArray(node)) return node.map(extractNodeText).join("");
	if (isValidElement<{ children?: ReactNode }>(node)) {
		return extractNodeText(node.props?.children);
	}
	return "";
}

function escapeCsvCell(raw: string): string {
	const cleaned = raw.replace(/[\r\n\t]+/g, " ").replace(/\s{2,}/g, " ").trim();
	if (/[",]/.test(cleaned)) {
		return `"${cleaned.replace(/"/g, '""')}"`;
	}
	return cleaned;
}

function StreamTableBlock({ children, ...rest }: ComponentPropsWithoutRef<"table">) {
	const tableRef = useRef<HTMLTableElement>(null);
	const [copied, setCopied] = useState(false);
	const [rowCount, setRowCount] = useState(0);
	const timerRef = useRef<number | null>(null);

	useEffect(() => {
		return () => {
			if (timerRef.current !== null) window.clearTimeout(timerRef.current);
		};
	}, []);

	useLayoutEffect(() => {
		const count = tableRef.current?.querySelectorAll("tbody tr").length ?? 0;
		setRowCount(count);
	}, [children]);

	const readRows = useCallback((): string[][] => {
		const table = tableRef.current;
		if (!table) return [];
		return Array.from(table.querySelectorAll("tr")).map((tr) =>
			Array.from(tr.querySelectorAll("th, td")).map((cell) =>
				(cell.textContent ?? "")
					.replace(/[\r\n\t]+/g, " ")
					.replace(/\s{2,}/g, " ")
					.trim(),
			),
		);
	}, []);

	const handleCopyTsv = useCallback(async () => {
		const tsv = readRows()
			.map((cells) => cells.join("\t"))
			.join("\n")
			.trim();
		if (!tsv) return;
		try {
			await navigator.clipboard.writeText(tsv);
			setCopied(true);
			if (timerRef.current !== null) window.clearTimeout(timerRef.current);
			timerRef.current = window.setTimeout(() => setCopied(false), 1600);
		} catch {
			/* clipboard permission denied */
		}
	}, [readRows]);

	const handleExportCsv = useCallback(() => {
		const rows = readRows();
		if (rows.length === 0) return;
		const csv = rows.map((cells) => cells.map(escapeCsvCell).join(",")).join("\n");
		const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
		a.href = url;
		a.download = `运营数据表-${stamp}.csv`;
		document.body.appendChild(a);
		a.click();
		a.remove();
		URL.revokeObjectURL(url);
	}, [readRows]);

	return (
		<div className="my-2.5 overflow-hidden rounded-[6px] border border-rule bg-panel">
			<div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule-soft bg-raised/55 px-2.5 py-1 text-table">
				<span className="flex items-center gap-1.5 font-medium text-quiet">
					<Table2 className="size-3.5 text-primary" aria-hidden="true" />
					<span className="tnum">{rowCount > 0 ? `数据表 · ${rowCount} 行` : "数据表"}</span>
				</span>
				<div className="flex items-center gap-1">
					<button
						type="button"
						title="复制为制表符格式，可直接粘贴到电子表格"
						onClick={() => void handleCopyTsv()}
						className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-table text-quiet transition-colors hover:bg-panel hover:text-ink"
					>
						{copied ? (
							<>
								<Check className="size-3 text-positive" aria-hidden="true" />
								<span className="text-positive">已复制</span>
							</>
						) : (
							<>
								<Copy className="size-3" aria-hidden="true" />
								<span>复制表格</span>
							</>
						)}
					</button>
					<button
						type="button"
						title="导出为 UTF-8 CSV 文件"
						onClick={handleExportCsv}
						className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-table text-quiet transition-colors hover:bg-panel hover:text-ink"
					>
						<Download className="size-3" aria-hidden="true" />
						<span>导出 CSV</span>
					</button>
				</div>
			</div>
			<div className="wb-scroll-fade-x overflow-x-auto">
				<table ref={tableRef} {...rest} className="w-full border-collapse text-table">
					{children}
				</table>
			</div>
		</div>
	);
}

function StreamCodeBlock({ children, ...rest }: ComponentPropsWithoutRef<"pre">) {
	const preRef = useRef<HTMLPreElement>(null);
	const [copied, setCopied] = useState(false);
	const timerRef = useRef<number | null>(null);

	useEffect(() => {
		return () => {
			if (timerRef.current !== null) window.clearTimeout(timerRef.current);
		};
	}, []);

	const codeElement = Children.toArray(children).find(isValidElement) as
		| ReactElement<{ children?: ReactNode; className?: string }>
		| undefined;
	const rawLang = (/language-([\w-]+)/.exec(codeElement?.props.className ?? "")?.[1] ?? "").toLowerCase();
	const isReportText = PROSE_WRAP_LANGUAGES.has(rawLang);
	const langLabel = CODE_LANG_LABELS[rawLang] || (rawLang ? rawLang.toUpperCase() : "可直接复制文本");

	const handleCopy = useCallback(async () => {
		const rawCode = (preRef.current?.textContent ?? extractNodeText(children)).replace(/\n$/, "");
		if (!rawCode) return;
		try {
			await navigator.clipboard.writeText(rawCode);
			setCopied(true);
			if (timerRef.current !== null) window.clearTimeout(timerRef.current);
			timerRef.current = window.setTimeout(() => setCopied(false), 1600);
		} catch {
			/* clipboard permission denied */
		}
	}, [children]);

	return (
		<div className="my-2 overflow-hidden rounded-[6px] border border-rule bg-surface">
			<div className="flex items-center justify-between gap-2 border-b border-rule-soft bg-raised/55 px-2.5 py-1 text-table">
				<span className="font-medium text-quiet">{langLabel}</span>
				<button
					type="button"
					onClick={() => void handleCopy()}
					className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-table text-quiet transition-colors hover:bg-panel hover:text-ink"
				>
					{copied ? (
						<>
							<Check className="size-3 text-positive" aria-hidden="true" />
							<span className="text-positive">已复制</span>
						</>
					) : (
						<>
							<Copy className="size-3" aria-hidden="true" />
							<span>{isReportText ? "复制正文" : "复制"}</span>
						</>
					)}
				</button>
			</div>
			<pre
				ref={preRef}
				{...rest}
				className={`m-0 overflow-x-auto p-3 text-ink ${
					isReportText ? "font-sans text-sm leading-6 whitespace-pre-wrap break-words" : "font-mono text-table leading-5"
				}`}
			>
				{children}
			</pre>
		</div>
	);
}

export interface AgentStreamMarkdownProps {
	text: string;
	streaming?: boolean;
	smoothing?: StreamSmoothingPreset;
	onCitationClick?: (citationId: string) => void;
	onEntityClick?: (entityId: string) => void;
}

export function AgentStreamMarkdown({
	text,
	streaming = false,
	smoothing = "balanced",
	onCitationClick,
	onEntityClick,
}: AgentStreamMarkdownProps) {
	const components = useMemo<MarkdownComponents>(
		() => ({
			h1: ({ children }) => <h3 className="mt-2.5 mb-1 text-body font-semibold text-ink">{children}</h3>,
			h2: ({ children }) => <h4 className="mt-2 mb-1 text-sm font-semibold text-ink">{children}</h4>,
			h3: ({ children }) => <h5 className="mt-1.5 mb-0.5 text-sm font-semibold text-ink">{children}</h5>,
			h4: ({ children }) => <h6 className="mt-1.5 mb-0.5 text-table font-semibold text-ink">{children}</h6>,
			p: ({ children }) => <p className="m-0 leading-relaxed text-ink">{children}</p>,
			ul: ({ children }) => <ul className="my-1 list-disc space-y-1 pl-4 text-ink">{children}</ul>,
			ol: ({ children }) => <ol className="my-1 list-decimal space-y-1 pl-4 text-ink">{children}</ol>,
			li: ({ children }) => <li className="leading-relaxed">{children}</li>,
			strong: ({ children }) => <strong className="tnum font-semibold text-ink">{children}</strong>,
			em: ({ children }) => <em className="text-muted italic">{children}</em>,
			a: ({ href, children }) => {
				if (href?.startsWith("#wb-kb:")) {
					const cid = href.slice("#wb-kb:".length).toUpperCase();
					if (onCitationClick) {
						return (
							<button
								type="button"
								data-citation-chip={cid}
								title={`查看参考依据 [${cid}]`}
								onClick={() => onCitationClick(cid)}
								className="mx-0.5 inline-flex items-center rounded bg-primary-soft px-1 py-0.5 font-mono text-table leading-none font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-ink"
							>
								{children}
							</button>
						);
					}
					return <code className="mx-0.5 rounded bg-primary-soft px-1 py-0.5 font-mono text-table font-semibold text-primary">{children}</code>;
				}
				if (href?.startsWith("#wb-entity:")) {
					const entityId = href.slice("#wb-entity:".length);
					if (onEntityClick) {
						return (
							<button
								type="button"
								data-entity-chip={entityId}
								title={`打开节点 ${entityId} 详情`}
								onClick={() => onEntityClick(entityId)}
								className="tnum inline-flex items-center rounded bg-primary-soft/55 px-1 py-0.5 font-mono text-table leading-none font-medium text-primary underline decoration-primary/40 underline-offset-2 transition-colors hover:bg-primary hover:text-primary-ink"
							>
								{children}
							</button>
						);
					}
					return <span className="tnum font-mono text-ink">{children}</span>;
				}
				return (
					<a
						href={href}
						target="_blank"
						rel="noopener noreferrer"
						className="text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary"
					>
						{children}
					</a>
				);
			},
			hr: () => <hr className="my-2.5 border-0 border-t border-rule-soft" />,
			code: ({ children, className }) => {
				if (className && /language-/.test(className)) {
					return <code className={className}>{children}</code>;
				}
				const textVal = extractNodeText(children);
				if (textVal.includes("\n")) {
					return <code>{children}</code>;
				}
				return <code className="tnum rounded bg-raised px-1 py-0.5 font-mono text-table text-ink">{children}</code>;
			},
			pre: StreamCodeBlock,
			table: StreamTableBlock,
			thead: ({ children }) => <thead className="border-b border-rule bg-raised/45 text-quiet">{children}</thead>,
			tbody: ({ children }) => <tbody className="divide-y divide-rule-soft">{children}</tbody>,
			tr: ({ children }) => <tr className="transition-colors hover:bg-selected/45">{children}</tr>,
			th: ({ children }) => <th className="px-2.5 py-1.5 text-left font-medium whitespace-nowrap">{children}</th>,
			td: ({ children }) => <td className="tnum px-2.5 py-1.5 text-ink">{children}</td>,
			blockquote: ({ children }) => (
				<blockquote className="my-1.5 rounded-r-[4px] border-l-2 border-primary/55 bg-raised/35 py-1 pr-2.5 pl-3 text-muted">
					{children}
				</blockquote>
			),
		}),
		[onCitationClick, onEntityClick],
	);

	if (!text) return null;

	return (
		<div className="wb-agent-md space-y-2 text-sm leading-relaxed text-ink">
			{streaming ? (
				<Streamdown
					content={text}
					granularity="char"
					remend={STREAM_REMEND_OPTIONS}
					remarkPlugins={REMARK_PLUGINS}
					smoothing={smoothing}
					components={components}
				/>
			) : (
				<CachedMarkdown remarkPlugins={REMARK_PLUGINS} components={components}>
					{text}
				</CachedMarkdown>
			)}
			{streaming ? (
				<span aria-live="polite" data-testid="agent-streaming-indicator" className="inline-flex items-center gap-1.5 text-table text-quiet">
					<span aria-hidden="true" className="inline-block h-3.5 w-[2px] rounded-full bg-primary motion-safe:animate-pulse" />
					<span>生成中</span>
				</span>
			) : null}
		</div>
	);
}

export function StreamingReasoningTrace({
	text,
	streaming = false,
	hasAnswerStarted = false,
}: {
	text: string;
	streaming?: boolean;
	hasAnswerStarted?: boolean;
}) {
	const [manualOpen, setManualOpen] = useState<boolean | null>(null);
	const [elapsedMs, setElapsedMs] = useState(0);
	const startTsRef = useRef<number | null>(null);
	const trimmed = text?.trim() ?? "";

	const isOpen = manualOpen ?? (streaming && !hasAnswerStarted);
	const liveThinking = Boolean(trimmed) && streaming && !hasAnswerStarted;

	useEffect(() => {
		if (!liveThinking) return;
		if (startTsRef.current === null) {
			startTsRef.current = Date.now();
		}
		const id = window.setInterval(() => {
			if (startTsRef.current !== null) {
				setElapsedMs(Date.now() - startTsRef.current);
			}
		}, 200);
		return () => {
			window.clearInterval(id);
			if (startTsRef.current !== null) {
				setElapsedMs(Date.now() - startTsRef.current);
			}
		};
	}, [liveThinking]);

	if (!trimmed) return null;

	const elapsedSecText = elapsedMs > 0 ? `${(elapsedMs / 1000).toFixed(1)}s` : "";
	const headerTitle = liveThinking
		? `正在整理分析思路${elapsedSecText ? `（${elapsedSecText}）` : "…"}`
		: elapsedSecText
			? `分析过程 · ${elapsedSecText}（约 ${trimmed.length} 字）`
			: `分析过程（约 ${trimmed.length} 字）`;

	return (
		<div data-testid="agent-reasoning-trace" className="my-1.5 overflow-hidden rounded-[5px] border border-rule-soft bg-surface/70 text-table">
			<button
				type="button"
				aria-expanded={isOpen}
				onClick={() => setManualOpen(!isOpen)}
				className="flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-quiet transition-colors hover:bg-raised/40 hover:text-ink"
			>
				<span className="flex min-w-0 items-center gap-1.5">
					<ChevronRight
						className={`size-3 shrink-0 transition-transform duration-[var(--dur-fast)] ${isOpen ? "rotate-90" : ""}`}
						aria-hidden="true"
					/>
					{liveThinking ? (
						<Loader2 className="size-3 shrink-0 animate-spin text-primary" aria-hidden="true" />
					) : (
						<ListChecks className="size-3 shrink-0 text-quiet" aria-hidden="true" />
					)}
					<span className="truncate font-medium">{headerTitle}</span>
				</span>
				<span className="shrink-0 text-table text-faint">{isOpen ? "收起" : "展开"}</span>
			</button>
			{isOpen ? (
				<div className="max-h-[240px] overflow-y-auto border-t border-rule-soft px-3 py-2 text-table leading-relaxed text-quiet">
					{streaming ? (
						<Streamdown
							content={trimmed}
							granularity="word"
							remend={STREAM_REMEND_OPTIONS}
							remarkPlugins={REASONING_REMARK_PLUGINS}
							smoothing="realtime"
						/>
					) : (
						<CachedMarkdown remarkPlugins={REASONING_REMARK_PLUGINS}>{trimmed}</CachedMarkdown>
					)}
				</div>
			) : null}
		</div>
	);
}
