import { Check, Copy } from "lucide-react";
import { useMemo, useState } from "react";
import { LEADERBOARD_ROWS } from "../../data/tensorui/miners";

type FilterMode = "all" | "ssim" | "streak";

export function LeaderboardSection() {
	const [filter, setFilter] = useState<FilterMode>("all");
	const [copiedUid, setCopiedUid] = useState<number | null>(null);

	const rows = useMemo(() => {
		const copy = [...LEADERBOARD_ROWS];
		if (filter === "ssim") return copy.sort((a, b) => b.ssim - a.ssim);
		if (filter === "streak") return copy.sort((a, b) => b.zeroBugStreak - a.zeroBugStreak);
		return copy;
	}, [filter]);

	const handleCopy = (uid: number, fullHotkey: string) => {
		void navigator.clipboard?.writeText(fullHotkey).catch(() => undefined);
		setCopiedUid(uid);
		window.setTimeout(() => setCopiedUid((cur) => (cur === uid ? null : cur)), 1500);
	};

	return (
		<section id="leaderboard" className="border-b border-white/[0.08] py-14 sm:py-16">
			<div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
				<div className="flex flex-wrap items-end justify-between gap-4">
					<div>
						<div className="font-mono-num text-[12px] font-semibold uppercase tracking-wider text-[#00e5ff]">
							03 / Subnet Metagraph · 开放竞争实时排行
						</div>
						<h2 className="font-headline mt-1.5 text-2xl font-bold text-[#f8fafc] sm:text-3xl">
							子网 Metagraph 贡献者榜：客观质量决定 TAO (τ) 排放
						</h2>
					</div>

					<div className="inline-flex rounded-[8px] border border-white/[0.08] bg-[#0d1016] p-1">
						{[
							{ id: "all" as const, label: "全部贡献者" },
							{ id: "ssim" as const, label: "视觉还原优先" },
							{ id: "streak" as const, label: "连续零 Bug" },
						].map((tab) => (
							<button
								key={tab.id}
								type="button"
								onClick={() => setFilter(tab.id)}
								className={`rounded-[6px] px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
									filter === tab.id ? "bg-[#00e5ff] text-[#041216] font-semibold" : "text-[#94a3b8] hover:text-[#f8fafc]"
								}`}
							>
								{tab.label}
							</button>
						))}
					</div>
				</div>

				<div className="mt-6 overflow-x-auto rounded-[10px] border border-white/[0.08] bg-[#0d1016]">
					<table className="w-full min-w-[820px] border-collapse text-left text-[13px]">
						<thead>
							<tr className="border-b border-white/[0.08] bg-[#0a0c10] font-mono-num text-[12px] text-[#94a3b8]">
								<th className="px-4 py-3 font-medium">Rank</th>
								<th className="px-4 py-3 font-medium">UID</th>
								<th className="px-4 py-3 font-medium">Hotkey</th>
								<th className="px-4 py-3 font-medium">模型与架构</th>
								<th className="px-4 py-3 font-medium">SSIM 还原度</th>
								<th className="px-4 py-3 font-medium">沙盒通过率</th>
								<th className="px-4 py-3 font-medium">Incentive 权重</th>
								<th className="px-4 py-3 text-right font-medium">日释放 (Daily τ)</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-white/[0.06] font-mono-num">
							{rows.map((r, i) => (
								<tr key={r.uid} className="transition-colors hover:bg-white/[0.02]">
									<td className="px-4 py-3 text-[#cbd5e1]">#{String(i + 1).padStart(2, "0")}</td>
									<td className="px-4 py-3 font-bold text-[#f8fafc]">UID {r.uid}</td>
									<td className="px-4 py-3 text-[#94a3b8]">
										<button
											type="button"
											onClick={() => handleCopy(r.uid, r.fullHotkey)}
											className="inline-flex items-center gap-1.5 hover:text-[#00e5ff]"
											title="点击复制完整 Hotkey"
										>
											<span>{r.hotkey}</span>
											{copiedUid === r.uid ? (
												<Check className="size-3.5 text-[#10b981]" aria-hidden="true" />
											) : (
												<Copy className="size-3.5 opacity-60" aria-hidden="true" />
											)}
										</button>
									</td>
									<td className="px-4 py-3 text-[#e2e8f0]">{r.modelStack}</td>
									<td className={`px-4 py-3 ${r.ssim >= 95 ? "text-[#10b981]" : "text-[#cbd5e1]"}`}>
										{r.ssim.toFixed(1)}%
									</td>
									<td className={`px-4 py-3 ${r.passRate === 0 ? "text-[#f43f5e]" : "text-[#10b981]"}`}>
										{r.passRate.toFixed(1)}%
									</td>
									<td className="px-4 py-3">
										<div className="flex items-center gap-2.5">
											<span className="w-14 text-[#cbd5e1]">{r.incentive.toFixed(4)}</span>
											<span className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
												<span
													className="block h-full bg-[#00e5ff]"
													style={{ width: `${Math.min(100, (r.incentive / 0.25) * 100)}%` }}
												/>
											</span>
										</div>
									</td>
									<td className={`px-4 py-3 text-right font-semibold ${r.dailyTao > 0 ? "text-[#00e5ff]" : "text-[#f43f5e]"}`}>
										τ {r.dailyTao.toFixed(2)}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</div>
		</section>
	);
}
