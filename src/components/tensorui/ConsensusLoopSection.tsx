import { ArrowRight, Code2, Cpu, Scale } from "lucide-react";
import { useMemo, useState } from "react";
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const SIM_MINERS = [
	{ name: "UID #14 头部贡献者", baseScore: 98.7, isGateValid: true },
	{ name: "UID #89 普通贡献者", baseScore: 81.2, isGateValid: true },
	{ name: "UID #203 作弊/缺陷", baseScore: 34.5, isGateValid: false },
];

export function ConsensusLoopSection() {
	const [beta, setBeta] = useState(6);
	const [threshold, setThreshold] = useState(60);
	const [cheatGateOn, setCheatGateOn] = useState(true);
	const [latencySec, setLatencySec] = useState(8);

	const tauFactor = latencySec <= 12 ? 1 : latencySec <= 30 ? (30 - latencySec) / 18 : 0;

	const simData = useMemo(() => {
		const scored = SIM_MINERS.map((m, idx) => {
			const gate = idx === 2 && cheatGateOn ? 0 : 1;
			const finalScore = idx === 0 ? m.baseScore * tauFactor * gate : m.baseScore * gate;
			return { ...m, finalScore };
		});

		const eligible = scored.filter((s) => s.finalScore >= threshold);
		const denom = eligible.reduce((acc, s) => acc + Math.exp((beta * s.finalScore) / 100), 0);

		return scored.map((s) => {
			const pct =
				s.finalScore >= threshold && denom > 0
					? (Math.exp((beta * s.finalScore) / 100) / denom) * 100
					: 0;
			return {
				name: s.name,
				score: Number(s.finalScore.toFixed(1)),
				taoPct: Number(pct.toFixed(1)),
			};
		});
	}, [beta, threshold, cheatGateOn, tauFactor]);

	const steps = [
		{
			num: "01 · Task Dispatch",
			icon: Cpu,
			title: "验证者出题与动态变异",
			desc: "从开源与脱敏业务设计库抽取 Spec 与状态机契约，经 Synapse 广播并注入随机 TC-05 业务变量，阻断提前背题与静态截图伪装。",
			time: "0–1.5s · Synapse 广播",
		},
		{
			num: "02 · Miner Synthesis",
			icon: Code2,
			title: "贡献者（Miner）竞速交付",
			desc: "全球贡献者接入多模态前端模型，在超时约束内交付可执行 React/HTML 代码；采用 Commit-Reveal 哈希先行提交，防止抄袭同行输出。",
			time: "1.5–7.0s · Commit-Reveal",
		},
		{
			num: "03 · Sandbox & Yuma",
			icon: Scale,
			title: "双引擎仲裁与 Yuma 激励分配",
			desc: "Validator 在隔离沙盒运行 Playwright + Agent 原生 ego-lite 协议完成客观评分，通过 Yuma 共识剔除离群评估者，按 Softmax(β=6) 分配 TAO (τ) 权重。",
			time: "7.0–12.0s · 权重上链",
		},
	];

	return (
		<section id="consensus" className="border-b border-white/[0.08] py-14 sm:py-16">
			<div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
				<div className="font-mono-num text-[12px] font-semibold uppercase tracking-wider text-[#00e5ff]">
					02 / 机制设计与激励闭环 · 12s Consensus Loop
				</div>
				<h2 className="font-headline mt-1.5 text-2xl font-bold text-[#f8fafc] sm:text-3xl">
					机制设计者 · 贡献者 · 验证者：12 秒客观共识与反作弊闭环
				</h2>
				<p className="mt-1.5 max-w-3xl text-[14px] text-[#94a3b8]">
					完整对应子网核心角色分工与博弈防御：Commit-Reveal 防抄袭、TC-05 动态变异防贴图、Yuma 共识与 Softmax 权重分配防评估者偷懒或串谋。
				</p>

				{/* 3 Horizontal Bento Flow Cards */}
				<div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-3">
					{steps.map((st, idx) => {
						const Icon = st.icon;
						return (
							<div
								key={st.num}
								className="pp-card-lift relative flex flex-col justify-between overflow-hidden rounded-[10px] border border-white/[0.08] bg-[#0d1016] p-5"
							>
								<div>
									<div className="flex items-center justify-between">
										<span className="font-mono-num text-[12px] font-semibold text-[#00e5ff]">
											{st.num}
										</span>
										<Icon className="size-4 text-[#00e5ff]" aria-hidden="true" />
									</div>
									<h3 className="font-headline mt-3 text-[17px] font-bold text-[#f8fafc]">{st.title}</h3>
									<p className="mt-2 text-[13px] leading-relaxed text-[#94a3b8]">{st.desc}</p>
								</div>
								<div className="mt-4">
									<div className="mb-3 h-[2px] w-full overflow-hidden rounded-full bg-white/[0.06]">
										<div
											className="pp-pulse-bar h-full w-1/3 rounded-full bg-gradient-to-r from-transparent via-[#00e5ff] to-transparent"
											style={{ animationDelay: `${idx * 0.45}s` }}
										/>
									</div>
									<div className="flex items-center justify-between font-mono-num text-[12px] text-[#10b981]">
										<span>{st.time}</span>
										{idx < 2 ? <ArrowRight className="hidden size-4 text-[#00e5ff]/60 lg:block" aria-hidden="true" /> : null}
									</div>
								</div>
							</div>
						);
					})}
				</div>

				{/* Interactive Softmax & Formula Simulator */}
				<div className="mt-8 grid grid-cols-1 gap-6 rounded-[12px] border border-white/[0.08] bg-[#0d1016] p-5 lg:grid-cols-12">
					<div className="space-y-4 lg:col-span-6">
						<div>
							<div className="font-mono-num text-[12px] text-[#00e5ff]">激励分配模拟器（Softmax + Anti-Cheat Gate）</div>
							<h3 className="font-headline mt-1 text-lg font-bold text-[#f8fafc]">
								调节参数，验证“高质量数据溢价”与“作弊零收益”博弈防御
							</h3>
						</div>

						<div className="rounded-[8px] border border-white/[0.08] bg-[#07080a] p-3 font-mono-num text-[12px] text-[#cbd5e1]">
							S = Gate(0/1) × (0.25·视觉 SSIM + 0.35·交互状态机 + 0.25·金融合规 + 0.15·性能) × τ_speed
						</div>

						<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
							<div>
								<div className="flex justify-between text-[12.5px] text-[#cbd5e1]">
									<label htmlFor="sim-beta">Softmax 锐度系数 β</label>
									<span className="font-mono-num font-bold text-[#00e5ff]">{beta}</span>
								</div>
								<input
									id="sim-beta"
									type="range"
									min={1}
									max={12}
									value={beta}
									onChange={(e) => setBeta(Number(e.target.value))}
									className="mt-1.5 h-1.5 w-full cursor-pointer accent-[#00e5ff]"
								/>
							</div>

							<div>
								<div className="flex justify-between text-[12.5px] text-[#cbd5e1]">
									<label htmlFor="sim-threshold">最低激励阈值 (S ≥ T)</label>
									<span className="font-mono-num font-bold text-[#10b981]">{threshold} 分</span>
								</div>
								<input
									id="sim-threshold"
									type="range"
									min={20}
									max={85}
									step={5}
									value={threshold}
									onChange={(e) => setThreshold(Number(e.target.value))}
									className="mt-1.5 h-1.5 w-full cursor-pointer accent-[#10b981]"
								/>
							</div>

							<div>
								<div className="flex justify-between text-[12.5px] text-[#cbd5e1]">
									<label htmlFor="sim-latency">UID #14 交付延迟 (τ 衰减)</label>
									<span className="font-mono-num font-bold text-[#f8fafc]">
										{latencySec}s (τ={tauFactor.toFixed(2)})
									</span>
								</div>
								<input
									id="sim-latency"
									type="range"
									min={4}
									max={32}
									value={latencySec}
									onChange={(e) => setLatencySec(Number(e.target.value))}
									className="mt-1.5 h-1.5 w-full cursor-pointer accent-[#00e5ff]"
								/>
							</div>

							<div className="flex items-center justify-between rounded-[8px] border border-white/[0.08] bg-[#07080a] px-3 py-2">
								<span className="text-[12.5px] text-[#cbd5e1]">Gate G∈&#123;0,1&#125; 反作弊门控</span>
								<button
									type="button"
									onClick={() => setCheatGateOn((v) => !v)}
									className={`font-mono-num rounded px-2.5 py-1 text-[12px] font-semibold ${
										cheatGateOn
											? "bg-[#10b981]/15 text-[#10b981]"
											: "bg-[#f43f5e]/15 text-[#fda4af]"
									}`}
								>
									{cheatGateOn ? "开启（作弊权重=0）" : "关闭（演示无防御漏洞）"}
								</button>
							</div>
						</div>
					</div>

					{/* Right 6 cols: Live TAO Distribution BarChart */}
					<div className="flex flex-col justify-between rounded-[10px] border border-white/[0.08] bg-[#07080a] p-4 lg:col-span-6">
						<div className="mb-2 flex items-center justify-between font-mono-num text-[12px] text-[#94a3b8]">
							<span>本轮 Yuma 共识 TAO (τ) 权重分配</span>
							<span className="text-[#10b981]">Σ Weights = 100%</span>
						</div>

						<div className="h-[195px] w-full">
							<ResponsiveContainer width="100%" height="100%">
								<BarChart data={simData} layout="vertical" margin={{ top: 6, right: 48, left: 8, bottom: 6 }}>
									<XAxis type="number" domain={[0, 100]} stroke="#64748b" fontSize={12} unit="%" />
									<YAxis dataKey="name" type="category" width={148} stroke="#cbd5e1" fontSize={12} />
									<Tooltip
										contentStyle={{
											backgroundColor: "#0d1016",
											border: "1px solid rgba(255,255,255,0.12)",
											borderRadius: "8px",
											fontSize: "12px",
											color: "#f8fafc",
										}}
										formatter={(value) => [`${String(value ?? 0)}% TAO 奖励`, "分账比例"]}
									/>
									<Bar dataKey="taoPct" radius={[0, 6, 6, 0]} barSize={22}>
										{simData.map((entry, idx) => (
											<Cell
												key={entry.name}
												fill={idx === 0 ? "#00e5ff" : idx === 1 ? "#10b981" : "#f43f5e"}
											/>
										))}
										<LabelList
											dataKey="taoPct"
											position="right"
											formatter={(v) => `${String(v ?? 0)}%`}
											fill="#e2e8f0"
											fontSize={12}
										/>
									</Bar>
								</BarChart>
							</ResponsiveContainer>
						</div>
					</div>
				</div>
			</div>
		</section>
	);
}
