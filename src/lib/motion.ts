import autoAnimate, { type AnimationController } from "@formkit/auto-animate";
import { useEffect, useRef, useState, type RefObject } from "react";

export const MOTION_DURATION = {
	instant: 0.09,
	fast: 0.14,
	normal: 0.18,
	slow: 0.24,
} as const;

export const MOTION_EASE = {
	out: [0.22, 1, 0.36, 1] as const,
	exit: [0.4, 0, 1, 1] as const,
	inOut: [0.4, 0, 0.2, 1] as const,
};

export const T_FAST = {
	duration: MOTION_DURATION.fast,
	ease: MOTION_EASE.out,
} as const;

export const T_NORMAL = {
	duration: MOTION_DURATION.normal,
	ease: MOTION_EASE.out,
} as const;

export const T_EXIT = {
	duration: 0.12,
	ease: MOTION_EASE.exit,
} as const;

export const SPRING_TAB = {
	type: "spring" as const,
	stiffness: 520,
	damping: 38,
	mass: 0.7,
};

export const SPRING_PRESS = {
	type: "spring" as const,
	stiffness: 600,
	damping: 32,
	mass: 0.5,
};

export const SPRING_SHEET = {
	type: "spring" as const,
	stiffness: 420,
	damping: 36,
	mass: 0.85,
};

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

export function readReducedMotion(): boolean {
	if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
	return window.matchMedia(REDUCED_QUERY).matches;
}

export function usePrefersReducedMotion(): boolean {
	const [reduced, setReduced] = useState<boolean>(readReducedMotion);

	useEffect(() => {
		if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
		const mq = window.matchMedia(REDUCED_QUERY);
		const sync = () => setReduced(mq.matches);
		sync();
		mq.addEventListener("change", sync);
		return () => mq.removeEventListener("change", sync);
	}, []);

	return reduced;
}

export function useSafeAutoAnimate<T extends HTMLElement>(opts?: {
	enabled?: boolean;
	itemCount?: number;
	maxItems?: number;
}): RefObject<T | null> {
	const enabled = opts?.enabled ?? true;
	const itemCount = opts?.itemCount ?? 0;
	const maxItems = opts?.maxItems ?? 40;
	const reducedMotion = usePrefersReducedMotion();
	const ref = useRef<T | null>(null);
	const controllerRef = useRef<AnimationController | null>(null);

	useEffect(() => {
		const el = ref.current;
		if (!el) return;

		if (!controllerRef.current || controllerRef.current.parent !== el) {
			controllerRef.current?.destroy?.();
			controllerRef.current = autoAnimate(el, {
				duration: 180,
				easing: "cubic-bezier(0.22, 1, 0.36, 1)",
				disrespectUserMotionPreference: false,
			});
		}

		const shouldEnable = enabled && !reducedMotion && itemCount <= maxItems;
		if (shouldEnable) controllerRef.current.enable();
		else controllerRef.current.disable();
	}, [enabled, itemCount, maxItems, reducedMotion]);

	useEffect(() => {
		return () => {
			controllerRef.current?.destroy?.();
			controllerRef.current = null;
		};
	}, []);

	return ref;
}

export function useRetainedValue<T>(value: T | null | undefined): T | null | undefined {
	const [retained, setRetained] = useState<T | null | undefined>(value);
	if (value != null && !Object.is(value, retained)) {
		setRetained(value);
	}
	return value ?? retained;
}
