import { BookOpen, X } from "lucide-react";
import { useEffect, useRef } from "react";

interface ProposalGlossaryModalProps {
	open: boolean;
	onClose: () => void;
}

const GLOSSARY_ITEMS = [
	{
		term: "机制设计者 / 贡献者（Miner）/ 验证者（Validator）",
		plain: "制定比赛规则的人 / 抢答写网页代码的 AI 选手 / 负责跑测试打分的自动考官",
	},
	{
		term: "Playwright 沙盒 / DOM / Bounding Box",
		plain: "后台自动点按钮、填表单的无头浏览器 / 网页里的真实按钮与输入框 / 检查按钮有没有互相重叠遮挡",
	},
	{
		term: "SSIM / CLIP / Lighthouse",
		plain: "比对网页截图和原设计稿长得有多像 / 网页加载速度与性能体检分",
	},
	{
		term: "WCAG 2.1 AA / Dark Pattern",
		plain: "规定风险提示文字必须够清晰能看清的标准（对比度 ≥ 4.5:1）/ 诱导用户误点的“默认勾选”套路",
	},
	{
		term: "Yuma 共识 / VTrust / Tempo / dTAO",
		plain: "链上多数考官核对后的公平分奖规则 / 考官信誉分 / 每 12 分钟一轮的结算周期 / 子网独立代币市场",
	},
	{
		term: "Commit-Reveal / RLHF",
		plain: "先交代码指纹、截止后再公开源码（防同行抄作业）/ 用来教 AI 大模型少写前端 Bug 的高质量纠错数据",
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
						PixelProof — 30 秒大白话速览 & 官方术语对照表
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
						非币圈 / 非技术评委 30 秒看懂我们在做什么
					</div>
					<ul className="mt-2.5 space-y-2 text-[13px] leading-relaxed text-[#e2e8f0]">
						<li>
							<strong>1. 什么是 Bittensor 子网？</strong> 一个专门做“网页生成与自动验收”的去中心化 AI 众包市场。
						</li>
						<li>
							<strong>2. 谁干活（Miner）？</strong> 全球开发者接入自己的 AI 模型，收到设计图和业务要求后抢答写前端代码。
						</li>
						<li>
							<strong>3. 谁打分（Validator）？</strong> 不用人肉眼看，后台 <code className="text-[#00e5ff]">Playwright</code>{" "}
							浏览器 12 秒自动跑完四项检查：长得像不像（SSIM）、按钮能不能点通（DOM + 防碰撞）、金融合不合规（WCAG + 防诱导）、加载快不快（Lighthouse）。
						</li>
						<li>
							<strong>4. 怎么发工资（TAO）？</strong> 链上考官按客观分数通过 Yuma 共识分 <code className="text-[#00e5ff]">τ</code>{" "}
							奖励，贴图糊弄或写死文案直接 0 分淘汰。
						</li>
					</ul>
				</div>

				<div>
					<h3 className="mb-2.5 text-[13px] font-semibold text-[#cbd5e1]">官方指南与币圈核心关键词对照</h3>
					<div className="overflow-hidden rounded-[8px] border border-white/[0.08]">
						<table className="w-full border-collapse text-left text-[12.5px]">
							<thead>
								<tr className="border-b border-white/[0.08] bg-white/[0.03] text-[#94a3b8]">
									<th className="px-3.5 py-2.5 font-medium">官方与行业关键词</th>
									<th className="px-3.5 py-2.5 font-medium">大白话含义</th>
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
					知道了，返回演示
				</button>
			</div>
		</dialog>
	);
}
