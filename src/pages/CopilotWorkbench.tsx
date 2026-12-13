import { AgentCopilotWorkspace } from "../components/agent/AgentCopilotWorkspace";

export default function CopilotWorkbench() {
	return (
		<div className="h-full w-full overflow-hidden">
			<AgentCopilotWorkspace mode="workbench" active />
		</div>
	);
}
