import { ArrowRight, Code2, Cpu, Scale } from "lucide-react";
import { useMemo, useState } from "react";
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const SIM_MINERS = [
	{ name: "UID #14 优等生", baseScore: 98.7, isGateValid: true },
	{ name: "UID #89 普通表现", baseScore: 81.2, isGateValid: true },
	{ name: "UID #203 作弊/翻车", baseScore: 34.5, isGateValid: false },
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
			num: "01",
			icon: Cpu,
			title: "考官出题（Validator 派发任务）",
			desc: "从真实金融客户需求与题库抽取设计稿、动态业务参数（品牌/年化/条款编号）与交互契约，发给全网矿工。",
			time: "T+0.0s → T+1.5s",
		},
		{
			num: "02",
			icon: Code2,
			title: "矿工抢答（Miner 写代码交卷）",
			desc: "全球开发者接入各自多模态大模型与 Agent 工作流，先交加密指纹、再交源码（Commit-Reveal 防同行抄作业）。",
			time: "T+1.5s → T+7.0s",
		},
		{
			num: "03",
			icon: Scale,
			title: "沙盒打分 & 发工资（Yuma 共识分 TAO）",
			desc: "Playwright 沙盒 12 秒验完外观、按钮交互和合规，按及格线与 Softmax 权重把 τ（TAO）奖励分给高分矿工。",
			time: "T+7.0s → T+12.0s · τ 结算",
		},
	];

	return (
		<section id="consensus" className="border-b border-white/[0.08] py-14 sm:py-16">
			<div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
				<div className="font-mono-num text-[12px] font-semibold uppercase tracking-wider text-[#00e5ff]">
					02 / 12 秒共识闭环 · 激励机制（Yuma &amp; Softmax）
				</div>
				<h2 className="font-headline mt-1.5 text-2xl font-bold text-[#f8fafc] sm:text-3xl">
					12 秒一轮：AI 众包市场怎么运转、奖励怎么分？
				</h2>
				<p className="mt-1.5 max-w-3xl text-[14px] text-[#94a3b8]">
					比通用子网 SN54 更进一步：我们不仅比“截图长得像不像”，还用动态参数、状态机和金融合规把作弊矿工彻底踢出分奖池。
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
											{st.num} · 机制闭环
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
							<div className="font-mono-num text-[12px] text-[#00e5ff]">交互式激励公式模拟器（Softmax β={beta}）</div>
							<h3 className="font-headline mt-1 text-lg font-bold text-[#f8fafc]">
								拖动滑块，现场验证“淘汰糊弄 + 奖励优等生 + 防垄断”
							</h3>
						</div>

						<div className="rounded-[8px] border border-white/[0.08] bg-[#07080a] p-3 font-mono-num text-[12px] text-[#cbd5e1]">
							S_i = G_i · (0.25·视觉 + 0.35·交互 + 0.25·合规 + 0.15·性能) · τ_i
						</div>

						<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
							<div>
								<div className="flex justify-between text-[12.5px] text-[#cbd5e1]">
									<label htmlFor="sim-beta">拉大差距系数 (β)</label>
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
									<label htmlFor="sim-threshold">最低及格线</label>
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
									<label htmlFor="sim-latency">UID #14 响应耗时</label>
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
								<span className="text-[12.5px] text-[#cbd5e1]">反作弊 Gate G 开关</span>
								<button
									type="button"
									onClick={() => setCheatGateOn((v) => !v)}
									className={`font-mono-num rounded px-2.5 py-1 text-[12px] font-semibold ${
										cheatGateOn
											? "bg-[#10b981]/15 text-[#10b981]"
											: "bg-[#f43f5e]/15 text-[#fda4af]"
									}`}
								>
									{cheatGateOn ? "开启 (作弊=0)" : "关闭 (演示漏洞)"}
								</button>
							</div>
						</div>
					</div>

					{/* Right 6 cols: Live TAO Distribution BarChart */}
					<div className="flex flex-col justify-between rounded-[10px] border border-white/[0.08] bg-[#07080a] p-4 lg:col-span-6">
						<div className="mb-2 flex items-center justify-between font-mono-num text-[12px] text-[#94a3b8]">
							<span>本轮 TAO (τ) 激励实时分账比例</span>
							<span className="text-[#10b981]">总和 = 100%</span>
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
