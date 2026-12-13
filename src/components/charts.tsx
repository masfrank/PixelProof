import { useEffect, useRef, useState } from "react";
import {
	Bar,
	BarChart,
	CartesianGrid,
	Cell,
	ComposedChart,
	Line,
	ReferenceDot,
	ReferenceLine,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";
import { TERMINOLOGY } from "../config/brand";
import { cx, formatRatio, metricToneClass, money, num } from "../lib/format";

const axis = {
	fontSize: 12,
	fill: "var(--color-quiet)",
	fontFamily: "var(--font-sans)",
};

export const SERIES_COLORS = [
	"var(--color-series-1)",
	"var(--color-series-2)",
	"var(--color-series-3)",
	"var(--color-series-4)",
	"var(--color-series-5)",
] as const;

export interface MetricTrendPoint {
	date: string;
	fullDate?: string;
	primaryMetric: number;
	unitCost: number | null;
	outputCount?: number;
	target?: number;
}

interface CustomTooltipPayloadItem {
	value?: unknown;
	name?: string;
	color?: string;
	payload?: Record<string, unknown>;
}

function MetricTooltipContent({
	active,
	payload,
	target,
	showPrimary,
}: {
	active?: boolean;
	payload?: ReadonlyArray<CustomTooltipPayloadItem>;
	target?: number;
	showPrimary: boolean;
}) {
	if (!active || !payload?.length) return null;
	const pt = payload[0]?.payload as MetricTrendPoint | undefined;
	if (!pt) return null;
	const rowTarget = pt.target ?? target;
	const isZeroOutput = pt.primaryMetric > 0 && (pt.unitCost === null || pt.unitCost < 0);
	const ratioStr = !isZeroOutput && pt.unitCost != null ? formatRatio(pt.unitCost, rowTarget) : "";

	return (
		<div className="min-w-[164px] rounded-[6px] border border-rule bg-panel px-3 py-2 text-table text-ink shadow-[0_10px_28px_color-mix(in_oklab,var(--color-ink)_14%,transparent)]">
			<div className="mb-1.5 flex items-center justify-between gap-3 border-b border-rule-soft pb-1 text-xs">
				<span className="font-medium text-ink">{pt.fullDate || pt.date}</span>
				{isZeroOutput ? <span className="font-medium text-negative">{TERMINOLOGY.zeroOutputLabel}</span> : null}
			</div>
			<div className="flex flex-col gap-1">
				{showPrimary ? (
					<div className="flex items-center justify-between gap-4">
						<span className="inline-flex items-center gap-1.5 text-quiet">
							<span aria-hidden="true" className="size-2 rounded-[1px] bg-chart-bar" />
							{TERMINOLOGY.primaryMetricLabel}
						</span>
						<span className="tnum font-medium text-ink">{money(pt.primaryMetric, 2)}</span>
					</div>
				) : null}
				{pt.outputCount !== undefined ? (
					<div className="flex items-center justify-between gap-4">
						<span className="text-quiet">{TERMINOLOGY.outputMetricLabel}</span>
						<span className="tnum text-ink">{num(pt.outputCount)}</span>
					</div>
				) : null}
				<div className="flex items-center justify-between gap-4">
					<span className="inline-flex items-center gap-1.5 text-quiet">
						<span aria-hidden="true" className="h-0.5 w-2.5 bg-primary" />
						{TERMINOLOGY.targetMetricLabel}
					</span>
					{isZeroOutput ? (
						<span className="font-semibold text-negative">{TERMINOLOGY.zeroOutputLabel}</span>
					) : pt.unitCost == null || !Number.isFinite(pt.unitCost) ? (
						<span className="tnum text-quiet">-</span>
					) : (
						<span className={cx("tnum font-medium", metricToneClass(pt.unitCost, rowTarget, "highlight-only"))}>
							{money(pt.unitCost, 2)}
						</span>
					)}
				</div>
				{ratioStr ? (
					<div className="flex items-center justify-between gap-4 border-t border-rule-soft pt-1 text-xs">
						<span className="text-quiet">阈值倍率</span>
						<span className="tnum font-medium text-muted">{ratioStr}</span>
					</div>
				) : null}
			</div>
		</div>
	);
}

export function MetricTrendChart({
	data,
	height = 200,
	target,
	showPrimary = true,
	showUnitCost = true,
	interactiveLegend = false,
	selectedDate,
	onSelectDate,
}: {
	data: MetricTrendPoint[];
	height?: number;
	target?: number;
	showPrimary?: boolean;
	showUnitCost?: boolean;
	interactiveLegend?: boolean;
	selectedDate?: string | null;
	onSelectDate?: (fullDate: string, point: MetricTrendPoint) => void;
}) {
	const [hidePrimary, setHidePrimary] = useState(false);
	const [hideUnitCost, setHideUnitCost] = useState(false);

	const effectiveShowPrimary = showPrimary && (!interactiveLegend || !hidePrimary);
	const effectiveShowUnit = showUnitCost && (!interactiveLegend || !hideUnitCost);

	const isValidUnit = (d?: { unitCost: number | null }) =>
		d !== undefined && d.unitCost !== null && d.unitCost !== undefined && Number.isFinite(d.unitCost) && d.unitCost >= 0;
	const hasIsolatedPoint = data.some(
		(d, i) => isValidUnit(d) && !isValidUnit(data[i - 1]) && !isValidUnit(data[i + 1]),
	);
	const showStaticDots = data.length <= 1 || hasIsolatedPoint;

	const maxValidUnit = Math.max(
		0,
		...data.map((d) => (d.unitCost != null && Number.isFinite(d.unitCost) && d.unitCost >= 0 ? d.unitCost : 0)),
	);
	const unitTargetMax = Math.max(maxValidUnit, effectiveShowUnit && target ? target : 0);
	const unitDomainMax: number | "auto" = unitTargetMax > 0 ? Math.ceil(unitTargetMax * 1.14) : "auto";
	const zeroOutputDates = effectiveShowUnit
		? data.filter((d) => d.primaryMetric > 0 && (d.unitCost === null || d.unitCost < 0))
		: [];

	const chartBody = (
		<div style={{ height }} className="w-full">
			<ResponsiveContainer width="100%" height="100%">
				<ComposedChart
					data={data}
					margin={{ top: 10, right: 10, bottom: 0, left: 0 }}
					className={onSelectDate ? "cursor-pointer" : undefined}
					onClick={(state) => {
						if (!onSelectDate || !state) return;
						const rawIdx = (state as { activeTooltipIndex?: unknown }).activeTooltipIndex;
						const idx = typeof rawIdx === "number" ? rawIdx : Number(rawIdx);
						const rawLabel = (state as { activeLabel?: unknown }).activeLabel;
						const pt =
							Number.isInteger(idx) && idx >= 0 && idx < data.length
								? data[idx]
								: rawLabel != null
									? data.find((d) => d.date === String(rawLabel) || d.fullDate === String(rawLabel))
									: undefined;
						if (pt) onSelectDate(pt.fullDate || pt.date, pt);
					}}
				>
					<CartesianGrid stroke="var(--color-rule-soft)" strokeDasharray="2 3" vertical={false} />
					<XAxis dataKey="date" tick={axis} tickLine={false} axisLine={{ stroke: "var(--color-rule)" }} dy={4} />
					<YAxis
						yAxisId="primary"
						tick={axis}
						tickLine={false}
						axisLine={false}
						width={46}
						domain={[0, (max: number) => (max > 0 ? Math.ceil(max * 1.1) : 100)]}
						tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 100) / 10}k` : String(v))}
					/>
					<YAxis
						yAxisId="unit"
						orientation="right"
						tick={axis}
						tickLine={false}
						axisLine={false}
						width={40}
						domain={[0, unitDomainMax]}
					/>
					<Tooltip
						cursor={{ fill: "color-mix(in oklab, var(--color-primary) 7%, transparent)" }}
						content={(props) => (
							<MetricTooltipContent
								active={props.active}
								payload={props.payload as ReadonlyArray<CustomTooltipPayloadItem> | undefined}
								target={target}
								showPrimary={effectiveShowPrimary}
							/>
						)}
					/>
					{effectiveShowPrimary ? (
						<Bar
							yAxisId="primary"
							dataKey="primaryMetric"
							fill="var(--color-chart-bar)"
							fillOpacity={0.92}
							radius={[2, 2, 0, 0]}
							barSize={20}
							isAnimationActive={false}
						>
							{selectedDate
								? data.map((d) => {
										const active = d.fullDate === selectedDate || d.date === selectedDate;
										return (
											<Cell
												key={d.fullDate || d.date}
												fill={active ? "var(--color-primary)" : "var(--color-chart-bar)"}
												fillOpacity={active ? 0.9 : 0.45}
											/>
										);
									})
								: null}
						</Bar>
					) : null}
					{effectiveShowUnit ? (
						<Line
							yAxisId="unit"
							type="linear"
							dataKey="unitCost"
							stroke="var(--color-primary)"
							strokeWidth={2}
							dot={
								showStaticDots
									? { r: 3.5, fill: "var(--color-primary)", stroke: "var(--color-panel)", strokeWidth: 1.5 }
									: selectedDate
										? (props: { cx?: number; cy?: number; index?: number; payload?: MetricTrendPoint }) => {
												const pt = props.payload;
												const active = pt && (pt.fullDate === selectedDate || pt.date === selectedDate);
												if (!active || props.cx == null || props.cy == null) return <g key={props.index} />;
												return (
													<circle
														key={props.index}
														cx={props.cx}
														cy={props.cy}
														r={4}
														fill="var(--color-primary)"
														stroke="var(--color-panel)"
														strokeWidth={1.5}
													/>
												);
											}
										: false
							}
							activeDot={{ r: 4, fill: "var(--color-primary)", stroke: "var(--color-panel)", strokeWidth: 1.5 }}
							isAnimationActive={false}
						/>
					) : null}
					{zeroOutputDates.map((d) => (
						<ReferenceDot
							key={`zero-${d.fullDate || d.date}`}
							yAxisId="unit"
							x={d.date}
							y={0}
							r={4}
							fill="var(--color-panel)"
							stroke="var(--color-negative)"
							strokeWidth={1.8}
							ifOverflow="visible"
						/>
					))}
					{effectiveShowUnit && target ? (
						<ReferenceLine
							yAxisId="unit"
							y={target}
							ifOverflow="extendDomain"
							stroke="var(--color-negative)"
							strokeDasharray="3 3"
							strokeOpacity={0.85}
							label={{ value: `目标阈值 ${target}`, fill: "var(--color-negative)", fontSize: 12, position: "insideTopRight" }}
						/>
					) : null}
				</ComposedChart>
			</ResponsiveContainer>
		</div>
	);

	if (!interactiveLegend || !showPrimary) return chartBody;

	return (
		<div className="flex w-full flex-col gap-1.5">
			<div className="flex flex-wrap items-center justify-end gap-2 text-xs">
				<button
					type="button"
					aria-pressed={effectiveShowPrimary}
					onClick={() => {
						if (!effectiveShowUnit && effectiveShowPrimary) return;
						setHidePrimary((v) => !v);
					}}
					className={cx(
						"inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 transition-colors",
						effectiveShowPrimary
							? "border-rule bg-panel text-muted hover:text-ink"
							: "border-rule-soft bg-transparent text-faint line-through",
					)}
				>
					<span aria-hidden="true" className="size-2 rounded-[1px] bg-chart-bar" />
					{TERMINOLOGY.primaryMetricLabel}
				</button>
				<button
					type="button"
					aria-pressed={effectiveShowUnit}
					onClick={() => {
						if (!effectiveShowPrimary && effectiveShowUnit) return;
						setHideUnitCost((v) => !v);
					}}
					className={cx(
						"inline-flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 transition-colors",
						effectiveShowUnit
							? "border-rule bg-panel text-muted hover:text-ink"
							: "border-rule-soft bg-transparent text-faint line-through",
					)}
				>
					<span aria-hidden="true" className="h-0.5 w-2.5 bg-primary" />
					{TERMINOLOGY.targetMetricLabel}
				</button>
				{target && effectiveShowUnit ? (
					<span className="inline-flex items-center gap-1 text-quiet">
						<span aria-hidden="true" className="h-0 w-2.5 border-t border-dashed border-negative" />
						阈值 {target}
					</span>
				) : null}
			</div>
			{chartBody}
		</div>
	);
}

export function Sparkline({
	values,
	width = 132,
	height = 30,
	tone = "var(--color-primary)",
	referenceValue,
}: {
	values: number[];
	width?: number;
	height?: number;
	tone?: string;
	referenceValue?: number;
}) {
	if (values.length < 2) return <div style={{ width, height }} />;
	const min = Math.min(...values, referenceValue ?? Infinity);
	const max = Math.max(...values, referenceValue ?? -Infinity);
	const span = max - min || 1;
	const x = (i: number) => (i / (values.length - 1)) * (width - 2) + 1;
	const y = (v: number) => height - 2 - ((v - min) / span) * (height - 4);
	const d = values.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
	return (
		<svg width={width} height={height} className="block">
			{referenceValue ? (
				<line
					x1={0}
					x2={width}
					y1={y(referenceValue)}
					y2={y(referenceValue)}
					stroke="var(--color-negative)"
					strokeWidth={1}
					strokeDasharray="2 3"
					opacity={0.75}
				/>
			) : null}
			<path d={d} fill="none" stroke={tone} strokeWidth={1.6} strokeLinejoin="round" />
			<circle cx={x(values.length - 1)} cy={y(values[values.length - 1])} r={2.2} fill={tone} />
		</svg>
	);
}

export interface SparklinePoint {
	date?: string;
	primaryMetric: number;
	outputCount: number;
	unitCost: number | null;
}

export function InteractiveSparkline({
	points,
	height = 54,
	referenceValue,
}: {
	points: SparklinePoint[];
	height?: number;
	referenceValue?: number;
}) {
	const wrapRef = useRef<HTMLDivElement>(null);
	const [width, setWidth] = useState(360);
	const [hoverIdx, setHoverIdx] = useState<number | null>(null);

	useEffect(() => {
		const el = wrapRef.current;
		if (!el) return;
		const update = () => {
			const next = Math.round(el.getBoundingClientRect().width);
			if (next > 40) setWidth(next);
		};
		update();
		if (typeof ResizeObserver === "undefined") return;
		const ro = new ResizeObserver(update);
		ro.observe(el);
		return () => ro.disconnect();
	}, [points.length]);

	const validValues = points
		.map((p) => p.unitCost)
		.filter((v): v is number => v !== null && Number.isFinite(v) && v >= 0);

	if (points.length === 0 || validValues.length < 2) {
		return <div ref={wrapRef} style={{ height }} className="w-full" />;
	}

	const allForScale = referenceValue ? [...validValues, referenceValue] : validValues;
	const min = Math.min(...allForScale);
	const max = Math.max(...allForScale);
	const flat = max === min;
	const span = max - min || 1;
	const count = points.length;
	const x = (i: number) => (count <= 1 ? width / 2 : (i / (count - 1)) * (width - 12) + 6);
	const y = (v: number) => (flat ? height / 2 : height - 6 - ((v - min) / span) * (height - 12));

	const segments: string[] = [];
	let currentSeg = "";
	for (let i = 0; i < points.length; i += 1) {
		const uc = points[i].unitCost;
		if (uc !== null && Number.isFinite(uc) && uc >= 0) {
			const cmd = `${currentSeg ? "L" : "M"}${x(i).toFixed(1)},${y(uc).toFixed(1)}`;
			currentSeg = currentSeg ? `${currentSeg} ${cmd}` : cmd;
		} else if (currentSeg) {
			segments.push(currentSeg);
			currentSeg = "";
		}
	}
	if (currentSeg) segments.push(currentSeg);

	const zeroOutputCount = points.filter((p) => p.primaryMetric > 0 && (p.unitCost === null || p.unitCost < 0)).length;
	const hovered = hoverIdx !== null && hoverIdx >= 0 && hoverIdx < points.length ? points[hoverIdx] : null;
	const hoveredValid = hovered?.unitCost !== null && hovered?.unitCost !== undefined && Number.isFinite(hovered.unitCost) && hovered.unitCost >= 0;

	const handleMove = (clientX: number) => {
		const el = wrapRef.current;
		if (!el || count === 0) return;
		const rect = el.getBoundingClientRect();
		const rel = Math.max(0, Math.min(rect.width, clientX - rect.left));
		const usable = Math.max(1, rect.width - 12);
		const ratio = Math.max(0, Math.min(1, (rel - 6) / usable));
		setHoverIdx(count === 1 ? 0 : Math.round(ratio * (count - 1)));
	};

	return (
		<div
			ref={wrapRef}
			className="w-full select-none"
			onMouseMove={(e) => handleMove(e.clientX)}
			onMouseLeave={() => setHoverIdx(null)}
		>
			<svg viewBox={`0 0 ${width} ${height}`} className="block w-full cursor-crosshair" style={{ height }}>
				{referenceValue ? (
					<line
						x1={0}
						x2={width}
						y1={y(referenceValue)}
						y2={y(referenceValue)}
						stroke="var(--color-negative)"
						strokeWidth={1}
						strokeDasharray="2 3"
						opacity={0.75}
					/>
				) : null}
				{hovered && hoverIdx !== null ? (
					<line
						x1={x(hoverIdx)}
						x2={x(hoverIdx)}
						y1={2}
						y2={height - 2}
						stroke="var(--color-rule)"
						strokeWidth={1}
					/>
				) : null}
				{segments.map((d, idx) => (
					<path key={idx} d={d} fill="none" stroke="var(--color-primary)" strokeWidth={1.75} strokeLinejoin="round" />
				))}
				{points.map((pt, idx) => {
					const isValid = pt.unitCost !== null && Number.isFinite(pt.unitCost) && pt.unitCost >= 0;
					const isZero = pt.primaryMetric > 0 && !isValid;
					const isHover = hoverIdx === idx;
					const isLastValid = !isZero && isValid && idx === points.length - 1;
					if (isZero) {
						return (
							<circle
								key={idx}
								cx={x(idx)}
								cy={height - 6}
								r={isHover ? 4 : 3}
								fill="var(--color-panel)"
								stroke="var(--color-negative)"
								strokeWidth={1.6}
							/>
						);
					}
					if (!isValid) return null;
					if (!isHover && !isLastValid && count > 7) return null;
					return (
						<circle
							key={idx}
							cx={x(idx)}
							cy={y(pt.unitCost!)}
							r={isHover ? 3.8 : isLastValid ? 2.5 : 1.8}
							fill="var(--color-primary)"
							stroke={isHover ? "var(--color-panel)" : undefined}
							strokeWidth={isHover ? 1.5 : undefined}
						/>
					);
				})}
			</svg>
			<div className="mt-1 flex min-h-4 items-center justify-between gap-2 text-xs text-quiet">
				{hovered ? (
					<span className="tnum truncate text-muted">
						<span className="font-medium text-ink">{hovered.date ? hovered.date.slice(5) : `第 ${hoverIdx! + 1} 日`}</span>
						{` · ${TERMINOLOGY.primaryMetricLabel} `}
						{money(hovered.primaryMetric, 0)}
						{" · "}
						{hoveredValid ? (
							<span className={metricToneClass(hovered.unitCost, referenceValue, "highlight-only")}>
								单位成本 {money(hovered.unitCost!, 2)}（产出 {num(hovered.outputCount)}）
							</span>
						) : hovered.primaryMetric > 0 ? (
							<span className="font-semibold text-negative">{TERMINOLOGY.zeroOutputLabel}</span>
						) : (
							"无活动"
						)}
					</span>
				) : zeroOutputCount > 0 ? (
					<span>另有 {zeroOutputCount} 天{TERMINOLOGY.zeroOutputLabel}（悬停查看每日明细）</span>
				) : (
					<span>悬停查看每日投入与单位成本</span>
				)}
			</div>
		</div>
	);
}

export interface RankBarRow {
	key?: string;
	label: string;
	value: number;
	note?: string;
}

export function RankBars({
	rows,
	width = "100%",
	valueLabel,
	noteClassName = "min-w-14",
	showShare = false,
	onRowClick,
}: {
	rows: RankBarRow[];
	width?: number | string;
	valueLabel?: (v: number) => string;
	noteClassName?: string;
	showShare?: boolean;
	onRowClick?: (row: RankBarRow) => void;
}) {
	const max = Math.max(1, ...rows.map((r) => r.value));
	const total = showShare ? rows.reduce((s, r) => s + Math.max(0, r.value), 0) : 0;
	return (
		<div style={{ width }} className="flex min-w-0 flex-col gap-1.5 overflow-hidden">
			{rows.map((r) => {
				const content = (
					<>
						<div className="w-[88px] shrink-0 truncate text-left text-sm whitespace-nowrap text-muted sm:w-[116px]" title={r.label}>
							{r.label}
						</div>
						<div className="relative h-[4px] min-w-[32px] flex-1 overflow-hidden rounded-[1px] bg-rule-soft">
							<div
								className="absolute inset-0 origin-left rounded-[1px] bg-primary/85 transition-transform duration-[var(--dur-slow)] ease-[var(--ease-out-expo)] motion-reduce:transition-none"
								style={{ transform: `scaleX(${r.value <= 0 ? 0 : Math.min(1, Math.max(0, r.value / max))})` }}
							/>
						</div>
						<div className="min-w-12 shrink-0 text-right text-sm font-medium whitespace-nowrap text-ink tabular-nums">
							{valueLabel ? valueLabel(r.value) : r.value}
							{showShare && total > 0 ? (
								<span className="ml-1.5 inline-block min-w-8 text-right text-xs font-normal text-quiet">
									{Math.round((Math.max(0, r.value) / total) * 100)}%
								</span>
							) : null}
						</div>
						{r.note ? (
							<div
								title={r.note}
								className={`${noteClassName} max-w-[36%] shrink truncate text-right text-sm whitespace-nowrap text-quiet`}
							>
								{r.note}
							</div>
						) : null}
					</>
				);
				if (onRowClick) {
					return (
						<button
							key={r.key || r.label}
							type="button"
							onClick={() => onRowClick(r)}
							className="wb-press flex w-full min-w-0 items-center gap-2 rounded-[4px] px-1.5 py-1 text-left transition-colors duration-[var(--dur-fast)] hover:bg-raised/60"
						>
							{content}
						</button>
					);
				}
				return (
					<div key={r.key || r.label} className="flex min-w-0 items-center gap-2 py-0.5">
						{content}
					</div>
				);
			})}
		</div>
	);
}

export function Gauge({
	ratio,
	label,
	tone = "var(--color-primary)",
}: {
	ratio: number;
	label?: string;
	tone?: string;
}) {
	const r = 26;
	const c = 2 * Math.PI * r;
	const safeRatio = Number.isFinite(ratio) ? ratio : 0;
	const v = Math.min(1, Math.max(0, safeRatio));
	return (
		<div className="inline-flex flex-col items-center">
			<div className="relative grid size-[64px] shrink-0 place-items-center">
				<svg viewBox="0 0 64 64" className="size-[64px] -rotate-90" aria-hidden="true">
					<circle cx="32" cy="32" r={r} fill="none" stroke="var(--color-rule)" strokeWidth="4" />
					<circle
						cx="32"
						cy="32"
						r={r}
						fill="none"
						stroke={tone}
						strokeWidth="4"
						strokeLinecap="round"
						strokeDasharray={`${c * v} ${c}`}
						className="transition-[stroke-dasharray] duration-[var(--dur-slow)] ease-[var(--ease-out-expo)] motion-reduce:transition-none"
					/>
				</svg>
				<span className="num absolute text-sm font-medium text-ink">{Math.round(v * 100)}%</span>
			</div>
			{label ? <span className="mt-1.5 text-center text-sm text-quiet">{label}</span> : null}
		</div>
	);
}

function StackedTooltipContent({
	active,
	payload,
	label,
	series,
}: {
	active?: boolean;
	payload?: ReadonlyArray<CustomTooltipPayloadItem>;
	label?: string | number;
	series: string[];
}) {
	if (!active || !payload?.length) return null;
	const row = (payload[0]?.payload ?? {}) as Record<string, unknown>;
	const total = series.reduce((s, key) => s + (Number(row[key] ?? 0) || 0), 0);
	const items = [...payload]
		.map((item) => ({
			name: String(item.name ?? ""),
			color: item.color ?? "var(--color-primary)",
			val: Number(item.value ?? 0) || 0,
		}))
		.sort((a, b) => b.val - a.val);

	return (
		<div className="min-w-[184px] rounded-[6px] border border-rule bg-panel px-3 py-2 text-table text-ink shadow-[0_10px_28px_color-mix(in_oklab,var(--color-ink)_14%,transparent)]">
			<div className="mb-1.5 flex items-center justify-between gap-3 border-b border-rule-soft pb-1 text-xs">
				<span className="font-medium text-ink">{String(label ?? row.date ?? "")}</span>
				<span className="tnum text-quiet">合计 {money(total, 0)}</span>
			</div>
			<div className="flex flex-col gap-1">
				{items.map((it) => {
					const share = total > 0 ? Math.round((it.val / total) * 100) : 0;
					return (
						<div key={it.name} className="flex items-center justify-between gap-3">
							<span className="inline-flex min-w-0 items-center gap-1.5 text-muted">
								<span aria-hidden="true" className="size-2 shrink-0 rounded-[1px]" style={{ background: it.color }} />
								<span className="truncate">{it.name}</span>
							</span>
							<span className="tnum shrink-0 font-medium text-ink">
								{money(it.val, 0)}
								<span className="ml-1.5 text-xs font-normal text-quiet">{share}%</span>
							</span>
						</div>
					);
				})}
			</div>
		</div>
	);
}

export function StackedBarTrend({
	rows,
	series,
	height = 176,
	activeSeries,
	onSeriesHover,
	onSeriesClick,
}: {
	rows: Array<Record<string, number | string>>;
	series: string[];
	height?: number;
	activeSeries?: string | null;
	onSeriesHover?: (name: string | null) => void;
	onSeriesClick?: (name: string) => void;
}) {
	return (
		<div style={{ height }} className="w-full">
			<ResponsiveContainer width="100%" height="100%">
				<BarChart data={rows} margin={{ top: 10, right: 8, bottom: 0, left: 0 }}>
					<CartesianGrid stroke="var(--color-rule-soft)" strokeDasharray="2 3" vertical={false} />
					<XAxis dataKey="date" tick={axis} tickLine={false} axisLine={{ stroke: "var(--color-rule)" }} dy={4} />
					<YAxis
						tick={axis}
						tickLine={false}
						axisLine={false}
						width={46}
						domain={[0, (max: number) => (max > 0 ? Math.ceil(max * 1.1) : 100)]}
						tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 100) / 10}k` : String(v))}
					/>
					<Tooltip
						cursor={{ fill: "color-mix(in oklab, var(--color-primary) 7%, transparent)" }}
						content={(props) => (
							<StackedTooltipContent
								active={props.active}
								payload={props.payload as ReadonlyArray<CustomTooltipPayloadItem> | undefined}
								label={props.label}
								series={series}
							/>
						)}
					/>
					{series.map((name, i) => (
						<Bar
							key={name}
							dataKey={name}
							stackId="metric"
							fill={SERIES_COLORS[i % SERIES_COLORS.length]}
							fillOpacity={activeSeries && activeSeries !== name ? 0.25 : 0.92}
							barSize={24}
							isAnimationActive={false}
							className={onSeriesClick ? "cursor-pointer" : undefined}
							onMouseEnter={() => onSeriesHover?.(name)}
							onMouseLeave={() => onSeriesHover?.(null)}
							onClick={() => onSeriesClick?.(name)}
						/>
					))}
				</BarChart>
			</ResponsiveContainer>
		</div>
	);
}
