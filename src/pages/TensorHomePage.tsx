import { useCallback, useState } from "react";
import { ChainStatusSection } from "../components/tensorui/ChainStatusSection";
import { CommercialApiSection } from "../components/tensorui/CommercialApiSection";
import { ConsensusLoopSection } from "../components/tensorui/ConsensusLoopSection";
import { HeroSection } from "../components/tensorui/HeroSection";
import { LeaderboardSection } from "../components/tensorui/LeaderboardSection";
import { LiveValidatorSandbox } from "../components/tensorui/LiveValidatorSandbox";
import { ProposalGlossaryModal } from "../components/tensorui/ProposalGlossaryModal";
import { TensorNavbar } from "../components/tensorui/TensorNavbar";

export default function TensorHomePage() {
	const [glossaryOpen, setGlossaryOpen] = useState(false);
	const [auditTrigger, setAuditTrigger] = useState(0);

	const handleLaunchAndAudit = useCallback(() => {
		const el = document.getElementById("sandbox");
		if (el) {
			el.scrollIntoView({ behavior: "smooth", block: "start" });
		}
		window.setTimeout(() => {
			setAuditTrigger((c) => c + 1);
		}, 350);
	}, []);

	return (
		<div className="tui-dot-grid min-h-screen text-[#f1f5f9]">
			<TensorNavbar
				onRunDemo={handleLaunchAndAudit}
				onOpenGlossary={() => setGlossaryOpen(true)}
			/>
			<main>
				<HeroSection
					onLaunchSandbox={handleLaunchAndAudit}
					onOpenGlossary={() => setGlossaryOpen(true)}
				/>
				<ChainStatusSection />
				<div className="mx-auto max-w-6xl px-4 pb-3 text-sm text-slate-300 sm:px-6">
					以下为交互原型：沙盒、贡献者排名与激励数值均为示例，不是链上结果。
				</div>
				<LiveValidatorSandbox externalTriggerCount={auditTrigger} />
				<ConsensusLoopSection />
				<LeaderboardSection />
				<CommercialApiSection onOpenGlossary={() => setGlossaryOpen(true)} />
			</main>
			<ProposalGlossaryModal
				open={glossaryOpen}
				onClose={() => setGlossaryOpen(false)}
			/>
		</div>
	);
}
