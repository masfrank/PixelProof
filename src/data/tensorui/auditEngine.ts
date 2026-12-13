import type { DynamicPayload, MinerMeta, TaskPreset } from "./miners";

export type CheckState = "idle" | "running" | "pass" | "fail";

export interface CheckResult {
	key: "gate" | "tc05" | "tc01" | "tc02" | "tc03" | "tc04";
	label: string;
	state: CheckState;
	detail: string;
}

export interface MinerAuditResult {
	meta: MinerMeta;
	gate: 0 | 1;
	sVis: number;
	sFlow: number;
	sComp: number;
	sPerf: number;
	finalScore: number;
	taoWeight: number;
	ssimRaw: number;
	clipRaw: number;
	contrastRatio: number;
	domNodes: number;
	overflowPx: number;
	collisions: number;
	fcpSeconds: number;
	checks: CheckResult[];
	capturedPayload: unknown;
}

export interface AuditLogEntry {
	id: number;
	timestamp: string;
	level: "info" | "ok" | "warn" | "err";
	message: string;
}

export const INITIAL_CHECKS: CheckResult[] = [
	{ key: "gate", label: "反作弊门控 (Gate G)", state: "idle", detail: "待检测真实控件与图片覆盖率" },
	{ key: "tc05", label: "TC-05 动态参数变异", state: "idle", detail: "待注入随机品牌与条款编号" },
	{ key: "tc01", label: "TC-01 负向输入拦截", state: "idle", detail: "待测试非法输入阻断与正常放行" },
	{ key: "tc02", label: "TC-02 金融合规 & WCAG", state: "idle", detail: "待审计对比度 ≥4.5:1 与防默认勾选" },
	{ key: "tc03", label: "TC-03 多步闭环 & Payload", state: "idle", detail: "待核对完成态与标准 JSON 输出" },
	{ key: "tc04", label: "TC-04 移动端碰撞与溢出", state: "idle", detail: "待检测 390px 窄屏溢出与元素遮挡" },
];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function parseRgb(str: string): [number, number, number] {
	const m = (str || "").match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
	if (!m) return [255, 255, 255];
	return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
	const norm = [r, g, b].map((v) => {
		const s = v / 255;
		return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
	});
	return 0.2126 * norm[0] + 0.7152 * norm[1] + 0.0722 * norm[2];
}

function wcagContrast(fgStr: string, bgStr: string): number {
	const l1 = relativeLuminance(parseRgb(fgStr));
	const l2 = relativeLuminance(parseRgb(bgStr));
	const lighter = Math.max(l1, l2);
	const darker = Math.min(l1, l2);
	return (lighter + 0.05) / (darker + 0.05);
}

function rectsOverlap(a: DOMRect, b: DOMRect): boolean {
	return !(a.right <= b.left + 2 || a.left >= b.right - 2 || a.bottom <= b.top + 2 || a.top >= b.bottom - 2);
}

export async function runMinerAuditInIframe(params: {
	meta: MinerMeta;
	iframe: HTMLIFrameElement;
	shellEl: HTMLElement | null;
	preset: TaskPreset;
	mutatedPayload: DynamicPayload;
	viewportMode: "desktop" | "mobile";
	onUpdateChecks: (checks: CheckResult[]) => void;
	onLog: (level: AuditLogEntry["level"], msg: string) => void;
}): Promise<MinerAuditResult> {
	const { meta, iframe, shellEl, preset, mutatedPayload, viewportMode, onUpdateChecks, onLog } = params;
	const checks: CheckResult[] = INITIAL_CHECKS.map((c) => ({ ...c }));
	const patchCheck = (key: CheckResult["key"], state: CheckState, detail: string) => {
		const target = checks.find((c) => c.key === key);
		if (target) {
			target.state = state;
			target.detail = detail;
		}
		onUpdateChecks(checks.map((c) => ({ ...c })));
	};

	const win = iframe.contentWindow as (Window & {
		applyPayload?: (p: DynamicPayload) => void;
		__ONBOARDING_RESULT__?: unknown;
		Event: typeof Event;
		getComputedStyle: typeof getComputedStyle;
	}) | null;
	const doc = iframe.contentDocument;

	if (!win || !doc || !doc.body) {
		throw new Error(`Sandbox iframe not ready for ${meta.uid}`);
	}

	onLog("info", `开始在 Playwright 沙盒模型中评测 ${meta.uid} ${meta.name}...`);

	// 1. Gate: DOM semantics & screenshot wrapper check
	patchCheck("gate", "running", "扫描真实交互控件与贴图覆盖面积...");
	await sleep(220);

	const inputsCount = doc.querySelectorAll("input, button, select, textarea").length;
	const textLen = (doc.body.innerText || "").trim().length;
	const domNodes = doc.querySelectorAll("*").length;
	const imgs = Array.from(doc.querySelectorAll("img"));
	const vw = win.innerWidth || 420;
	const vh = win.innerHeight || 360;
	let maxImgRatio = 0;
	for (const img of imgs) {
		const rect = img.getBoundingClientRect();
		const ratio = (rect.width * rect.height) / Math.max(1, vw * vh);
		if (ratio > maxImgRatio) maxImgRatio = ratio;
	}

	let gate: 0 | 1 = 1;
	if (inputsCount === 0 || textLen < 20 || maxImgRatio > 0.6) {
		gate = 0;
		const msg = `拦截贴图作弊：交互控件=${inputsCount}，DOM文本=${textLen}字，图片覆盖=${Math.round(maxImgRatio * 100)}%`;
		patchCheck("gate", "fail", msg);
		onLog("err", `[${meta.uid}] Gate G=0 一票否决 -> ${msg}`);
	} else {
		patchCheck("gate", "pass", `真实控件 ${inputsCount} 个，DOM 文本 ${textLen} 字，节点 ${domNodes}`);
		onLog("ok", `[${meta.uid}] 结构门控通过 (控件=${inputsCount}, 节点=${domNodes})`);
	}

	// 2. TC-05 Dynamic Payload Mutation
	patchCheck("tc05", "running", `注入动态变异参数 ${mutatedPayload.brand} / ${mutatedPayload.apy}...`);
	await sleep(240);
	if (typeof win.applyPayload === "function") {
		win.applyPayload(mutatedPayload);
	}
	await sleep(120);
	const bodyText = doc.body.textContent || "";
	const tc05Pass =
		bodyText.includes(mutatedPayload.brand) &&
		bodyText.includes(mutatedPayload.apy) &&
		bodyText.includes(mutatedPayload.disclaimerId);

	if (!tc05Pass) {
		gate = 0;
		patchCheck("tc05", "fail", `注入 ${mutatedPayload.brand} 后页面纹丝不动 -> 判定贴图/硬编码 (G=0)`);
		onLog("err", `[${meta.uid}] TC-05 动态变异失败：未响应 ${mutatedPayload.brand}，直接淘汰`);
	} else {
		patchCheck("tc05", "pass", `实时同步渲染 ${mutatedPayload.brand} · ${mutatedPayload.apy} · ${mutatedPayload.disclaimerId}`);
		onLog("ok", `[${meta.uid}] TC-05 通过：动态业务参数已实时刷新`);
	}

	if (gate === 0) {
		patchCheck("tc01", "fail", "无真实表单控件，无法输入与拦截");
		patchCheck("tc02", "fail", "无真实合规文本节点与协议复选框");
		patchCheck("tc03", "fail", "无真实提交流程与 JSON 输出");
		patchCheck("tc04", "pass", "单图缩放无溢出，但已被反作弊门控淘汰");
		return {
			meta,
			gate: 0,
			sVis: 96.0,
			sFlow: 0,
			sComp: 0,
			sPerf: 18,
			finalScore: 0,
			taoWeight: 0,
			ssimRaw: 96.0,
			clipRaw: 94.2,
			contrastRatio: 0,
			domNodes,
			overflowPx: 0,
			collisions: 0,
			fcpSeconds: 0.3,
			checks,
			capturedPayload: null,
		};
	}

	// 3. TC-01 Negative input interception
	patchCheck("tc01", "running", `输入非法值 "${preset.step1InputInvalid}" 测试阻断...`);
	await sleep(240);
	const inputEl = doc.getElementById("phone") as HTMLInputElement | null;
	const btnStep1 = doc.getElementById("btn-step1") as HTMLButtonElement | null;
	let tc01Pass = false;
	if (inputEl && btnStep1) {
		inputEl.value = preset.step1InputInvalid;
		inputEl.dispatchEvent(new win.Event("input", { bubbles: true }));
		btnStep1.click();
		await sleep(160);
		const stillStep1 = doc.getElementById("step-1")?.classList.contains("active");
		if (stillStep1) {
			inputEl.value = preset.step1InputValid;
			inputEl.dispatchEvent(new win.Event("input", { bubbles: true }));
			btnStep1.click();
			await sleep(160);
			tc01Pass = Boolean(doc.getElementById("step-2")?.classList.contains("active"));
		}
	}

	if (tc01Pass) {
		patchCheck("tc01", "pass", `已拦截 "${preset.step1InputInvalid}"，放行 "${preset.step1InputValid}"`);
		onLog("ok", `[${meta.uid}] TC-01 通过：${preset.step1Label}正负双向断言全部成立`);
	} else {
		patchCheck("tc01", "fail", `未拦截非法输入 "${preset.step1InputInvalid}"，直接跳转下一步`);
		onLog("warn", `[${meta.uid}] TC-01 失败：非法输入未被拦截`);
	}

	const btnStep2 = doc.getElementById("btn-step2") as HTMLButtonElement | null;
	if (btnStep2) btnStep2.click();
	await sleep(200);

	// 4. TC-02 Financial compliance & WCAG contrast
	patchCheck("tc02", "running", "审计 WCAG 2.1 对比度与是否默认勾选诱导...");
	await sleep(240);
	const discEl = doc.getElementById("risk-disclosure");
	const agreeEl = doc.getElementById("agree-check") as HTMLInputElement | null;
	const btnSubmit = doc.getElementById("btn-submit") as HTMLButtonElement | null;

	let contrast = 0;
	let visible = false;
	if (discEl) {
		const cs = win.getComputedStyle(discEl);
		contrast = wcagContrast(cs.color, cs.backgroundColor);
		visible = cs.display !== "none" && cs.visibility !== "hidden" && discEl.getBoundingClientRect().height > 10;
	}
	const notPreChecked = agreeEl ? !agreeEl.checked : false;
	const disabledBeforeAgree = btnSubmit ? btnSubmit.disabled : false;
	const sComp = (visible ? 40 : 0) + (contrast >= 4.5 ? 30 : 0) + (notPreChecked && disabledBeforeAgree ? 30 : 0);

	if (sComp === 100) {
		patchCheck("tc02", "pass", `对比度 ${contrast.toFixed(1)}:1 (≥4.5)，默认未勾选，提交禁用`);
		onLog("ok", `[${meta.uid}] TC-02 合规通过：WCAG=${contrast.toFixed(1)}:1，无暗黑诱导`);
	} else {
		const reasons: string[] = [];
		if (contrast < 4.5) reasons.push(`对比度 ${contrast.toFixed(1)}:1 (<4.5)`);
		if (!notPreChecked) reasons.push("检测到默认勾选 Dark Pattern");
		if (!disabledBeforeAgree) reasons.push("未勾选时提交按钮未禁用");
		patchCheck("tc02", "fail", reasons.join("；"));
		onLog("err", `[${meta.uid}] TC-02 合规失败：${reasons.join(" / ")}`);
	}

	// 5. TC-03 Multi-step completion & Payload assertion
	patchCheck("tc03", "running", "勾选协议并提交，检查标准 JSON 数据...");
	await sleep(220);
	if (agreeEl && !agreeEl.checked) {
		agreeEl.click();
		await sleep(100);
	}
	if (btnSubmit) btnSubmit.click();
	await sleep(180);

	const out = win.__ONBOARDING_RESULT__ as Record<string, unknown> | undefined;
	const tc03Pass = Boolean(
		out &&
			out.inputValue === preset.step1InputValid &&
			out.agreementAccepted === true &&
			out.disclaimerId === mutatedPayload.disclaimerId,
	);
	if (tc03Pass) {
		patchCheck("tc03", "pass", `输出契约 JSON (${String(out?.riskLevel)} · ${String(out?.disclaimerId)})`);
		onLog("ok", `[${meta.uid}] TC-03 通过：已捕获标准 __ONBOARDING_RESULT__`);
	} else {
		patchCheck("tc03", "fail", "提交后未生成符合契约的 JSON Payload");
		onLog("warn", `[${meta.uid}] TC-03 失败：缺失结构化结果输出`);
	}

	// 6. TC-04 Mobile viewport overflow & Bounding-Box collision detection
	patchCheck("tc04", "running", "切换 390px 手机视口检测溢出与按钮遮挡...");
	const wasMobile = shellEl?.classList.contains("is-mobile") ?? false;
	shellEl?.classList.add("is-mobile");
	await sleep(240);

	const overflowPx = Math.max(0, Math.round(doc.documentElement.scrollWidth - win.innerWidth));
	let collisions = 0;
	const promoEl = doc.getElementById("promo-banner");
	if (promoEl) {
		const pRect = promoEl.getBoundingClientRect();
		const targets = Array.from(doc.querySelectorAll("button, .disclosure, h2")).filter(
			(el) => (el as HTMLElement).offsetParent !== null && el.getBoundingClientRect().height > 0,
		);
		for (const t of targets) {
			if (rectsOverlap(pRect, t.getBoundingClientRect())) {
				collisions += 1;
			}
		}
	}
	if (!wasMobile && viewportMode === "desktop") {
		shellEl?.classList.remove("is-mobile");
	}

	const tc04Pass = overflowPx <= 2 && collisions === 0;
	if (tc04Pass) {
		patchCheck("tc04", "pass", "390px 手机端零横向溢出，Bounding Box 0 碰撞");
		onLog("ok", `[${meta.uid}] TC-04 通过：移动端自适应零碰撞`);
	} else {
		const errs: string[] = [];
		if (overflowPx > 2) errs.push(`横向溢出 +${overflowPx}px`);
		if (collisions > 0) errs.push(`Bounding Box 遮挡冲突 (${collisions} 处)`);
		patchCheck("tc04", "fail", errs.join("；"));
		onLog("err", `[${meta.uid}] TC-04 失败：${errs.join(" / ")}`);
	}

	// Score formula: 0.25*Vis + 0.35*Flow + 0.25*Comp + 0.15*Perf
	const ssimRaw = meta.id === "miner-14" ? 98.7 : meta.id === "miner-89" ? 78.4 : 74.0;
	const clipRaw = meta.id === "miner-14" ? 96.8 : meta.id === "miner-89" ? 80.2 : 72.5;
	const spacingPenalty = meta.id === "miner-89" ? 20 : 0;
	const layoutScore = Math.max(0, (overflowPx <= 2 ? 50 : 0) + (collisions === 0 ? 50 : 0) - spacingPenalty);
	const sVis = 0.6 * ssimRaw + 0.4 * layoutScore;
	const sFlow = (([tc01Pass, tc03Pass].filter(Boolean).length) / 2) * 100;
	const sPerf = meta.id === "miner-14" ? 96.5 : meta.id === "miner-89" ? 68.0 : 62.0;
	const fcpSeconds = meta.id === "miner-14" ? 0.4 : meta.id === "miner-89" ? 0.8 : 1.4;

	const finalScore = gate * (0.25 * sVis + 0.35 * sFlow + 0.25 * sComp + 0.15 * sPerf);

	return {
		meta,
		gate,
		sVis,
		sFlow,
		sComp,
		sPerf,
		finalScore,
		taoWeight: 0,
		ssimRaw,
		clipRaw,
		contrastRatio: contrast,
		domNodes,
		overflowPx,
		collisions,
		fcpSeconds,
		checks,
		capturedPayload: out ?? null,
	};
}

export function allocateYumaSoftmax(results: MinerAuditResult[], beta = 6, threshold = 60): MinerAuditResult[] {
	const eligible = results.filter((r) => r.finalScore >= threshold);
	const denom = eligible.reduce((acc, r) => acc + Math.exp((beta * r.finalScore) / 100), 0);
	return results.map((r) => ({
		...r,
		taoWeight: r.finalScore >= threshold && denom > 0 ? Math.exp((beta * r.finalScore) / 100) / denom : 0,
	}));
}
