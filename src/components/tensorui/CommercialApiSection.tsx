import { Check, Copy, Database, Terminal } from "lucide-react";
import { useEffect, useState } from "react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";

type CodeLang = "curl" | "python" | "ts";

const RLHF_TREND = [
	{ day: "D1", pairs: 820 },
	{ day: "D2", pairs: 960 },
	{ day: "D3", pairs: 1120 },
	{ day: "D4", pairs: 1250 },
	{ day: "D5", pairs: 1390 },
	{ day: "D6", pairs: 1483 },
];

const SNIPPETS: Record<CodeLang, string> = {
	curl: `curl -X POST https://api.pixelproof.network/v1/synthesize \\
  -H "Authorization: Bearer pp_live_98a7f2c1" \\
  -H "Content-Type: application/json" \\
  -d '{
    "figma_url": "https://figma.com/file/fin_onboarding_v4",
    "domain": "financial_onboarding",
    "verifier": ["playwright", "ego-lite"],
    "compliance": ["wcag_aa_4_5", "no_dark_pattern"],
    "timeout_sec": 12
  }'`,
	python: `import requests

res = requests.post(
    "https://api.pixelproof.network/v1/synthesize",
    headers={"Authorization": "Bearer pp_live_98a7f2c1"},
    json={
        "figma_url": "https://figma.com/file/fin_onboarding_v4",
        "domain": "financial_onboarding",
        "verifier": ["playwright", "ego-lite"],
        "compliance": ["wcag_aa_4_5", "no_dark_pattern"],
        "timeout_sec": 12,
    },
    timeout=15,
)
print(res.json()["verified_react_code"])`,
	ts: `const res = await fetch("https://api.pixelproof.network/v1/synthesize", {
  method: "POST",
  headers: {
    "Authorization": "Bearer pp_live_98a7f2c1",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    figma_url: "https://figma.com/file/fin_onboarding_v4",
    domain: "financial_onboarding",
    verifier: ["playwright", "ego-lite"],
    compliance: ["wcag_aa_4_5", "no_dark_pattern"],
    timeout_sec: 12,
  }),
});
const { verifiedReactCode, auditReport } = await res.json();`,
};

export function CommercialApiSection({ onOpenGlossary }: { onOpenGlossary: () => void }) {
	const [lang, setLang] = useState<CodeLang>("curl");
	const [copied, setCopied] = useState(false);
	const [datasetCount, setDatasetCount] = useState(1482910);

	useEffect(() => {
		const t = window.setInterval(() => {
			setDatasetCount((c) => c + 3);
		}, 2500);
		return () => window.clearInterval(t);
	}, []);

	const copyCode = () => {
		void navigator.clipboard?.writeText(SNIPPETS[lang]).catch(() => undefined);
		setCopied(true);
		window.setTimeout(() => setCopied(false), 1500);
	};

	return (
		<>
			<section id="commercial" className="border-b border-white/[0.08] py-14 sm:py-16">
				<div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
					<div className="font-mono-num text-[12px] font-semibold uppercase tracking-wider text-[#00e5ff]">
						04 / 商业模式与市场依据 · 数据服务商闭环
					</div>
					<h2 className="font-headline mt-1.5 text-2xl font-bold text-[#f8fafc] sm:text-3xl">
						商业闭环：AI 编程大厂采购可验证数据，企业直连子网 API
					</h2>

					<div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
						{/* Left Card: Data Service Platform for AI Coding Labs */}
						<div className="flex flex-col justify-between rounded-[12px] border border-[#00e5ff]/30 bg-[#0d1016] p-6 lg:col-span-5">
							<div>
								<div className="inline-flex items-center gap-2 font-mono-num text-[12px] text-[#10b981]">
									<Database className="size-4" aria-hidden="true" />
									<span>核心买单方 1 · Cursor / v0 / 大模型厂商</span>
								</div>
								<h3 className="font-headline mt-2 text-xl font-bold text-[#f8fafc]">
									稀缺可验证的“设计稿 → 零 Bug 代码”评测集与 RLHF 数据
								</h3>
								<p className="mt-2.5 text-[13.5px] leading-relaxed text-[#94a3b8]">
									PixelProof 本质是去中心化前端数据服务商平台：每轮由 Playwright + Agent 原生 ego-lite 协议产出的三元组（原始设计稿 + 通过验证的代码 + 失败负样本与诊断日志），直接供应给 Cursor、v0 及基座模型团队用于 Benchmark 评测与强化学习（RLHF）。
								</p>

								<div className="mt-5 rounded-[10px] border border-white/[0.08] bg-[#07080a] p-4">
									<div className="font-mono-num text-[12px] text-[#94a3b8]">累计沉淀可验证数据样本（设计稿 + 零 Bug 代码 + 诊断日志）</div>
									<div className="font-mono-num mt-1 text-3xl font-bold text-[#00e5ff]">
										{datasetCount.toLocaleString("en-US")}
									</div>
									<div className="mt-1 font-mono-num text-[12px] text-[#10b981]">
										+420 样本/分钟 · 商业收入反哺子网 τ 激励池
									</div>
								</div>
							</div>

							<div className="mt-4 h-[110px] w-full">
								<ResponsiveContainer width="100%" height="100%">
									<AreaChart data={RLHF_TREND} margin={{ top: 6, right: 8, left: 8, bottom: 0 }}>
										<XAxis dataKey="day" stroke="#64748b" fontSize={11} padding={{ left: 14, right: 14 }} />
										<Tooltip
											contentStyle={{
												backgroundColor: "#0d1016",
												border: "1px solid rgba(255,255,255,0.12)",
												borderRadius: "6px",
												fontSize: "12px",
											}}
											formatter={(v) => [`${String(v ?? 0)}k 样本`, "累计规模"]}
										/>
										<Area
											type="monotone"
											dataKey="pairs"
											stroke="#00e5ff"
											strokeWidth={2}
											fill="#00e5ff"
											fillOpacity={0.14}
										/>
									</AreaChart>
								</ResponsiveContainer>
							</div>
						</div>

						{/* Right Card: API Terminal Playground */}
						<div className="flex flex-col overflow-hidden rounded-[12px] border border-white/[0.08] bg-[#040608] lg:col-span-7">
							<div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0d1016] px-4 py-3">
								<div className="flex items-center gap-2">
									<Terminal className="size-4 text-[#00e5ff]" aria-hidden="true" />
									<span className="text-[13.5px] font-semibold text-[#f8fafc]">
										核心买单方 2 · 企业前端团队调用子网生成 API
									</span>
								</div>

								<div className="flex items-center gap-2">
									<div className="inline-flex rounded-[6px] border border-white/[0.08] bg-[#07080a] p-0.5 font-mono-num text-[12px]">
										{[
											{ id: "curl" as const, label: "cURL" },
											{ id: "python" as const, label: "Python" },
											{ id: "ts" as const, label: "TypeScript" },
										].map((t) => (
											<button
												key={t.id}
												type="button"
												onClick={() => setLang(t.id)}
												className={`rounded-[4px] px-2.5 py-1 transition-colors ${
													lang === t.id ? "bg-[#00e5ff] font-semibold text-[#041216]" : "text-[#94a3b8] hover:text-[#f8fafc]"
												}`}
											>
												{t.label}
											</button>
										))}
									</div>

									<button
										type="button"
										onClick={copyCode}
										className="inline-flex items-center gap-1 rounded-[6px] border border-white/[0.12] px-2.5 py-1 font-mono-num text-[12px] text-[#cbd5e1] hover:bg-white/[0.06]"
									>
										{copied ? <Check className="size-3.5 text-[#10b981]" /> : <Copy className="size-3.5" />}
										<span>{copied ? "已复制" : "复制"}</span>
									</button>
								</div>
							</div>

							<pre className="flex-1 overflow-x-auto p-5 font-mono-num text-[13px] leading-relaxed text-[#e2e8f0]">
								<code>{SNIPPETS[lang]}</code>
							</pre>

							<div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] bg-[#0b0e14] px-4 py-2.5 font-mono-num text-[12px] text-[#94a3b8]">
								<span>输入设计稿与合规约束，经 Playwright + ego-lite 验完后直接交付高还原代码</span>
								<span className="text-[#10b981]">200 OK · 平均 8.6s 交付</span>
							</div>
						</div>
					</div>
				</div>
			</section>

			{/* Minimal Terminal Footer */}
			<footer className="bg-[#050608] py-8">
				<div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 font-mono-num text-[12px] text-[#94a3b8] sm:px-6 lg:px-8">
					<div>
						PixelProof · Bittensor Build a Subnet · 前端数据服务商平台（Playwright + Agent 原生 ego-lite 协议）· Proof of Intelligence: AI Ideathon
					</div>
					<div className="flex items-center gap-5">
						<a href="#sandbox" className="hover:text-[#00e5ff]">
							验证沙盒
						</a>
						<a href="#consensus" className="hover:text-[#00e5ff]">
							激励与架构
						</a>
						<button type="button" onClick={onOpenGlossary} className="hover:text-[#00e5ff]">
							评委速览
						</button>
					</div>
				</div>
			</footer>
		</>
	);
}
