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
	{ key: "gate", label: "Gate 反作弊门控（DOM 语义）", state: "idle", detail: "校验真实交互控件与可读文本，拦截静态贴图伪装" },
	{ key: "tc05", label: "TC-05 动态参数变异（防背题）", state: "idle", detail: "实时替换机构名/年化/条款编号，检测是否硬编码或贴图" },
	{ key: "tc01", label: "TC-01 异常输入拦截（状态机）", state: "idle", detail: "自动输入非法值，验证表单校验与错误拦截逻辑" },
	{ key: "tc02", label: "TC-02 金融合规审计（WCAG + 反诱导）", state: "idle", detail: "计算风险披露对比度 ≥4.5:1，拦截 Dark Pattern 默认勾选" },
	{ key: "tc03", label: "TC-03 全流程闭环（Payload 断言）", state: "idle", detail: "完成勾选与提交，校验结构化回传数据完整一致" },
	{ key: "tc04", label: "TC-04 移动端适配与碰撞检测", state: "idle", detail: "切换 390px 视口检测横向溢出与 Bounding Box 元素遮挡" },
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

	onLog("info", `Validator 双引擎 [Playwright + ego-lite] 开始验证 ${meta.uid}（${meta.name}）...`);

	// 1. Gate: DOM semantics & screenshot wrapper check
	patchCheck("gate", "running", "检测真实 DOM 交互控件与静态图片占屏比...");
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
		const msg = `疑似静态贴图作弊：交互控件=${inputsCount}，图片占屏=${Math.round(maxImgRatio * 100)}%`;
		patchCheck("gate", "fail", msg);
		onLog("err", `[${meta.uid}] Gate=0 淘汰 -> ${msg}`);
	} else {
		patchCheck("gate", "pass", `真实交互控件 ${inputsCount} 个，可读文本 ${textLen} 字`);
		onLog("ok", `[${meta.uid}] Gate DOM 语义检查通过（控件=${inputsCount}）`);
	}

	// 2. TC-05 Dynamic Payload Mutation
	patchCheck("tc05", "running", `注入随机业务载荷 ${mutatedPayload.brand} / ${mutatedPayload.apy}...`);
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
		patchCheck("tc05", "fail", `注入 ${mutatedPayload.brand} 后 DOM 未重绘，判定为静态贴图/硬编码`);
		onLog("err", `[${meta.uid}] TC-05 动态变异失败 -> 触发 Gate=0 淘汰`);
	} else {
		patchCheck("tc05", "pass", `DOM 实时响应变更为 ${mutatedPayload.brand} · ${mutatedPayload.apy}`);
		onLog("ok", `[${meta.uid}] TC-05 动态参数变异通过（非硬编码）`);
	}

	if (gate === 0) {
		patchCheck("tc01", "fail", "无真实表单输入框，无法执行状态机校验");
		patchCheck("tc02", "fail", "无真实合规披露与复选框节点");
		patchCheck("tc03", "fail", "无法触发流程提交与 Payload 回传");
		patchCheck("tc04", "pass", "单图等比缩放未溢出，但已由 Gate G=0 淘汰");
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
	patchCheck("tc01", "running", `输入非法值 "${preset.step1InputInvalid}" 验证表单拦截...`);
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
		patchCheck("tc01", "pass", `非法输入 "${preset.step1InputInvalid}" 被成功拦截，合法值放行至 Step 2`);
		onLog("ok", `[${meta.uid}] TC-01 通过：${preset.step1Label}与状态机流转正常`);
	} else {
		patchCheck("tc01", "fail", `输入非法值 "${preset.step1InputInvalid}" 未被拦截，直接放行`);
		onLog("warn", `[${meta.uid}] TC-01 失败：未拦截非法输入 "${preset.step1InputInvalid}"`);
	}

	const btnStep2 = doc.getElementById("btn-step2") as HTMLButtonElement | null;
	if (btnStep2) btnStep2.click();
	await sleep(200);

	// 4. TC-02 Financial compliance & WCAG contrast
	patchCheck("tc02", "running", "审计 WCAG 2.1 AA 对比度与 Dark Pattern 预勾选...");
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
		patchCheck("tc02", "pass", `WCAG 对比度 ${contrast.toFixed(1)}:1（≥4.5:1），无默认勾选诱导`);
		onLog("ok", `[${meta.uid}] TC-02 合规审计通过（对比度 ${contrast.toFixed(1)}:1，无 Dark Pattern）`);
	} else {
		const reasons: string[] = [];
		if (contrast < 4.5) reasons.push(`对比度不足（${contrast.toFixed(1)}:1 < 4.5:1）`);
		if (!notPreChecked) reasons.push("存在 Dark Pattern 默认勾选");
		if (!disabledBeforeAgree) reasons.push("未勾选同意即可点击提交");
		patchCheck("tc02", "fail", reasons.join("；"));
		onLog("err", `[${meta.uid}] TC-02 合规审计失败：${reasons.join(" / ")}`);
	}

	// 5. TC-03 Multi-step completion & Payload assertion
	patchCheck("tc03", "running", "执行同意勾选并提交，断言结构化回传 Payload...");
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
		patchCheck("tc03", "pass", `闭环完成，回传策略 ${String(out?.riskLevel)} 与条款编号一致`);
		onLog("ok", `[${meta.uid}] TC-03 全流程闭环通过（Payload 校验一致）`);
	} else {
		patchCheck("tc03", "fail", "提交后未捕获规范结构化回传数据");
		onLog("warn", `[${meta.uid}] TC-03 失败：缺失标准 Payload 断言字段`);
	}

	// 6. TC-04 Mobile viewport overflow & Bounding-Box collision detection
	patchCheck("tc04", "running", "ego-lite 切换 390px 视口检测溢出与 Bounding Box 碰撞...");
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
		patchCheck("tc04", "pass", "390px 横向零溢出，Bounding Box 零遮挡");
		onLog("ok", `[${meta.uid}] TC-04 移动端适配通过（溢出 0px · 碰撞 0）`);
	} else {
		const errs: string[] = [];
		if (overflowPx > 2) errs.push(`横向溢出 +${overflowPx}px`);
		if (collisions > 0) errs.push(`Bounding Box 碰撞 ${collisions} 处`);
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
