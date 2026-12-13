import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, X } from "lucide-react";
import { AnimatePresence, LayoutGroup, m } from "motion/react";
import { useEffect, useId, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode, type RefObject } from "react";
import { useToasts } from "../data/store";
import { cx } from "../lib/format";
import { readReducedMotion, SPRING_PRESS, SPRING_SHEET, SPRING_TAB, T_EXIT } from "../lib/motion";

export function Button({
	children,
	variant = "ghost",
	size = "md",
	icon,
	onClick,
	disabled,
	title,
	className,
	type = "button",
}: {
	children?: ReactNode;
	variant?: "primary" | "ghost" | "outline" | "danger" | "quiet";
	size?: "sm" | "md";
	icon?: ReactNode;
	onClick?: () => void;
	disabled?: boolean;
	title?: string;
	className?: string;
	type?: "button" | "submit";
}) {
	const styles: Record<string, string> = {
		primary: "bg-primary text-primary-ink enabled:hover:bg-primary/90 border border-transparent",
		ghost: "text-muted enabled:hover:text-ink enabled:hover:bg-raised border border-transparent",
		outline: "text-ink bg-panel border border-rule enabled:hover:border-quiet enabled:hover:bg-raised/60",
		danger: "text-negative bg-panel border border-negative/40 enabled:hover:bg-negative-soft",
		quiet: "text-quiet enabled:hover:text-ink enabled:hover:bg-raised/60 border border-transparent",
	};
	return (
		<button
			type={type}
			title={title}
			disabled={disabled}
			onClick={onClick}
			className={cx(
				"inline-flex items-center justify-center gap-1.5 rounded-[5px] font-medium whitespace-nowrap transition-[color,background-color,border-color,opacity,transform] duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] enabled:active:scale-[0.98] motion-reduce:enabled:active:scale-100",
				size === "sm" ? "min-h-8 px-2.5 py-1 text-sm" : "min-h-9 px-3.5 py-1.5 text-sm",
				styles[variant],
				disabled && "cursor-not-allowed opacity-55",
				className,
			)}
		>
			{icon}
			{children}
		</button>
	);
}

export function Card({
	children,
	className = "",
	pad = true,
	flat = false,
}: {
	children: ReactNode;
	className?: string;
	pad?: boolean;
	flat?: boolean;
}) {
	return (
		<div
			className={cx(
				flat ? "border-y border-rule bg-transparent" : "rounded-[6px] border border-rule bg-panel",
				pad && "p-5",
				className,
			)}
		>
			{children}
		</div>
	);
}

export function SectionTitle({
	children,
	aside,
	as = "h2",
	className = "",
}: {
	children: ReactNode;
	aside?: ReactNode;
	as?: "h2" | "h3";
	className?: string;
}) {
	const Tag = as;
	return (
		<div className={cx("flex items-center justify-between gap-4", className)}>
			<Tag className="m-0 flex items-center gap-2 text-heading leading-snug font-semibold tracking-[-0.015em] text-ink">
				{children}
			</Tag>
			{aside}
		</div>
	);
}

export function Pill({
	tone = "neutral",
	children,
}: {
	tone?: "ok" | "warn" | "bad" | "neutral" | "muted";
	children: ReactNode;
}) {
	const map = {
		ok: "border-positive/25 bg-positive-soft text-positive",
		warn: "border-warn/25 bg-warn-soft text-warn",
		bad: "border-negative/25 bg-negative-soft text-negative",
		neutral: "border-rule bg-raised/70 text-muted",
		muted: "border-transparent bg-transparent text-quiet px-0",
	};
	return (
		<span
			className={cx(
				"tnum inline-flex min-h-5 items-center rounded-[3px] border px-1.5 py-0.5 text-table leading-none font-medium whitespace-nowrap",
				map[tone],
			)}
		>
			{children}
		</span>
	);
}

export function Delta({ value, good, money }: { value: number; good?: boolean; money?: boolean }) {
	const tone = good === undefined ? "text-muted" : good ? "text-positive" : "text-negative";
	const sign = value > 0 ? "+" : value < 0 ? "−" : "";
	return (
		<span className={cx("num", tone)}>
			{sign}
			{money ? "¥" : ""}
			{Math.abs(value).toFixed(money ? 2 : 1)}
			{money ? "" : "%"}
		</span>
	);
}

export function Kpi({
	label,
	value,
	unit,
	note,
	tone = "ink",
	onClick,
	active,
	size = "md",
}: {
	label: string;
	value: ReactNode;
	unit?: string;
	note?: ReactNode;
	tone?: "ink" | "primary" | "bad" | "warn" | "positive";
	onClick?: () => void;
	active?: boolean;
	size?: "md" | "lg";
}) {
	const toneClass = {
		ink: "",
		primary: "text-primary",
		positive: "text-positive",
		bad: "text-negative",
		warn: "text-warn",
	}[tone];
	const inner = (
		<>
			<div className="text-sm text-quiet">{label}</div>
			<div className="mt-1.5 flex flex-wrap items-baseline gap-x-1 gap-y-0.5">
				<span
					className={cx(
						size === "lg"
							? "tnum font-sans text-[1.125rem] leading-[1.25] font-semibold tracking-[-0.025em] @[480px]:text-[1.5rem] @[1080px]:text-[1.875rem]"
							: "tnum font-sans text-[1.125rem] leading-[1.25] font-semibold tracking-[-0.02em] @[480px]:text-[1.25rem]",
						toneClass,
					)}
				>
					{value}
				</span>
				{unit ? <span className="text-sm text-quiet">{unit}</span> : null}
			</div>
			{note ? <div className="mt-1.5 text-sm leading-snug text-quiet">{note}</div> : null}
		</>
	);
	if (onClick) {
		return (
			<button
				type="button"
				onClick={onClick}
				className={cx(
					"min-w-0 rounded-[4px] py-1 text-left transition-[background-color,transform] duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] hover:bg-raised/60 active:scale-[0.985] motion-reduce:active:scale-100 @[820px]:px-4 @[820px]:first:pl-0 @[820px]:last:pr-0 @[1080px]:px-5",
					active && "bg-selected",
				)}
			>
				{inner}
			</button>
		);
	}
	return <div className="min-w-0 text-left @[820px]:px-4 @[820px]:first:pl-0 @[820px]:last:pr-0 @[1080px]:px-5">{inner}</div>;
}

export function KpiRow({ children, className = "" }: { children: ReactNode; className?: string }) {
	return (
		<div className={cx("@container w-full", className)}>
			<div className="grid grid-cols-1 gap-x-5 gap-y-4 @[340px]:grid-cols-2 @[480px]:grid-cols-3 @[680px]:flex @[680px]:flex-wrap @[680px]:items-stretch @[680px]:gap-x-7 @[680px]:gap-y-4 @[820px]:flex-nowrap @[820px]:gap-0 @[820px]:divide-x @[820px]:divide-rule">
				{children}
			</div>
		</div>
	);
}

export function Field({
	label,
	hint,
	error,
	children,
	className = "",
}: {
	label?: string;
	hint?: string;
	error?: string;
	children: ReactNode;
	className?: string;
}) {
	return (
		<label className={cx("wb-field flex flex-col gap-1", className)}>
			{label ? <span className="text-sm font-medium text-muted">{label}</span> : null}
			{hint ? <span className="text-sm text-quiet">{hint}</span> : null}
			{children}
			{error ? <span className="wb-field-error">{error}</span> : null}
		</label>
	);
}

const control =
	"min-h-9 rounded-[5px] border border-rule bg-panel px-2.5 py-1.5 text-sm text-ink outline-none transition-[border-color,background-color] duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] hover:border-quiet focus:border-primary";

export function Input({
	id,
	name,
	value,
	onChange,
	placeholder,
	className = "",
	type = "text",
	ariaLabel,
	ariaDescribedBy,
	ariaInvalid,
	inputMode,
	autoComplete,
	required,
	minLength,
	maxLength,
	pattern,
	disabled,
	readOnly,
}: {
	id?: string;
	name?: string;
	value: string | number;
	onChange: (v: string) => void;
	placeholder?: string;
	className?: string;
	type?: string;
	ariaLabel?: string;
	ariaDescribedBy?: string;
	ariaInvalid?: boolean;
	inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"];
	autoComplete?: string;
	required?: boolean;
	minLength?: number;
	maxLength?: number;
	pattern?: string;
	disabled?: boolean;
	readOnly?: boolean;
}) {
	return (
		<input
			id={id}
			name={name}
			type={type}
			value={value}
			placeholder={placeholder}
			aria-label={ariaLabel}
			aria-describedby={ariaDescribedBy}
			aria-invalid={ariaInvalid}
			inputMode={inputMode}
			autoComplete={autoComplete}
			required={required}
			minLength={minLength}
			maxLength={maxLength}
			pattern={pattern}
			disabled={disabled}
			readOnly={readOnly}
			onChange={(e) => onChange(e.target.value)}
			className={cx(control, "w-full", className)}
		/>
	);
}

const SELECT_WRAPPER_TOKEN_RE = /^(?:[a-z0-9-]+:)*(?:w-|min-w-|max-w-|flex-|grow|shrink|basis-|self-)/;

export function Select({
	value,
	onChange,
	options,
	className = "",
	wide,
	ariaLabel,
}: {
	value: string;
	onChange: (v: string) => void;
	options: Array<{ value: string; label: string }>;
	className?: string;
	wide?: boolean;
	ariaLabel?: string;
}) {
	const tokens = className.trim() ? className.trim().split(/\s+/) : [];
	const wrapperClasses = tokens.filter((t) => SELECT_WRAPPER_TOKEN_RE.test(t));
	const selectClasses = tokens.filter((t) => !SELECT_WRAPPER_TOKEN_RE.test(t));
	const hasBaseWidthOrMinW = tokens.some((t) => /^(?:w-|min-w-|max-w-)/.test(t));

	return (
		<span
			className={cx(
				"relative inline-flex items-center",
				!hasBaseWidthOrMinW && (wide ? "min-w-[132px]" : "min-w-[92px]"),
				wrapperClasses.join(" "),
			)}
		>
			<select
				aria-label={ariaLabel}
				value={value}
				onChange={(e) => onChange(e.target.value)}
				className={cx(
					control,
					"w-full min-w-0 appearance-none pr-7",
					selectClasses.join(" "),
				)}
			>
				{options.map((o) => (
					<option key={o.value} value={o.value}>
						{o.label}
					</option>
				))}
			</select>
			<ChevronDown className="pointer-events-none absolute right-2 size-3.5 text-quiet" aria-hidden="true" />
		</span>
	);
}

export function Segmented({
	value,
	onChange,
	options,
	ariaLabel = "切换视图",
}: {
	value: string;
	onChange: (v: string) => void;
	options: Array<{ value: string; label: string }>;
	ariaLabel?: string;
}) {
	const groupId = useId();
	const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);
	const onKeyDown = (idx: number, e: React.KeyboardEvent<HTMLButtonElement>) => {
		if (options.length === 0) return;
		let nextIdx: number | null = null;
		if (e.key === "ArrowRight") nextIdx = (idx + 1) % options.length;
		else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + options.length) % options.length;
		else if (e.key === "Home") nextIdx = 0;
		else if (e.key === "End") nextIdx = options.length - 1;
		if (nextIdx !== null) {
			e.preventDefault();
			onChange(options[nextIdx].value);
			btnRefs.current[nextIdx]?.focus();
		}
	};
	return (
		<LayoutGroup id={`seg-${groupId}`}>
			<div role="group" aria-label={ariaLabel} className="inline-flex flex-wrap items-center gap-0.5 rounded-[5px] border border-rule bg-raised/70 p-0.5">
				{options.map((o, idx) => {
					const active = value === o.value;
					return (
						<button
							key={o.value}
							ref={(el) => {
								btnRefs.current[idx] = el;
							}}
							type="button"
							aria-pressed={active}
							onClick={() => onChange(o.value)}
							onKeyDown={(e) => onKeyDown(idx, e)}
							className={cx(
								"relative min-h-8 rounded-[4px] px-3 py-1 text-sm whitespace-nowrap transition-colors duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] active:scale-[0.98] motion-reduce:active:scale-100",
								active ? "font-semibold text-ink" : "text-muted hover:text-ink",
							)}
						>
							{active ? (
								<m.span
									layoutId={`seg-bg-${groupId}`}
									transition={SPRING_TAB}
									aria-hidden="true"
									className="pointer-events-none absolute inset-0 rounded-[4px] border border-rule/80 bg-panel shadow-[0_1px_2px_color-mix(in_oklab,var(--color-ink)_6%,transparent)]"
								/>
							) : null}
							<span className="relative z-10">{o.label}</span>
						</button>
					);
				})}
			</div>
		</LayoutGroup>
	);
}

export function Checkbox({
	checked,
	onChange,
	label,
}: {
	checked: boolean;
	onChange: (v: boolean) => void;
	label?: ReactNode;
}) {
	return (
		<label className="relative inline-flex min-h-6 cursor-pointer items-center gap-2 select-none">
			<input
				type="checkbox"
				checked={checked}
				onChange={(e) => onChange(e.target.checked)}
				className="peer sr-only"
			/>
			<span
				aria-hidden="true"
				className={cx(
					"grid size-4 shrink-0 place-items-center rounded-[3px] border transition-[border-color,background-color,transform] duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] active:scale-[0.92] motion-reduce:active:scale-100 peer-focus-visible:outline-2 peer-focus-visible:outline-primary peer-focus-visible:outline-offset-2",
					checked ? "border-primary bg-primary text-primary-ink" : "border-quiet/70 bg-panel hover:border-ink",
				)}
			>
				<AnimatePresence initial={false}>
					{checked ? (
						<m.svg
							key="check"
							initial={{ scale: 0.55, opacity: 0 }}
							animate={{ scale: 1, opacity: 1 }}
							exit={{ scale: 0.55, opacity: 0 }}
							transition={SPRING_PRESS}
							viewBox="0 0 10 10"
							className="size-2.5"
							fill="none"
							stroke="currentColor"
							strokeWidth="1.8"
						>
							<path d="M1.5 5.2 4 7.6 8.6 2.4" strokeLinecap="round" strokeLinejoin="round" />
						</m.svg>
					) : null}
				</AnimatePresence>
			</span>
			{label ? <span className="text-sm text-muted">{label}</span> : null}
		</label>
	);
}

export function Track({ ratio, tone = "primary" }: { ratio: number; tone?: "primary" | "warn" | "muted" }) {
	const w = Math.min(1, Math.max(0.02, ratio));
	const color = tone === "primary" ? "bg-positive" : tone === "warn" ? "bg-warn" : "bg-quiet";
	return (
		<div className="h-[3px] w-full overflow-hidden rounded-[2px] bg-rule-soft">
			<div
				className={cx("h-full w-full origin-left rounded-[2px] transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out-expo)] motion-reduce:transition-none", color)}
				style={{ transform: `scaleX(${w})` }}
			/>
		</div>
	);
}

export function useDialogController(
	dialogRef: RefObject<HTMLDialogElement | null>,
	open: boolean,
	onClose: () => void,
	preventClose = false,
) {
	const onCloseRef = useRef(onClose);
	const preventCloseRef = useRef(preventClose);
	const previousFocusRef = useRef<HTMLElement | null>(null);
	const [rendered, setRendered] = useState(open);

	useEffect(() => {
		onCloseRef.current = onClose;
	}, [onClose]);

	useEffect(() => {
		preventCloseRef.current = preventClose;
	}, [preventClose]);

	if (open && !rendered) {
		setRendered(true);
	}

	useEffect(() => {
		const el = dialogRef.current;
		if (!el) return;

		if (open) {
			if (!el.open) {
				previousFocusRef.current =
					document.activeElement instanceof HTMLElement ? document.activeElement : null;
				try {
					el.showModal();
				} catch {
					/* ignore invalid state */
				}
			}
			return;
		}

		if (el.open) {
			el.close();
		}
		if (!rendered) return;

		let done = false;
		const finish = () => {
			if (done) return;
			done = true;
			setRendered(false);
		};
		const onTransitionEnd = (e: TransitionEvent) => {
			if (e.target === el) finish();
		};
		el.addEventListener("transitionend", onTransitionEnd);
		const timer = window.setTimeout(finish, readReducedMotion() ? 85 : 180);
		return () => {
			done = true;
			el.removeEventListener("transitionend", onTransitionEnd);
			window.clearTimeout(timer);
		};
	}, [dialogRef, open, rendered]);

	useEffect(() => {
		const el = dialogRef.current;
		if (!el) return;
		const handleClose = () => {
			onCloseRef.current();
			const prev = previousFocusRef.current;
			previousFocusRef.current = null;
			if (prev && prev.isConnected && prev !== document.body) {
				window.requestAnimationFrame(() => {
					if (prev.isConnected) prev.focus({ preventScroll: true });
				});
			}
		};
		const handleCancel = (e: Event) => {
			if (preventCloseRef.current) e.preventDefault();
		};
		el.addEventListener("close", handleClose);
		el.addEventListener("cancel", handleCancel);

		let cleanupOutside: (() => void) | undefined;
		if (!("closedBy" in HTMLDialogElement.prototype)) {
			const outside = (e: PointerEvent) => {
				const r = el.getBoundingClientRect();
				return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
			};
			let pressedOutside = false;
			const onDown = (e: PointerEvent) => {
				pressedOutside = outside(e);
			};
			const onUp = (e: PointerEvent) => {
				if (!preventCloseRef.current && pressedOutside && outside(e) && el.open) el.close();
			};
			el.addEventListener("pointerdown", onDown);
			el.addEventListener("pointerup", onUp);
			cleanupOutside = () => {
				el.removeEventListener("pointerdown", onDown);
				el.removeEventListener("pointerup", onUp);
			};
		}

		return () => {
			el.removeEventListener("close", handleClose);
			el.removeEventListener("cancel", handleCancel);
			cleanupOutside?.();
		};
	}, [dialogRef]);

	return rendered;
}

export function SortHeader({
	label,
	active = false,
	dir = "desc",
	onClick,
	align = "right",
	title,
	tooltip,
	className = "",
	as = "th",
}: {
	label: ReactNode;
	active?: boolean;
	dir?: "asc" | "desc";
	onClick: () => void;
	align?: "left" | "center" | "right";
	title?: string;
	tooltip?: string;
	className?: string;
	as?: "th" | "button";
}) {
	const resolvedTitle = title ?? tooltip;
	const tokens = className.trim() ? className.trim().split(/\s+/) : [];
	const hasBasePx = tokens.some((t) => /^(?:p|px)-/.test(t));
	const hasBasePy = tokens.some((t) => /^(?:p|py)-/.test(t));
	const buttonEl = (
		<button
			type="button"
			title={as === "button" ? resolvedTitle : undefined}
			onClick={onClick}
			className={cx(
				"group inline-flex min-h-6 items-center gap-1 whitespace-nowrap transition-colors duration-[var(--dur-fast)] hover:text-ink",
				align === "left" ? "justify-start text-left" : align === "center" ? "justify-center text-center" : "justify-end text-right",
				active ? "font-semibold text-primary" : "text-quiet",
				as === "button" && className,
			)}
		>
			<span>{label}</span>
			{active ? (
				dir === "asc" ? (
					<ArrowUp className="size-3 shrink-0 text-primary" aria-hidden="true" />
				) : (
					<ArrowDown className="size-3 shrink-0 text-primary" aria-hidden="true" />
				)
			) : (
				<ArrowUpDown
					className="size-3 shrink-0 text-quiet/85 transition-opacity group-hover:text-ink"
					aria-hidden="true"
				/>
			)}
		</button>
	);
	if (as === "button") return buttonEl;
	return (
		<th
			scope="col"
			aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}
			title={resolvedTitle}
			className={cx(
				!hasBasePx && "px-2",
				!hasBasePy && "py-2.5",
				"font-medium whitespace-nowrap",
				align === "left" ? "text-left" : align === "center" ? "text-center" : "text-right",
				className,
			)}
		>
			{buttonEl}
		</th>
	);
}

export function Modal({
	open,
	onClose,
	title,
	children,
	footer,
	width = 520,
	preventClose = false,
}: {
	open: boolean;
	onClose: () => void;
	title: string;
	children: ReactNode;
	footer?: ReactNode;
	width?: number;
	preventClose?: boolean;
}) {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const titleId = useId();
	const rendered = useDialogController(dialogRef, open, onClose, preventClose);

	return (
		<dialog
			ref={dialogRef}
			{...({ closedby: preventClose ? "none" : "any" } as Record<string, string>)}
			aria-labelledby={titleId}
			style={{ "--modal-w": `${width}px` } as CSSProperties}
			className="wb-dialog m-auto w-[min(92vw,var(--modal-w))] overflow-hidden rounded-[8px] border border-rule bg-panel p-0 text-ink shadow-[0_24px_72px_color-mix(in_oklab,var(--color-ink)_22%,transparent)]"
		>
			{rendered ? (
				<div className="flex flex-col">
					<div className="flex items-center justify-between gap-3 border-b border-rule px-5 py-3.5">
						<h2 id={titleId} className="m-0 text-heading font-semibold text-ink">
							{title}
						</h2>
						<button
							type="button"
							aria-label="关闭"
							onClick={onClose}
							className="inline-flex min-h-7 min-w-7 items-center justify-center rounded-[5px] text-quiet transition-[color,background-color,transform] duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] hover:bg-raised hover:text-ink active:scale-[0.92] motion-reduce:active:scale-100"
						>
							<X className="size-4" strokeWidth={1.7} />
						</button>
					</div>
					<div className="max-h-[min(82vh,760px)] overflow-auto px-5 py-4">{children}</div>
					{footer ? <div className="flex items-center justify-end gap-2 border-t border-rule px-5 py-3">{footer}</div> : null}
				</div>
			) : null}
		</dialog>
	);
}

export function Drawer({
	open,
	onClose,
	title,
	subtitle,
	children,
	footer,
	scrollResetKey,
}: {
	open: boolean;
	onClose: () => void;
	title: string;
	subtitle?: ReactNode;
	children: ReactNode;
	footer?: ReactNode;
	scrollResetKey?: string | number | null;
}) {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const bodyRef = useRef<HTMLDivElement>(null);
	const titleId = useId();
	const rendered = useDialogController(dialogRef, open, onClose);

	useEffect(() => {
		if (scrollResetKey != null) {
			bodyRef.current?.scrollTo({ top: 0 });
		}
	}, [scrollResetKey]);

	return (
		<dialog
			ref={dialogRef}
			{...({ closedby: "any" } as Record<string, string>)}
			aria-labelledby={titleId}
			className="wb-drawer m-0 ml-auto h-dvh w-full max-w-[496px] overflow-hidden border-y-0 border-r-0 border-l border-rule bg-panel p-0 text-ink shadow-[-16px_0_48px_color-mix(in_oklab,var(--color-ink)_16%,transparent)]"
		>
			{rendered ? (
				<div className="flex h-full flex-col">
					<div className="flex items-start justify-between gap-4 border-b border-rule px-5 py-4">
						<div className="min-w-0">
							<h2 id={titleId} className="m-0 truncate text-heading font-semibold text-ink">
								{title}
							</h2>
							{subtitle ? <div className="mt-1 text-sm text-quiet">{subtitle}</div> : null}
						</div>
						<button
							type="button"
							aria-label="关闭"
							onClick={onClose}
							className="inline-flex min-h-7 min-w-7 shrink-0 items-center justify-center rounded-[5px] text-quiet transition-[color,background-color,transform] duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] hover:bg-raised hover:text-ink active:scale-[0.92] motion-reduce:active:scale-100"
						>
							<X className="size-4" strokeWidth={1.7} />
						</button>
					</div>
					<div ref={bodyRef} className="flex-1 overflow-auto px-5 py-4">{children}</div>
					{footer ? <div className="border-t border-rule px-5 py-3">{footer}</div> : null}
				</div>
			) : null}
		</dialog>
	);
}

export function Empty({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
	return (
		<div className="flex flex-col items-center justify-center gap-2 py-14 text-center">
			<div className="text-body font-medium text-muted">{title}</div>
			{hint ? <div className="max-w-[380px] text-sm leading-6 text-quiet">{hint}</div> : null}
			{action ? <div className="mt-2">{action}</div> : null}
		</div>
	);
}

export function Toasts() {
	const toasts = useToasts();
	const ref = useRef<HTMLDivElement>(null);
	const countRef = useRef(toasts.length);

	useEffect(() => {
		countRef.current = toasts.length;
		const el = ref.current;
		if (!el || !("showPopover" in el)) return;
		try {
			if (toasts.length > 0 && !el.matches(":popover-open")) el.showPopover();
		} catch {
			/* ignore popover errors */
		}
	}, [toasts.length]);

	const handleExitComplete = () => {
		const el = ref.current;
		if (!el || !("hidePopover" in el) || countRef.current > 0) return;
		try {
			if (el.matches(":popover-open")) el.hidePopover();
		} catch {
			/* ignore popover errors */
		}
	};

	return (
		<div
			ref={ref}
			popover="manual"
			role="region"
			aria-label="系统通知"
			className="pointer-events-none fixed top-auto right-5 bottom-5 left-auto z-[60] m-0 flex max-w-[calc(100vw-2.5rem)] flex-col gap-2 border-0 bg-transparent p-0"
		>
			<div aria-live="polite" aria-atomic="true" className="flex flex-col gap-2">
				<AnimatePresence mode="popLayout" initial={false} onExitComplete={handleExitComplete}>
					{toasts.map((t) => (
						<m.div
							key={t.id}
							layout="position"
							initial={{ opacity: 0, y: 12, scale: 0.96 }}
							animate={{ opacity: 1, y: 0, scale: 1 }}
							exit={{ opacity: 0, x: 24, scale: 0.96, transition: T_EXIT }}
							transition={SPRING_SHEET}
							className={cx(
								"max-w-[420px] rounded-[5px] border border-rule border-l-[3px] bg-panel px-3.5 py-2 text-sm text-ink shadow-[0_12px_32px_color-mix(in_oklab,var(--color-ink)_14%,transparent)]",
								t.tone === "ok" ? "border-l-positive" : "border-l-warn",
							)}
						>
							{t.text}
						</m.div>
					))}
				</AnimatePresence>
			</div>
		</div>
	);
}
