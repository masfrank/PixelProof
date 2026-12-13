import { m } from "motion/react";
import { useNavigate } from "react-router-dom";
import { Button } from "../components/ui";
import { T_NORMAL } from "../lib/motion";

export default function NotFound() {
	const navigate = useNavigate();
	return (
		<m.div
			initial={{ opacity: 0, y: 8 }}
			animate={{ opacity: 1, y: 0 }}
			transition={T_NORMAL}
			className="mx-auto mt-16 w-full max-w-[420px] border-t border-rule pt-10 text-center"
		>
			<h1 className="font-figure m-0 text-[3.25rem] leading-none font-medium tracking-[-0.03em] text-quiet">404</h1>
			<p className="mt-3 text-body text-muted">页面不存在或无查看权限。</p>
			<div className="mt-6 flex flex-wrap justify-center gap-3">
				<Button variant="primary" onClick={() => navigate("/")}>
					返回总览
				</Button>
				<Button variant="quiet" onClick={() => navigate(-1)}>
					返回上一页
				</Button>
			</div>
		</m.div>
	);
}
