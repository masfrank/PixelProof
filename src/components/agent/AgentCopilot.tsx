import { useId, useRef } from "react";
import { useDialogController } from "../ui";
import { AgentCopilotWorkspace } from "./AgentCopilotWorkspace";

export function AgentCopilot({ open, onClose }: { open: boolean; onClose: () => void }) {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const titleId = useId();
	const rendered = useDialogController(dialogRef, open, onClose);

	return (
		<dialog
			ref={dialogRef}
			{...({ closedby: "any" } as Record<string, string>)}
			aria-labelledby={titleId}
			className="wb-drawer m-0 ml-auto h-dvh w-full max-w-[560px] overflow-hidden border-y-0 border-r-0 border-l border-rule bg-panel p-0 text-ink shadow-[-16px_0_48px_color-mix(in_oklab,var(--color-ink)_16%,transparent)]"
		>
			{rendered ? <AgentCopilotWorkspace mode="drawer" active={open} titleId={titleId} onClose={onClose} /> : null}
		</dialog>
	);
}
