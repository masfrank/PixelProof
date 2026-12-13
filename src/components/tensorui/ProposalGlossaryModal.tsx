import { BookOpen, X } from "lucide-react";
import { useEffect, useRef } from "react";

interface ProposalGlossaryModalProps {
	open: boolean;
	onClose: () => void;
}

const GLOSSARY_ITEMS = [
	{
		term: "我们到底是卖什么的？",
		plain: "卖两样东西：① 卖给 Cursor / v0 / 大模型公司的“设计稿→零 Bug 代码”评测集与 RLHF 纠错数据；② 企业前端直接调 API 生成高还原页面",
	},
	{
		term: "Playwright + Agent 原生 ego-lite 协议",
		plain: "双重自动考官：Playwright 负责自动跑代码校验，ego-lite 像真人一样真点按钮、键盘输入、切手机屏并截图对比",
	},
	{
		term: "Miner（矿工）/ Validator（验证者）",
		plain: "全球派 AI 抢答写网页、赚 TAO 的开发者 / 跑双引擎帮客户打分淘汰作弊的自动考官",
	},
	{
		term: "SSIM / CLIP / DOM / Bounding Box",
		plain: "看长得像不像原图 / 检查是不是真按钮而不是死图片 / 检查手机小屏有没有弹窗挡住按钮",
	},
	{
		term: "WCAG 清晰度 & 防 Dark Pattern",
		plain: "保证风险提示字够清楚（对比度 ≥ 4.5倍），且不允许偷偷帮用户默认勾“同意协议”",
	},
	{
		term: "Yuma 共识 / TAO（τ）/ RLHF",
		plain: "链上多数考官核对后的公平分奖规则 / Bittensor 奖金代币 / 用来把 AI 调教得少写前端 Bug 的训练数据",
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
						PixelProof — 10 秒大白话看懂我们的数据服务平台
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
						一句话讲透：我们是 Bittensor 上的“零 Bug 前端数据服务商平台”
					</div>
					<ul className="mt-2.5 space-y-2 text-[13px] leading-relaxed text-[#e2e8f0]">
						<li>
							<strong>1. 谁来干活？</strong> 全球开发者接上自己的 AI，收到设计图后抢答写出能上线的网页。
						</li>
						<li>
							<strong>2. 谁来验收？</strong> 我们用 <code className="text-[#00e5ff]">Playwright + Agent 原生 ego-lite 协议</code>{" "}
							12 秒自动点一遍、填错号、切手机屏，淘汰拿死图片糊弄的作弊 AI。
						</li>
						<li>
							<strong>3. 谁来买单？</strong>{" "}
							<strong>AI 编程工具厂商（Cursor、v0、大模型公司）</strong>买高质量“设计稿→零 Bug 代码”评测集与 RLHF 数据；<strong>企业前端团队</strong>也可直接调 API 生成页面。
						</li>
					</ul>
				</div>

				<div>
					<h3 className="mb-2.5 text-[13px] font-semibold text-[#cbd5e1]">常见关键词大白话对照</h3>
					<div className="overflow-hidden rounded-[8px] border border-white/[0.08]">
						<table className="w-full border-collapse text-left text-[12.5px]">
							<thead>
								<tr className="border-b border-white/[0.08] bg-white/[0.03] text-[#94a3b8]">
									<th className="px-3.5 py-2.5 font-medium">术语</th>
									<th className="px-3.5 py-2.5 font-medium">大白话意思</th>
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
					知道了，返回试玩
				</button>
			</div>
		</dialog>
	);
}
