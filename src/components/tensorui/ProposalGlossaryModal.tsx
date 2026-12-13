import { BookOpen, X } from "lucide-react";
import { useEffect, useRef } from "react";

interface ProposalGlossaryModalProps {
	open: boolean;
	onClose: () => void;
}

const GLOSSARY_ITEMS = [
	{
		term: "Bittensor Subnet / 开放竞争",
		plain: "去中心化任务市场：以客观评分替代中心化单模型，激励全球开发者竞速产出更高还原度的前端代码",
	},
	{
		term: "机制设计者 / Miner / Validator",
		plain: "分别对应规则制定（评分契约）、贡献者竞速交卷、验证者沙盒客观打分并上链提交权重",
	},
	{
		term: "Playwright + ego-lite 双引擎",
		plain: "Playwright 执行结构化断言，Agent 原生 ego-lite 协议模拟真人点击、输入与 390px 视口截图巡检",
	},
	{
		term: "SSIM / CLIP / DOM / Bounding Box",
		plain: "像素级与语义视觉还原度量 + 真实交互控件校验 + 窄屏元素碰撞遮挡检测",
	},
	{
		term: "WCAG 2.1 AA & 反 Dark Pattern",
		plain: "强制风险披露文字对比度 ≥ 4.5:1，并拦截诱导性的默认勾选同意协议",
	},
	{
		term: "Yuma 共识 / Commit-Reveal / RLHF",
		plain: "防评估者串谋的链上共识 / 哈希防抄袭机制 / 面向 Cursor、v0 等厂商交付的强化学习对齐数据",
	},
];

export function ProposalGlossaryModal({ open, onClose }: ProposalGlossaryModalProps) {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const lastTriggerRef = useRef<HTMLElement | null>(null);

	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;

		if (open && !dialog.open) {
			lastTriggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
			const prevOverflow = document.body.style.overflow;
			document.body.style.overflow = "hidden";
			dialog.showModal();
			return () => {
				document.body.style.overflow = prevOverflow;
			};
		}

		if (!open && dialog.open) {
			dialog.close();
			lastTriggerRef.current?.focus();
			lastTriggerRef.current = null;
		}
		return undefined;
	}, [open]);

	return (
		<dialog
			ref={dialogRef}
			onCancel={(e) => {
				e.preventDefault();
				onClose();
			}}
			onClick={(e) => {
				if (e.target === dialogRef.current) onClose();
			}}
			aria-labelledby="glossary-title"
			className="wb-dialog m-auto w-[min(94vw,760px)] rounded-[12px] border border-white/[0.14] bg-[#0b0e14] p-0 text-[#f1f5f9] shadow-2xl"
		>
			<div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
				<div className="flex items-center gap-2.5">
					<BookOpen className="size-4 text-[#00e5ff]" aria-hidden="true" />
					<h2 id="glossary-title" className="font-headline text-base font-bold text-[#f8fafc]">
						PixelProof — 评委速览（Proof of Intelligence: AI Ideathon）
					</h2>
				</div>
				<button
					type="button"
					onClick={onClose}
					aria-label="关闭速览弹窗"
					className="inline-flex size-8 items-center justify-center rounded-[6px] border border-white/[0.1] text-[#94a3b8] hover:bg-white/[0.06] hover:text-[#f8fafc]"
				>
					<X className="size-4" />
				</button>
			</div>

			<div className="max-h-[75vh] space-y-5 overflow-y-auto p-5">
				<div className="rounded-[10px] border border-[#00e5ff]/25 bg-[#00e5ff]/[0.06] p-4">
					<div className="font-mono-num text-[12px] font-semibold text-[#00e5ff]">
						紧扣「赛道一：构建子网（Build a Subnet）」四大评审维度
					</div>
					<ul className="mt-2.5 space-y-2 text-[13px] leading-relaxed text-[#e2e8f0]">
						<li>
							<strong>1. 成果价值（30%）：</strong> 产出稀缺、可验证的“设计稿 → 零 Bug 前端代码”评测集与 RLHF 数据，卖给 Cursor / v0 / 大模型公司，并向企业开放 API。
						</li>
						<li>
							<strong>2. 激励与防作弊（30%）：</strong> Gate 反作弊门控 + TC-05 动态变异拦截静态贴图，Commit-Reveal 防抄袭，Yuma 共识 + Softmax(β=6) 分配 TAO (τ) 并防验证者串谋。
						</li>
						<li>
							<strong>3. 技术架构（20%）：</strong> 机制设计者定义评分契约，贡献者（Miner）按 I/O 竞速交付，验证者（Validator）用 <code className="text-[#00e5ff]">Playwright + Agent 原生 ego-lite 协议</code> 12 秒客观出分。
						</li>
						<li>
							<strong>4. 演示闭环（20%）：</strong> 本页即完整可运行 MVP——支持切换 3 类金融/窄屏用例、注入动态变异、实测 3 位 Miner 并动态模拟激励权重。
						</li>
					</ul>
				</div>

				<div>
					<h3 className="mb-2.5 text-[13px] font-semibold text-[#cbd5e1]">比赛与 Bittensor 核心关键词对照（兼顾币圈与非币圈评委）</h3>
					<div className="overflow-hidden rounded-[8px] border border-white/[0.08]">
						<table className="w-full border-collapse text-left text-[12.5px]">
							<thead>
								<tr className="border-b border-white/[0.08] bg-white/[0.03] text-[#94a3b8]">
									<th className="px-3.5 py-2.5 font-medium">核心概念</th>
									<th className="px-3.5 py-2.5 font-medium">机制与业务解释</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-white/[0.06]">
								{GLOSSARY_ITEMS.map((row) => (
									<tr key={row.term} className="hover:bg-white/[0.02]">
										<td className="px-3.5 py-2.5 font-medium text-[#00e5ff]">{row.term}</td>
										<td className="px-3.5 py-2.5 text-[#cbd5e1]">{row.plain}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</div>
			</div>

			<div className="flex items-center justify-between border-t border-white/[0.08] bg-[#07090d] px-5 py-3 text-[12px] text-[#94a3b8]">
				<span>赛道一 · Build a Subnet（Proof of Intelligence AI Ideathon）</span>
				<button
					type="button"
					onClick={onClose}
					className="rounded-[6px] bg-[#00e5ff] px-3.5 py-1.5 text-[12px] font-semibold text-[#041216] hover:bg-[#38efff]"
				>
					知道了，返回实时验证沙盒
				</button>
			</div>
		</dialog>
	);
}
