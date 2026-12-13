import { AnimatePresence, domMax, LazyMotion, LayoutGroup, m, MotionConfig } from "motion/react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cx, num } from "../lib/format";
import { SPRING_TAB, T_EXIT, T_FAST, usePrefersReducedMotion } from "../lib/motion";

export function MotionRoot({ children }: { children: ReactNode }) {
	return (
		<MotionConfig reducedMotion="user">
			<LazyMotion features={domMax} strict>
				{children}
			</LazyMotion>
		</MotionConfig>
	);
}

export function TabPanel({ children, className }: { children: ReactNode; className?: string }) {
	return (
		<m.div
			initial={{ opacity: 0.92, y: 2 }}
			animate={{ opacity: 1, y: 0 }}
			transition={T_FAST}
			className={className}
		>
			{children}
		</m.div>
	);
}

export interface UnderlineTabItem<T extends string> {
	key: T;
	label: string;
	count?: number;
}

export function UnderlineTabs<T extends string>({
	items,
	value,
	onChange,
	ariaLabel,
	layoutId,
	className,
}: {
	items: Array<UnderlineTabItem<T>>;
	value: T;
	onChange: (next: T) => void;
	ariaLabel: string;
	layoutId?: string;
	className?: string;
}) {
	const fallbackId = useId();
	const indicatorId = layoutId ?? `underline-tab-${fallbackId}`;
	const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

	return (
		<LayoutGroup id={indicatorId}>
			<div
				role="tablist"
				aria-label={ariaLabel}
				className={cx("wb-scroll-fade-x flex flex-nowrap items-center gap-1 overflow-x-auto overflow-y-hidden", className)}
			>
				{items.map((item, idx) => {
					const active = value === item.key;
					return (
						<button
							key={item.key}
							ref={(el) => {
								tabRefs.current[idx] = el;
							}}
							type="button"
							role="tab"
							aria-selected={active}
							onClick={() => onChange(item.key)}
							onKeyDown={(e) => {
								let nextIdx = -1;
								if (e.key === "ArrowRight") nextIdx = (idx + 1) % items.length;
								else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + items.length) % items.length;
								else if (e.key === "Home") nextIdx = 0;
								else if (e.key === "End") nextIdx = items.length - 1;
								if (nextIdx >= 0 && items[nextIdx]) {
									e.preventDefault();
									onChange(items[nextIdx].key);
									tabRefs.current[nextIdx]?.focus();
								}
							}}
							className={cx(
								"relative flex min-h-10 shrink-0 items-center gap-1.5 px-2.5 text-sm whitespace-nowrap transition-colors duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] active:scale-[0.98] motion-reduce:active:scale-100 sm:px-3.5",
								active ? "font-semibold text-ink" : "text-muted hover:text-ink",
							)}
						>
							<span>{item.label}</span>
							{item.count !== undefined ? <span className="tnum text-sm text-quiet">{num(item.count)}</span> : null}
							{active ? (
								<m.span
									layoutId={indicatorId}
									transition={SPRING_TAB}
									aria-hidden="true"
									className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] border-b-2 border-primary bg-primary"
								/>
							) : null}
						</button>
					);
				})}
			</div>
		</LayoutGroup>
	);
}

export function Collapsible({
	open,
	children,
	className,
}: {
	open: boolean;
	children: ReactNode;
	className?: string;
}) {
	return (
		<div
			aria-hidden={!open}
			className={cx(
				"grid transition-[grid-template-rows,opacity] duration-[var(--dur-normal)] ease-[var(--ease-out-expo)] motion-reduce:transition-none",
				open ? "grid-rows-[1fr] opacity-100" : "pointer-events-none grid-rows-[0fr] opacity-0",
				className,
			)}
		>
			<div inert={!open} className="min-h-0 overflow-hidden">
				{children}
			</div>
		</div>
	);
}

export function Skeleton({ className }: { className?: string }) {
	return <div aria-hidden="true" className={cx("wb-shimmer rounded-[4px] bg-raised/70", className)} />;
}

const WIDTH_PRESETS = ["w-2/5", "w-1/4", "w-1/5", "w-1/6", "w-1/3", "w-1/4"] as const;

export function TableSkeleton({
	rows = 6,
	cols = 5,
	className,
}: {
	rows?: number;
	cols?: number;
	className?: string;
}) {
	const safeCols = Math.max(2, Math.min(8, cols));
	return (
		<div aria-busy="true" aria-label="正在加载数据" className={cx("divide-y divide-rule-soft", className)}>
			{Array.from({ length: rows }, (_, rIdx) => (
				<div key={rIdx} className="flex items-center gap-3 px-4 py-3">
					{Array.from({ length: safeCols }, (__, cIdx) => (
						<Skeleton
							key={cIdx}
							className={cx("h-3.5", WIDTH_PRESETS[(rIdx + cIdx) % WIDTH_PRESETS.length], cIdx > 0 && "ml-auto")}
						/>
					))}
				</div>
			))}
		</div>
	);
}

export function CardListSkeleton({ count = 4, className }: { count?: number; className?: string }) {
	return (
		<div aria-busy="true" aria-label="正在加载记录" className={cx("flex flex-col gap-3", className)}>
			{Array.from({ length: count }, (_, idx) => (
				<div key={idx} className="rounded-[6px] border border-rule-soft px-3.5 py-2.5">
					<div className="flex items-center justify-between gap-2">
						<Skeleton className="h-3 w-24" />
						<Skeleton className="h-4 w-12" />
					</div>
					<Skeleton className="mt-2.5 h-4 w-3/4" />
					<Skeleton className="mt-2 h-3 w-1/3" />
				</div>
			))}
		</div>
	);
}

export function TopLoadingBar({ active, className }: { active: boolean; className?: string }) {
	const [visible, setVisible] = useState(false);
	const shownAtRef = useRef(0);

	useEffect(() => {
		if (active) {
			const t = window.setTimeout(() => {
				shownAtRef.current = Date.now();
				setVisible(true);
			}, 120);
			return () => window.clearTimeout(t);
		}
		if (!visible) return;
		const remain = Math.max(0, 240 - (Date.now() - shownAtRef.current));
		const t = window.setTimeout(() => setVisible(false), remain);
		return () => window.clearTimeout(t);
	}, [active, visible]);

	return (
		<AnimatePresence initial={false}>
			{visible ? (
				<m.div
					key="top-loading-bar"
					aria-hidden="true"
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					exit={{ opacity: 0 }}
					transition={T_EXIT}
					className={cx("wb-indeterminate pointer-events-none h-[2px] w-full", className)}
				/>
			) : null}
		</AnimatePresence>
	);
}

export function AnimatedNumber({
	value,
	format,
	className,
}: {
	value: number;
	format: (v: number) => string;
	className?: string;
}) {
	const reducedMotion = usePrefersReducedMotion();
	const [displayed, setDisplayed] = useState(value);
	const displayedRef = useRef(value);

	useEffect(() => {
		if (reducedMotion || !Number.isFinite(value) || !Number.isFinite(displayedRef.current)) {
			displayedRef.current = value;
			setDisplayed(value);
			return;
		}
		const from = displayedRef.current;
		if (Object.is(from, value)) return;

		const start = performance.now();
		const duration = 200;
		let rafId = 0;

		const tick = (now: number) => {
			const t = Math.min(1, (now - start) / duration);
			const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
			const next = from + (value - from) * eased;
			displayedRef.current = next;
			setDisplayed(next);
			if (t < 1) {
				rafId = window.requestAnimationFrame(tick);
			}
		};

		rafId = window.requestAnimationFrame(tick);
		return () => window.cancelAnimationFrame(rafId);
	}, [value, reducedMotion]);

	return <span className={className}>{format(displayed)}</span>;
}
