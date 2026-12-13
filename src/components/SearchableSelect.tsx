import { ChevronDown, Search, X } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cx } from "../lib/format";
import { T_FAST } from "../lib/motion";

export interface SearchableOption {
	value: string;
	label: string;
	sub?: string;
}

export function SearchableSelect({
	value,
	onChange,
	options,
	emptyLabel = "全部分组",
	placeholder = "搜索名称 / ID / 负责人",
	className,
}: {
	value: string;
	onChange: (v: string) => void;
	options: SearchableOption[];
	emptyLabel?: string;
	placeholder?: string;
	className?: string;
}) {
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const listboxId = useId();
	const rootRef = useRef<HTMLDivElement>(null);
	const inputRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		if (!open) return;
		const onDocClick = (e: MouseEvent) => {
			if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
				setOpen(false);
			}
		};
		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") setOpen(false);
		};
		document.addEventListener("mousedown", onDocClick);
		window.addEventListener("keydown", onKey);
		return () => {
			document.removeEventListener("mousedown", onDocClick);
			window.removeEventListener("keydown", onKey);
		};
	}, [open]);

	useEffect(() => {
		if (open) {
			setQuery("");
			window.setTimeout(() => inputRef.current?.focus(), 20);
		}
	}, [open]);

	const filtered = useMemo(() => {
		const needle = query.trim().toLowerCase();
		if (!needle) return options.slice(0, 80);
		return options
			.filter(
				(o) =>
					o.label.toLowerCase().includes(needle) ||
					o.value.toLowerCase().includes(needle) ||
					(o.sub?.toLowerCase().includes(needle) ?? false),
			)
			.slice(0, 80);
	}, [options, query]);

	const currentLabel = useMemo(() => {
		if (!value) return emptyLabel;
		return options.find((o) => o.value === value)?.label ?? value;
	}, [value, options, emptyLabel]);

	return (
		<div ref={rootRef} className={cx("relative", className)}>
			<div className="flex min-h-9 w-full items-center rounded-[5px] border border-rule bg-panel transition-[border-color,background-color] duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] hover:border-quiet/50 focus-within:border-primary/70">
				<button
					type="button"
					aria-haspopup="listbox"
					aria-expanded={open}
					aria-controls={open ? listboxId : undefined}
					onClick={() => setOpen((v) => !v)}
					className="flex min-h-9 min-w-0 flex-1 items-center gap-1.5 px-2.5 text-left text-sm outline-none"
				>
					<span className={cx("min-w-0 flex-1 truncate", value ? "text-ink" : "text-muted")}>{currentLabel}</span>
					{!value ? (
						<ChevronDown
							className={cx("size-3.5 shrink-0 text-quiet transition-transform duration-[var(--dur-fast)] ease-[var(--ease-out-expo)]", open && "rotate-180")}
							aria-hidden="true"
						/>
					) : null}
				</button>
				{value ? (
					<>
						<button
							type="button"
							title="清除筛选"
							aria-label="清除筛选"
							onClick={() => {
								onChange("");
								setOpen(false);
							}}
							className="inline-flex min-h-7 min-w-7 shrink-0 items-center justify-center rounded-[4px] text-quiet transition-colors duration-[var(--dur-fast)] hover:text-ink"
						>
							<X className="size-3" />
						</button>
						<button
							type="button"
							aria-label={open ? "收起选项" : "展开选项"}
							onClick={() => setOpen((v) => !v)}
							className="inline-flex min-h-7 min-w-6 shrink-0 items-center justify-center pr-1.5 text-quiet transition-colors duration-[var(--dur-fast)] hover:text-ink"
						>
							<ChevronDown
								className={cx("size-3.5 transition-transform duration-[var(--dur-fast)] ease-[var(--ease-out-expo)]", open && "rotate-180")}
								aria-hidden="true"
							/>
						</button>
					</>
				) : null}
			</div>

			<AnimatePresence>
				{open ? (
					<m.div
						key="searchable-dropdown"
						initial={{ opacity: 0, y: -4, scale: 0.98 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: -4, scale: 0.98 }}
						transition={T_FAST}
						style={{ transformOrigin: "top left" }}
						className="absolute top-full left-0 z-50 mt-1 w-[min(90vw,280px)] rounded-[6px] border border-rule bg-panel shadow-[0_14px_36px_color-mix(in_oklab,var(--color-ink)_16%,transparent)]"
					>
						<div className="flex items-center gap-2 border-b border-rule px-2.5 py-2">
							<Search className="size-3.5 shrink-0 text-quiet" aria-hidden="true" />
							<input
								ref={inputRef}
								aria-label={placeholder}
								value={query}
								onChange={(e) => setQuery(e.target.value)}
								onKeyDown={(e) => {
									if (e.nativeEvent.isComposing || e.keyCode === 229) return;
									if (e.key === "Escape") {
										e.stopPropagation();
										setOpen(false);
									}
								}}
								placeholder={placeholder}
								className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-faint"
							/>
							{query ? (
								<button type="button" aria-label="清空搜索" onClick={() => setQuery("")} className="text-quiet hover:text-ink">
									<X className="size-3" />
								</button>
							) : null}
						</div>
						<div id={listboxId} role="listbox" className="max-h-[260px] overflow-auto py-1">
							<button
								type="button"
								role="option"
								aria-selected={!value}
								onClick={() => {
									onChange("");
									setOpen(false);
								}}
								className={cx(
									"flex w-full items-center justify-between px-3 py-1.5 text-left text-sm transition-colors duration-[var(--dur-fast)] hover:bg-raised",
									!value ? "bg-raised/60 font-medium text-primary" : "text-muted",
								)}
							>
								<span>{emptyLabel}</span>
								<span className="tnum text-sm text-quiet">{options.length}</span>
							</button>
							{filtered.length === 0 ? (
								<div className="px-3 py-4 text-center text-sm text-quiet">无匹配选项</div>
							) : (
								filtered.map((o) => (
									<button
										key={o.value}
										type="button"
										role="option"
										aria-selected={value === o.value}
										onClick={() => {
											onChange(o.value);
											setOpen(false);
										}}
										className={cx(
											"flex w-full flex-col px-3 py-1.5 text-left transition-colors duration-[var(--dur-fast)] hover:bg-raised",
											value === o.value ? "bg-primary-soft/40 font-medium text-primary" : "text-ink",
										)}
									>
										<span className="truncate text-sm">{o.label}</span>
										{o.sub ? <span className="tnum truncate text-sm text-quiet">{o.sub}</span> : null}
									</button>
								))
							)}
						</div>
					</m.div>
				) : null}
			</AnimatePresence>
		</div>
	);
}
