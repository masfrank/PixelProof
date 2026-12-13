import { Check, Copy } from "lucide-react";
import { AnimatePresence, m } from "motion/react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { cx } from "../lib/format";
import { MOTION_EASE } from "../lib/motion";

function legacyCopy(text: string): boolean {
	const previousFocus = document.activeElement as HTMLElement | null;
	const field = Object.assign(document.createElement("textarea"), { value: text });
	field.setAttribute("readonly", "");
	field.style.cssText = "position:fixed;inset-block-start:0;opacity:0";
	document.body.append(field);
	field.select();
	try {
		return document.execCommand("copy");
	} finally {
		field.remove();
		previousFocus?.focus?.({ preventScroll: true });
	}
}

export function CopyIdButton({
	value,
	label,
	className,
}: {
	value?: string | null;
	label?: string;
	className?: string;
}) {
	const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
	const [liveText, setLiveText] = useState("");
	const lastAnnounceRef = useRef("");
	const timerRef = useRef<number | null>(null);

	useEffect(() => {
		return () => {
			if (timerRef.current !== null) window.clearTimeout(timerRef.current);
		};
	}, []);

	if (!value) return null;

	const announce = (nextStatus: "copied" | "failed", rawMsg: string) => {
		if (timerRef.current !== null) window.clearTimeout(timerRef.current);
		const msg = rawMsg === lastAnnounceRef.current ? `${rawMsg}\u00A0` : rawMsg;
		lastAnnounceRef.current = rawMsg;
		setStatus(nextStatus);
		setLiveText(msg);
		timerRef.current = window.setTimeout(() => {
			setStatus("idle");
			setLiveText("");
		}, 1600);
	};

	const handleCopy = async (e: MouseEvent) => {
		e.stopPropagation();
		try {
			if (navigator.clipboard?.writeText) {
				await navigator.clipboard.writeText(value);
				announce("copied", "已复制");
				return;
			}
			if (legacyCopy(value)) announce("copied", "已复制");
			else announce("failed", "复制失败");
		} catch {
			if (legacyCopy(value)) announce("copied", "已复制");
			else announce("failed", "复制失败");
		}
	};

	const nameText = label ?? value;

	return (
		<span className="relative inline-flex items-center">
			<button
				type="button"
				title={status === "copied" ? "已复制" : status === "failed" ? "复制失败" : `复制 ${nameText}`}
				aria-label={status === "copied" ? `已复制 ${nameText}` : status === "failed" ? "复制失败" : `复制 ${nameText}`}
				onClick={(e) => void handleCopy(e)}
				className={cx(
					"inline-flex min-h-6 min-w-6 shrink-0 items-center justify-center rounded-[4px] text-quiet transition-[color,background-color,transform] duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] hover:bg-raised hover:text-primary active:scale-[0.9] motion-reduce:active:scale-100",
					status === "copied" && "text-primary",
					status === "failed" && "text-negative",
					className,
				)}
			>
				<AnimatePresence mode="popLayout" initial={false}>
					<m.span
						key={status === "copied" ? "copied" : "copy"}
						initial={{ scale: 0.7, opacity: 0 }}
						animate={{ scale: 1, opacity: 1 }}
						exit={{ scale: 0.7, opacity: 0 }}
						transition={{ duration: 0.11, ease: MOTION_EASE.out }}
						className="inline-flex items-center justify-center"
					>
						{status === "copied" ? <Check className="size-3" strokeWidth={2.2} /> : <Copy className="size-3" strokeWidth={1.8} />}
					</m.span>
				</AnimatePresence>
			</button>
			<span role="status" className="visually-hidden">
				{liveText}
			</span>
		</span>
	);
}
