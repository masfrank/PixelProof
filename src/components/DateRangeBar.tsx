import { Select } from "./ui";
import { cx } from "../lib/format";
import type { DatePresetOption, DateRangeMode } from "../lib/datePresets";

const dateInputClass =
	"num min-h-9 rounded-[5px] border border-rule bg-panel px-2.5 py-1.5 text-sm text-ink outline-none transition-[border-color,background-color] duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] hover:border-quiet focus:border-primary";

export function DateRangeBar({
	mode,
	startDate,
	endDate,
	presets,
	onModeChange,
	onStartChange,
	onEndChange,
	compact = false,
	className,
}: {
	mode: DateRangeMode;
	startDate: string;
	endDate: string;
	presets: DatePresetOption[];
	onModeChange: (nextMode: DateRangeMode) => void;
	onStartChange: (nextStart: string) => void;
	onEndChange: (nextEnd: string) => void;
	compact?: boolean;
	className?: string;
}) {
	return (
		<div className={cx("inline-flex flex-wrap items-center gap-1.5", className)}>
			<Select
				ariaLabel="选择日期范围"
				value={mode}
				onChange={(v) => onModeChange(v as DateRangeMode)}
				options={presets.map((p) => ({ value: p.id, label: p.label }))}
				className={compact ? "min-w-[82px]" : "min-w-[88px]"}
			/>
			{mode === "day" ? (
				<input
					type="date"
					aria-label="选择日期"
					value={endDate || startDate}
					onChange={(e) => {
						const v = e.target.value;
						if (!v) return;
						onStartChange(v);
						onEndChange(v);
					}}
					className={dateInputClass}
				/>
			) : (
				<>
					<input
						type="date"
						aria-label="开始日期"
						value={startDate}
						max={endDate || undefined}
						onChange={(e) => onStartChange(e.target.value)}
						className={dateInputClass}
					/>
					<span className="text-sm text-quiet">至</span>
					<input
						type="date"
						aria-label="结束日期"
						value={endDate}
						min={startDate || undefined}
						onChange={(e) => onEndChange(e.target.value)}
						className={dateInputClass}
					/>
				</>
			)}
		</div>
	);
}
