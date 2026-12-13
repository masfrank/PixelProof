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
						04 / 商业买单与 API 接入 · COMMERCIAL VALUE
					</div>
					<h2 className="font-headline mt-1.5 text-2xl font-bold text-[#f8fafc] sm:text-3xl">
						谁来买单？真实商业价值与一行接入
					</h2>

					<div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
						{/* Left Card: RLHF Dataset Flywheel */}
						<div className="flex flex-col justify-between rounded-[12px] border border-white/[0.08] bg-[#0d1016] p-6 lg:col-span-5">
							<div>
								<div className="inline-flex items-center gap-2 font-mono-num text-[12px] text-[#10b981]">
									<Database className="size-4" aria-hidden="true" />
									<span>大模型与 AI 编程工具 · 买高质量训练数据</span>
								</div>
								<h3 className="font-headline mt-2 text-xl font-bold text-[#f8fafc]">
									RLHF 评测与零 Bug 前端训练数据集飞轮
								</h3>
								<p className="mt-2.5 text-[13.5px] leading-relaxed text-[#94a3b8]">
									每 12 秒一轮产出的验证样本，都经过 Playwright 沙盒与金融合规审计。Cursor、v0 及基座模型厂商直接采购这些“设计稿 + 零 Bug 代码 + 报错归因”数据，用来微调模型减少前端 Bug。
								</p>

								<div className="mt-5 rounded-[10px] border border-white/[0.08] bg-[#07080a] p-4">
									<div className="font-mono-num text-[12px] text-[#94a3b8]">已验收可交易样本（设计稿 + 合规代码对）</div>
									<div className="font-mono-num mt-1 text-3xl font-bold text-[#00e5ff]">
										{datasetCount.toLocaleString("en-US")}
									</div>
									<div className="mt-1 font-mono-num text-[12px] text-[#10b981]">
										+420 组/分钟 · 真实外部收入反哺 dTAO Alpha 池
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
										金融与产品团队 · 一行 API 直接生成合规网页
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
								<span>POST /v1/synthesize · 自动附带 Playwright 合规体检报告</span>
								<span className="text-[#10b981]">200 OK · 平均返回 8.6s</span>
							</div>
						</div>
					</div>
				</div>
			</section>

			{/* Minimal Terminal Footer */}
			<footer className="bg-[#050608] py-8">
				<div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 font-mono-num text-[12px] text-[#94a3b8] sm:px-6 lg:px-8">
					<div>
						Bittensor 网络：Finney / Testnet · PixelProof（赛道一：构建子网 Build a Subnet）· Proof of Intelligence AI Ideathon
					</div>
					<div className="flex items-center gap-5">
						<a href="#sandbox" className="hover:text-[#00e5ff]">
							实时沙盒
						</a>
						<a href="#consensus" className="hover:text-[#00e5ff]">
							激励公式
						</a>
						<button type="button" onClick={onOpenGlossary} className="hover:text-[#00e5ff]">
							30秒速览与术语表
						</button>
					</div>
				</div>
			</footer>
		</>
	);
}
