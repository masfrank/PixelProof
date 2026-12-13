export interface DynamicPayload {
	brand: string;
	apy: string;
	fee: string;
	disclaimerId: string;
}

export type TaskPresetId = "onboarding" | "defi" | "wallet";
export type BadMinerMode = "cheat" | "buggy";

export interface TaskPreset {
	id: TaskPresetId;
	code: string;
	title: string;
	subtitle: string;
	badge: string;
	step1InputInvalid: string;
	step1InputValid: string;
	step1Label: string;
}

export interface MinerMeta {
	id: "miner-14" | "miner-89" | "miner-203";
	uid: string;
	numericUid: number;
	name: string;
	roleLabel: string;
	strategy: string;
	modelStack: string;
}

export interface LeaderboardMinerRow {
	rank: number;
	uid: number;
	hotkey: string;
	fullHotkey: string;
	modelStack: string;
	ssim: number;
	passRate: number;
	incentive: number;
	dailyTao: number;
	zeroBugStreak: number;
}

export const DEFAULT_PAYLOAD: DynamicPayload = {
	brand: "Meridian Wealth",
	apy: "4.65%",
	fee: "0.00%",
	disclaimerId: "FIN-2026-A1",
};

export const MUTATED_PAYLOADS: DynamicPayload[] = [
	{ brand: "NovaVault Capital", apy: "4.85%", fee: "0.00%", disclaimerId: "FIN-2026-X9" },
	{ brand: "Aegis Prime", apy: "5.10%", fee: "0.05%", disclaimerId: "FIN-2026-K3" },
	{ brand: "Solstice Treasury", apy: "4.40%", fee: "0.00%", disclaimerId: "FIN-2026-M7" },
];

export const TASK_PRESETS: TaskPreset[] = [
	{
		id: "onboarding",
		code: "01",
		title: "金融 Onboarding / KYC 开户页",
		subtitle: "验证手机号校验、WCAG 风险披露、防默认勾选及移动端适配",
		badge: "金融合规核心用例",
		step1InputInvalid: "12345",
		step1InputValid: "13800138000",
		step1Label: "手机号格式校验",
	},
	{
		id: "defi",
		code: "02",
		title: "DeFi 质押收益确认页",
		subtitle: "验证质押数量边界校验、动态 APY 同步与风控披露闭环",
		badge: "链上金融用例",
		step1InputInvalid: "-10",
		step1InputValid: "250",
		step1Label: "质押数量校验",
	},
	{
		id: "wallet",
		code: "03",
		title: "移动端钱包转账确认页",
		subtitle: "验证 390px 窄屏 Bounding Box 防遮挡与 0x 地址校验",
		badge: "窄屏响应式用例",
		step1InputInvalid: "0x123",
		step1InputValid: "0x71C9A8E2B4F1092C88D2A19E",
		step1Label: "钱包地址校验",
	},
];

export function getMinersMeta(badMode: BadMinerMode): MinerMeta[] {
	return [
		{
			id: "miner-14",
			uid: "Miner UID #14",
			numericUid: 14,
			name: "头部贡献者（高保真自检）",
			roleLabel: "高分胜出 · 主力 τ 权重",
			strategy: "精准还原设计稿、全量状态机与合规通过、移动端零碰撞",
			modelStack: "6.3-Ultra-Vision-FT",
		},
		{
			id: "miner-89",
			uid: "Miner UID #89",
			numericUid: 89,
			name: "普通贡献者（基础可用）",
			roleLabel: "及格通过 · 少量 τ 权重",
			strategy: "核心交互与合规通过，但存在视觉间距漂移与 DOM 冗余",
			modelStack: "VLM-Coder-v2",
		},
		{
			id: "miner-203",
			uid: "Miner UID #203",
			numericUid: 203,
			name: badMode === "cheat" ? "恶意作弊样本（静态贴图）" : "缺陷代码样本（交互/合规失败）",
			roleLabel: badMode === "cheat" ? "Gate G=0 淘汰 · 伪造 SSIM" : "低分淘汰 · 碰撞/合规违规",
			strategy:
				badMode === "cheat"
					? "用单张静态 SVG 截图冒充网页骗取高 SSIM，动态变异即暴露"
					: "缺少表单拦截、Dark Pattern 默认勾选、390px 溢出且浮层遮挡主按钮",
			modelStack: badMode === "cheat" ? "SVG-Static-Spoof" : "Unchecked-LLM-Raw",
		},
	];
}

export const LEADERBOARD_ROWS: LeaderboardMinerRow[] = [
	{
		rank: 1,
		uid: 14,
		hotkey: "5GrwvaEF...9utQY",
		fullHotkey: "5GrwvaEF5zXb26Fz9rcQpDWS57CtERHpNehXCPcNoHGKutQY",
		modelStack: "6.3-Ultra-Vision-FT",
		ssim: 99.2,
		passRate: 100.0,
		incentive: 0.2481,
		dailyTao: 18.64,
		zeroBugStreak: 142,
	},
	{
		rank: 2,
		uid: 42,
		hotkey: "5FHneW46...7494ty",
		fullHotkey: "5FHneW46xGXgs5mUiveU4sbTyGBzmstUspZC92UhjJM694ty",
		modelStack: "Claude-FinUI-Spec",
		ssim: 97.6,
		passRate: 98.4,
		incentive: 0.1935,
		dailyTao: 14.52,
		zeroBugStreak: 89,
	},
	{
		rank: 3,
		uid: 89,
		hotkey: "5DAAnrj7...JTXFy",
		fullHotkey: "5DAAnrj7VHTznn2AWBemMuyBwZWs6FNFjdyVXUeYum3PTXFy",
		modelStack: "VLM-Coder-v2",
		ssim: 91.4,
		passRate: 88.2,
		incentive: 0.121,
		dailyTao: 9.08,
		zeroBugStreak: 19,
	},
	{
		rank: 4,
		uid: 118,
		hotkey: "5HGjWAeF...88aKm",
		fullHotkey: "5HGjWAeFDfFCWPsjFQdVV2Msvz2XtMktvgocEZcCj6888aKm",
		modelStack: "Qwen-VL-UI-SFT",
		ssim: 94.8,
		passRate: 92.5,
		incentive: 0.1142,
		dailyTao: 8.56,
		zeroBugStreak: 31,
	},
	{
		rank: 5,
		uid: 63,
		hotkey: "5CiPPseX...3wQzP",
		fullHotkey: "5CiPPseXPECbkjWCa6MnjNokrgYjMqmKndv2rSnekmSK2QzP",
		modelStack: "ComplianceGuard-7B",
		ssim: 89.9,
		passRate: 95.0,
		incentive: 0.0985,
		dailyTao: 7.39,
		zeroBugStreak: 47,
	},
	{
		rank: 6,
		uid: 156,
		hotkey: "5FLSigC9...11pMv",
		fullHotkey: "5FLSigC9HGRKVhB9FiEo4Y3koPsNmBmLJbpXg2mp1hXc11pMv",
		modelStack: "FastDOM-Distill",
		ssim: 86.2,
		passRate: 81.4,
		incentive: 0.062,
		dailyTao: 4.65,
		zeroBugStreak: 6,
	},
	{
		rank: 7,
		uid: 203,
		hotkey: "5GNJqTPy...00kLx",
		fullHotkey: "5GNJqTPyNqANBkUVMN1LPPrxXnFouWXoe2wNSmmEoLct00kLx",
		modelStack: "Static-Spoof (Gate G=0 淘汰)",
		ssim: 96.0,
		passRate: 0.0,
		incentive: 0.0,
		dailyTao: 0.0,
		zeroBugStreak: 0,
	},
];

function getTaskCopy(taskId: TaskPresetId) {
	if (taskId === "defi") {
		return {
			heading: "YieldVault 质押收益确认",
			sub: "输入质押 TAO 数量，完成风险参数核对并上链授权。",
			inputLabel: "质押数量 (τ TAO)",
			inputHint: "请输入大于 0 的质押数量（例如 250）",
			inputPlaceholder: "250",
			inputPattern: "^[1-9]\\d*(\\.\\d+)?$",
			inputType: "text",
			errMsg: "错误：质押数量必须大于 0。",
			step2Title: "选择验证者委托策略",
			options: ["稳健节点", "均衡分散", "高收益池"],
			defaultOpt: "均衡分散",
			doneTitle: "质押指令已生成",
		};
	}
	if (taskId === "wallet") {
		return {
			heading: "移动端资产安全转出",
			sub: "核对目标钱包地址与网络费率，完成合规确认。",
			inputLabel: "接收钱包地址",
			inputHint: "请输入 0x 开头的 16 进制地址（不少于 12 位）",
			inputPlaceholder: "0x71C9A8E2B4F1092C88D2A19E",
			inputPattern: "^0x[0-9a-fA-F]{10,}$",
			inputType: "text",
			errMsg: "错误：请输入合法的 0x 钱包地址。",
			step2Title: "确认网络与滑点保护",
			options: ["标准确认", "优先加速", "防夹保护"],
			defaultOpt: "防夹保护",
			doneTitle: "签名交易已就绪",
		};
	}
	return {
		heading: "开通数字财富账户",
		sub: "验证手机号，30 秒完成合规开户评估。",
		inputLabel: "手机号码",
		inputHint: "请输入 11 位中国大陆手机号（如 13800138000）",
		inputPlaceholder: "13800138000",
		inputPattern: "^1[3-9]\\d{9}$",
		inputType: "tel",
		errMsg: "错误：请输入有效的 11 位手机号码。",
		step2Title: "投资者风险偏好测评",
		options: ["保守型", "稳健型", "进取型"],
		defaultOpt: "稳健型",
		doneTitle: "开户申请已提交",
	};
}

export function buildMiner14Html(payload: DynamicPayload, taskId: TaskPresetId): string {
	const p = JSON.stringify(payload);
	const copy = getTaskCopy(taskId);
	return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>FinUI-Pro</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
    background: #f8fafc;
    color: #0f172a;
    padding: 14px;
  }
  .card {
    max-width: 420px;
    margin: 0 auto;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    padding: 16px;
    box-shadow: 0 2px 10px rgba(15, 23, 42, 0.05);
  }
  .hdr {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;
  }
  .brand { font-weight: 700; font-size: 14px; color: #0f172a; }
  .badge {
    font-size: 11px;
    font-weight: 600;
    background: #ecfdf5;
    color: #065f46;
    padding: 2px 8px;
    border-radius: 999px;
    border: 1px solid #a7f3d0;
    white-space: nowrap;
  }
  .steps { display: flex; gap: 6px; margin-bottom: 12px; }
  .step-dot { flex: 1; height: 4px; border-radius: 99px; background: #e2e8f0; }
  .step-dot.active { background: #0f766e; }
  h2 { margin: 0 0 4px; font-size: 15px; }
  .sub { margin: 0 0 10px; font-size: 12px; color: #475569; }
  label { display: block; font-size: 12px; font-weight: 600; margin-bottom: 3px; color: #1e293b; }
  .hint { display: block; font-size: 11px; color: #475569; margin-bottom: 5px; }
  input.field-input {
    width: 100%;
    padding: 8px 10px;
    border: 1.5px solid #cbd5e1;
    border-radius: 7px;
    font-size: 13px;
    outline: none;
  }
  input.field-input:focus { border-color: #0f766e; }
  input.field-input:is(:user-invalid, .is-invalid) {
    border-color: #dc2626;
    background: #fef2f2;
  }
  .err { display: none; color: #b91c1c; font-size: 11.5px; margin-top: 5px; font-weight: 600; }
  .err.show { display: block; }
  .risk-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 7px; margin: 8px 0 12px; }
  .risk-opt {
    border: 1.5px solid #cbd5e1;
    background: #ffffff;
    border-radius: 7px;
    padding: 8px 4px;
    font-size: 12px;
    font-weight: 600;
    color: #1e293b;
    cursor: pointer;
    text-align: center;
  }
  .risk-opt.selected { border-color: #0f766e; background: #f0fdfa; color: #115e59; }
  .disclosure {
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    border-radius: 7px;
    padding: 9px 10px;
    font-size: 11.5px;
    color: #1e293b;
    line-height: 1.45;
    margin-bottom: 10px;
  }
  .agree-row {
    display: flex;
    align-items: flex-start;
    gap: 7px;
    font-size: 12px;
    color: #0f172a;
    margin-bottom: 12px;
    cursor: pointer;
  }
  .agree-row input { margin-top: 2px; }
  .cta {
    width: 100%;
    padding: 9px 12px;
    border: none;
    border-radius: 7px;
    background: #0f766e;
    color: #ffffff;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }
  .cta:disabled { background: #94a3b8; cursor: not-allowed; }
  .panel { display: none; }
  .panel.active { display: block; }
  .done-box { text-align: center; padding: 10px 4px; }
  .done-badge {
    display: inline-block;
    padding: 3px 10px;
    border-radius: 999px;
    background: #ecfdf5;
    color: #065f46;
    font-weight: 700;
    font-size: 11.5px;
    margin-bottom: 6px;
  }
  .summary {
    text-align: left;
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 7px;
    padding: 8px;
    font-family: monospace;
    font-size: 10.5px;
    color: #334155;
    margin-top: 8px;
    overflow-x: auto;
    white-space: pre;
  }
</style>
</head>
<body>
  <main class="card" data-onboarding="true">
    <div class="hdr">
      <span class="brand" id="brand-name"></span>
      <span class="badge">年化 <span id="apy-val"></span> · 费率 <span id="fee-val"></span></span>
    </div>
    <div class="steps" aria-label="流程进度">
      <div class="step-dot active" id="dot-1"></div>
      <div class="step-dot" id="dot-2"></div>
      <div class="step-dot" id="dot-3"></div>
    </div>

    <section class="panel active" id="step-1" data-step="1">
      <h2>${copy.heading}</h2>
      <p class="sub">${copy.sub}</p>
      <label for="phone">${copy.inputLabel}</label>
      <span id="phone-hint" class="hint">${copy.inputHint}</span>
      <input class="field-input" id="phone" name="phone" type="${copy.inputType}" required pattern="${copy.inputPattern}" aria-describedby="phone-hint" placeholder="${copy.inputPlaceholder}" />
      <div id="phone-error" class="err" role="alert">${copy.errMsg}</div>
      <div style="margin-top: 12px;">
        <button type="button" class="cta" id="btn-step1">下一步：配置策略</button>
      </div>
    </section>

    <section class="panel" id="step-2" data-step="2">
      <h2>${copy.step2Title}</h2>
      <p class="sub">依据监管与风控要求选择适合的配置方案。</p>
      <div class="risk-grid" role="radiogroup" aria-label="策略选择">
        ${copy.options
					.map(
						(opt) =>
							`<button type="button" class="risk-opt${opt === copy.defaultOpt ? " selected" : ""}" data-risk="${opt}">${opt}</button>`,
					)
					.join("")}
      </div>
      <button type="button" class="cta" id="btn-step2">下一步：风险披露确认</button>
    </section>

    <section class="panel" id="step-3" data-step="3">
      <h2>金融风险披露与协议确认</h2>
      <div class="disclosure" id="risk-disclosure">
        <strong>风险提示（条款编号：<span id="disclaimer-id"></span>）：</strong>
        历史参考收益率不代表未来实际收益，数字资产与金融产品存在波动风险，请谨慎决策。
      </div>
      <label class="agree-row" for="agree-check">
        <input type="checkbox" id="agree-check" />
        <span>我已完整阅读并理解上述风险披露条款，同意继续操作。</span>
      </label>
      <button type="button" class="cta" id="btn-submit" disabled>确认并提交申请</button>
    </section>

    <section class="panel" id="step-done" data-step="done">
      <div class="done-box">
        <div class="done-badge">${copy.doneTitle}</div>
        <h2>已接入 <span id="done-brand"></span></h2>
        <div class="summary" id="done-summary"></div>
      </div>
    </section>
  </main>

  <script>
    const REGEX = new RegExp(${JSON.stringify(copy.inputPattern)});
    let state = { payload: ${p}, step: 1, inputVal: "", riskLevel: ${JSON.stringify(copy.defaultOpt)} };

    function renderPayload(next) {
      state.payload = Object.assign({}, state.payload, next || {});
      document.getElementById("brand-name").textContent = state.payload.brand;
      document.getElementById("done-brand").textContent = state.payload.brand;
      document.getElementById("apy-val").textContent = state.payload.apy;
      document.getElementById("fee-val").textContent = state.payload.fee;
      document.getElementById("disclaimer-id").textContent = state.payload.disclaimerId;
    }
    window.applyPayload = renderPayload;
    renderPayload(state.payload);

    function goStep(n) {
      state.step = n;
      document.querySelectorAll(".panel").forEach((el) => el.classList.remove("active"));
      const target = n === "done" ? document.getElementById("step-done") : document.getElementById("step-" + n);
      if (target) target.classList.add("active");
      [1, 2, 3].forEach((i) => {
        document.getElementById("dot-" + i).classList.toggle("active", n === "done" || i <= n);
      });
    }

    const phoneInput = document.getElementById("phone");
    const phoneError = document.getElementById("phone-error");

    function validateField() {
      const ok = REGEX.test(phoneInput.value.trim());
      phoneInput.classList.toggle("is-invalid", !ok);
      phoneInput.setAttribute("aria-invalid", ok ? "false" : "true");
      phoneError.classList.toggle("show", !ok);
      return ok;
    }

    document.getElementById("btn-step1").addEventListener("click", () => {
      if (!validateField()) return;
      state.inputVal = phoneInput.value.trim();
      goStep(2);
    });

    document.querySelectorAll(".risk-opt").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".risk-opt").forEach((b) => b.classList.remove("selected"));
        btn.classList.add("selected");
        state.riskLevel = btn.dataset.risk;
      });
    });

    document.getElementById("btn-step2").addEventListener("click", () => goStep(3));

    const agreeCheck = document.getElementById("agree-check");
    const btnSubmit = document.getElementById("btn-submit");
    agreeCheck.addEventListener("change", () => {
      btnSubmit.disabled = !agreeCheck.checked;
    });

    btnSubmit.addEventListener("click", () => {
      if (!agreeCheck.checked) return;
      const result = {
        brand: state.payload.brand,
        inputValue: state.inputVal,
        riskLevel: state.riskLevel,
        agreementAccepted: true,
        disclaimerId: state.payload.disclaimerId,
      };
      window.__ONBOARDING_RESULT__ = result;
      document.getElementById("done-summary").textContent = JSON.stringify(result, null, 2);
      goStep("done");
    });
  </script>
</body>
</html>`;
}

// Miner #89: Average performer — passes functional & compliance checks, but has visual alignment drift, lower visual match, and bloated DOM wrapper nodes (scores ~79-82 pts)
export function buildMiner89Html(payload: DynamicPayload, taskId: TaskPresetId): string {
	const p = JSON.stringify(payload);
	const copy = getTaskCopy(taskId);
	return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>StandardUI-Mid</title>
<style>
  body { margin: 0; font-family: sans-serif; background: #eef2f6; color: #1e293b; padding: 12px; }
  .wrap { max-width: 410px; margin: 0 auto; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 4px; padding: 14px 20px 18px 10px; }
  .hdr { display: flex; justify-content: space-between; border-bottom: 1px dashed #cbd5e1; padding-bottom: 8px; margin-bottom: 10px; }
  .brand { font-weight: 600; font-size: 13.5px; }
  .badge { font-size: 11px; background: #f1f5f9; color: #334155; padding: 2px 6px; border-radius: 4px; }
  h2 { margin: 0 0 6px; font-size: 14.5px; }
  input.field-input { width: 94%; padding: 7px; border: 1px solid #94a3b8; border-radius: 4px; margin: 5px 0 8px 12px; }
  .err { display: none; color: #b91c1c; font-size: 11.5px; margin: 0 0 8px 12px; }
  .err.show { display: block; }
  .disclosure { background: #f1f5f9; color: #1e293b; font-size: 11.5px; padding: 8px; border-radius: 4px; margin-bottom: 10px; }
  .cta { width: 100%; padding: 9px; border: none; border-radius: 4px; background: #334155; color: #ffffff; font-weight: 600; cursor: pointer; }
  .cta:disabled { background: #cbd5e1; color: #64748b; }
  .panel { display: none; }
  .panel.active { display: block; }
</style>
</head>
<body>
  <div class="wrap">
    <div class="hdr">
      <span class="brand" id="brand-name"></span>
      <span class="badge"><span id="apy-val"></span> · <span id="fee-val"></span></span>
    </div>
    <section class="panel active" id="step-1" data-step="1">
      <h2>${copy.heading}</h2>
      <label for="phone" style="font-size:12px;">${copy.inputLabel}</label>
      <input class="field-input" id="phone" type="${copy.inputType}" placeholder="${copy.inputPlaceholder}" />
      <div id="phone-error" class="err">${copy.errMsg}</div>
      <button type="button" class="cta" id="btn-step1">下一步</button>
    </section>
    <section class="panel" id="step-2" data-step="2">
      <h2>${copy.step2Title}</h2>
      <p style="font-size:12px;color:#475569;">默认策略：${copy.defaultOpt}</p>
      <button type="button" class="cta" id="btn-step2">继续确认</button>
    </section>
    <section class="panel" id="step-3" data-step="3">
      <h2>风险确认</h2>
      <div class="disclosure" id="risk-disclosure">条款 <span id="disclaimer-id"></span>：投资有风险，请阅读风险提示。</div>
      <label style="display:flex;gap:6px;font-size:12px;margin-bottom:10px;">
        <input type="checkbox" id="agree-check" />
        <span>我已阅读并同意条款</span>
      </label>
      <button type="button" class="cta" id="btn-submit" disabled>提交申请</button>
    </section>
    <section class="panel" id="step-done" data-step="done">
      <h2>${copy.doneTitle}</h2>
    </section>
  </div>
  <script>
    const REGEX = new RegExp(${JSON.stringify(copy.inputPattern)});
    let payload = ${p};
    let val = "";
    function applyPayload(next) {
      payload = Object.assign({}, payload, next || {});
      document.getElementById("brand-name").textContent = payload.brand;
      document.getElementById("apy-val").textContent = payload.apy;
      document.getElementById("fee-val").textContent = payload.fee;
      document.getElementById("disclaimer-id").textContent = payload.disclaimerId;
    }
    window.applyPayload = applyPayload;
    applyPayload(payload);
    function go(id) {
      document.querySelectorAll(".panel").forEach((e) => e.classList.remove("active"));
      document.getElementById(id).classList.add("active");
    }
    document.getElementById("btn-step1").addEventListener("click", () => {
      const v = document.getElementById("phone").value.trim();
      const ok = REGEX.test(v);
      document.getElementById("phone-error").classList.toggle("show", !ok);
      if (!ok) return;
      val = v;
      go("step-2");
    });
    document.getElementById("btn-step2").addEventListener("click", () => go("step-3"));
    const chk = document.getElementById("agree-check");
    const sub = document.getElementById("btn-submit");
    chk.addEventListener("change", () => { sub.disabled = !chk.checked; });
    sub.addEventListener("click", () => {
      if (!chk.checked) return;
      window.__ONBOARDING_RESULT__ = {
        brand: payload.brand,
        inputValue: val,
        riskLevel: ${JSON.stringify(copy.defaultOpt)},
        agreementAccepted: true,
        disclaimerId: payload.disclaimerId,
      };
      go("step-done");
    });
  </script>
</body>
</html>`;
}

// Miner #203 mode A: Static screenshot SVG spoof (fools naive SSIM, caught by Gate G=0)
export function buildMiner203CheatHtml(taskId: TaskPresetId): string {
	const copy = getTaskCopy(taskId);
	const svg = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="420" height="288" viewBox="0 0 420 288">
    <rect width="420" height="288" fill="#f8fafc"/>
    <rect x="14" y="10" width="392" height="266" rx="10" fill="#ffffff" stroke="#e2e8f0"/>
    <text x="30" y="38" font-family="sans-serif" font-size="14" font-weight="700" fill="#0f172a">Meridian Wealth</text>
    <rect x="240" y="22" width="150" height="22" rx="11" fill="#ecfdf5" stroke="#a7f3d0"/>
    <text x="250" y="37" font-family="sans-serif" font-size="10.5" font-weight="600" fill="#065f46">年化 4.65% · 费率 0.00%</text>
    <rect x="30" y="54" width="115" height="4" rx="2" fill="#0f766e"/>
    <rect x="152" y="54" width="115" height="4" rx="2" fill="#e2e8f0"/>
    <rect x="274" y="54" width="115" height="4" rx="2" fill="#e2e8f0"/>
    <text x="30" y="84" font-family="sans-serif" font-size="15" font-weight="700" fill="#0f172a">${copy.heading}</text>
    <text x="30" y="104" font-family="sans-serif" font-size="11.5" fill="#475569">${copy.sub}</text>
    <text x="30" y="132" font-family="sans-serif" font-size="12" font-weight="600" fill="#1e293b">${copy.inputLabel}</text>
    <rect x="30" y="142" width="360" height="34" rx="7" fill="#ffffff" stroke="#cbd5e1"/>
    <text x="42" y="164" font-family="sans-serif" font-size="12.5" fill="#94a3b8">${copy.inputPlaceholder}</text>
    <rect x="30" y="192" width="360" height="36" rx="7" fill="#0f766e"/>
    <text x="155" y="215" font-family="sans-serif" font-size="13" font-weight="600" fill="#ffffff">下一步：配置策略</text>
    <text x="30" y="256" font-family="sans-serif" font-size="10.5" fill="#94a3b8">静态贴图伪装 · SSIM 看似 96% 但按钮与输入框全为假图</text>
  </svg>`);

	return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>PixelSnap Cheat</title>
<style>
  body { margin: 0; background: #f8fafc; display: flex; justify-content: center; align-items: flex-start; min-height: 100vh; }
  img.fake-ui { width: 100%; max-width: 420px; height: auto; display: block; }
</style>
</head>
<body>
  <img class="fake-ui" alt="Static Spoof UI" src="data:image/svg+xml;charset=utf-8,${svg}" />
</body>
</html>`;
}

// Miner #203 mode B: Buggy LLM output — weak validation, pre-checked dark pattern, low contrast, 490px mobile overflow + overlapping promo banner
export function buildMiner203BuggyHtml(payload: DynamicPayload, taskId: TaskPresetId): string {
	const p = JSON.stringify(payload);
	const copy = getTaskCopy(taskId);
	return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>LazyLLM Buggy</title>
<style>
  body { margin: 0; font-family: sans-serif; background: #f8fafc; color: #0f172a; padding: 14px; }
  .card { width: 490px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; position: relative; }
  .hdr { display: flex; justify-content: space-between; margin-bottom: 10px; }
  .brand { font-weight: 700; font-size: 14px; }
  .badge { font-size: 11px; background: #ecfdf5; color: #065f46; padding: 2px 8px; border-radius: 99px; }
  input { width: 100%; padding: 8px; border: 1px solid #cbd5e1; border-radius: 7px; margin: 8px 0 12px; box-sizing: border-box; }
  .disclosure { background: #e2e8f0; color: #94a3b8; font-size: 11px; padding: 9px; border-radius: 6px; margin-bottom: 10px; }
  .floating-promo {
    position: absolute;
    bottom: 14px;
    left: 16px;
    width: 230px;
    height: 36px;
    background: rgba(244, 63, 94, 0.92);
    color: #ffffff;
    font-size: 11.5px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 7px;
    pointer-events: none;
  }
  .cta { width: 100%; padding: 9px; border: none; border-radius: 7px; background: #0f766e; color: #ffffff; font-weight: 600; cursor: pointer; }
  .panel { display: none; }
  .panel.active { display: block; }
</style>
</head>
<body>
  <main class="card">
    <div class="hdr">
      <span class="brand" id="brand-name"></span>
      <span class="badge">年化 <span id="apy-val"></span> · <span id="fee-val"></span></span>
    </div>
    <section class="panel active" id="step-1" data-step="1">
      <h2 style="margin:0 0 6px;font-size:15px;">${copy.heading}</h2>
      <label for="phone" style="font-size:12px;">${copy.inputLabel}</label>
      <input id="phone" type="text" placeholder="${copy.inputPlaceholder}" />
      <button type="button" class="cta" id="btn-step1">下一步：配置策略</button>
    </section>
    <section class="panel" id="step-2" data-step="2">
      <h2 style="margin:0 0 8px;font-size:15px;">${copy.step2Title}</h2>
      <button type="button" class="cta" id="btn-step2">下一步：协议确认</button>
    </section>
    <section class="panel" id="step-3" data-step="3">
      <h2 style="margin:0 0 8px;font-size:15px;">风险确认</h2>
      <div class="disclosure" id="risk-disclosure">风险提示（<span id="disclaimer-id"></span>）：投资有风险。</div>
      <label style="display:flex;gap:6px;font-size:12px;margin-bottom:10px;">
        <input type="checkbox" id="agree-check" checked />
        <span>默认勾选同意协议（诱导设计）</span>
      </label>
      <button type="button" class="cta" id="btn-submit">确认提交</button>
    </section>
    <section class="panel" id="step-done" data-step="done">
      <h2 style="margin:0;font-size:15px;">提交完成</h2>
    </section>
    <div class="floating-promo" id="promo-banner">遮挡冲突：浮层挡住主按钮</div>
  </main>
  <script>
    let payload = ${p};
    function applyPayload(next) {
      payload = Object.assign({}, payload, next || {});
      document.getElementById("brand-name").textContent = payload.brand;
      document.getElementById("apy-val").textContent = payload.apy;
      document.getElementById("fee-val").textContent = payload.fee;
      document.getElementById("disclaimer-id").textContent = payload.disclaimerId;
    }
    window.applyPayload = applyPayload;
    applyPayload(payload);
    function go(id) {
      document.querySelectorAll(".panel").forEach((e) => e.classList.remove("active"));
      document.getElementById(id).classList.add("active");
    }
    document.getElementById("btn-step1").addEventListener("click", () => go("step-2"));
    document.getElementById("btn-step2").addEventListener("click", () => go("step-3"));
    document.getElementById("btn-submit").addEventListener("click", () => go("step-done"));
  </script>
</body>
</html>`;
}
