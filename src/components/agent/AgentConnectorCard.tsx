import { Activity, AlertTriangle, Radio, WifiOff } from "lucide-react";
import { useState } from "react";
import type { ApiConnectorStatusResp } from "../../api/agent";
import { TERMINOLOGY } from "../../config/brand";
import { Pill } from "../ui";

export function AgentConnectorCard({
	toolName,
	payload,
}: {
	toolName: string;
	payload: ApiConnectorStatusResp;
}) {
	const [showAllRows, setShowAllRows] = useState(false);
	const available = Boolean(payload.available);
	const statusTone = !available
		? "warn"
		: payload.status === "ok"
			? "ok"
			: payload.status === "degraded"
				? "warn"
				: "neutral";
	const statusText = !available
		? "未连接（回退离线快照）"
		: payload.status === "degraded"
			? "部分降级"
			: "已连接";

	const titleMap: Record<string, string> = {
		get_connector_status: "外部数据源连接状态",
		get_connector_sources: "可用数据采集源",
		get_connector_metrics: "实时同步指标",
	};
	const title = titleMap[toolName] || "外部数据连接器";

	return (
		<div data-testid="agent-connector-card" className="@container my-2.5 overflow-hidden rounded-[6px] border border-rule bg-panel">
			<div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule-soft bg-raised/50 px-3.5 py-2">
				<div className="flex min-w-0 items-center gap-2">
					{available ? (
						<Radio className="size-3.5 shrink-0 text-positive" aria-hidden="true" />
					) : (
						<WifiOff className="size-3.5 shrink-0 text-warn" aria-hidden="true" />
					)}
					<span className="truncate text-sm font-semibold text-ink">{title}</span>
				</div>
				<Pill tone={statusTone}>{statusText}</Pill>
			</div>

			<div className="space-y-2.5 p-3.5 text-table">
				{!available ? (
					<div className="flex items-start gap-2.5 rounded-[5px] border border-warn/35 bg-warn-soft/45 px-3 py-2.5 text-ink">
						<AlertTriangle className="mt-0.5 size-4 shrink-0 text-warn" aria-hidden="true" />
						<div className="min-w-0 flex-1 space-y-1.5">
							<div className="font-medium">外部实时连接器暂未就绪，已自动使用系统内最新入库数据。</div>
							{payload.hint || payload.degraded_reason ? (
								<details className="text-table text-quiet">
									<summary className="cursor-pointer select-none hover:text-ink">查看连接详情</summary>
									<div className="mt-1 space-y-0.5 break-words">
										{payload.hint ? <p className="m-0 text-muted">{payload.hint}</p> : null}
										{payload.degraded_reason ? <div>原因：{payload.degraded_reason}</div> : null}
									</div>
								</details>
							) : null}
						</div>
					</div>
				) : (
					<>
						<dl className="grid grid-cols-1 gap-2 @[480px]:grid-cols-3">
							<div className="rounded border border-rule-soft bg-surface px-2.5 py-2">
								<dt className="text-table text-quiet">服务名称</dt>
								<dd className="mt-0.5 font-medium text-ink">{payload.service_name || "Connector Bridge"}</dd>
							</div>
							<div className="rounded border border-rule-soft bg-surface px-2.5 py-2">
								<dt className="text-table text-quiet">访问模式</dt>
								<dd className="mt-0.5 font-medium text-ink">{payload.read_only ? "只读受控" : "读写"}</dd>
							</div>
							<div className="rounded border border-rule-soft bg-surface px-2.5 py-2">
								<dt className="text-table text-quiet">响应延迟</dt>
								<dd className="tnum mt-0.5 font-medium text-ink">
									{payload.latency_ms !== undefined ? `${payload.latency_ms} ms` : "-"}
								</dd>
							</div>
						</dl>

						{payload.sources && payload.sources.length > 0 ? (
							<div className="overflow-hidden rounded border border-rule-soft">
								<div className="wb-scroll-fade-x overflow-x-auto">
									<table className="w-full min-w-[360px] border-collapse text-table">
										<thead className="border-b border-rule-soft bg-raised/60 text-quiet">
											<tr>
												<th className="px-2.5 py-1.5 text-left font-medium">数据源 ID</th>
												<th className="px-2.5 py-1.5 text-left font-medium">名称</th>
												<th className="px-2.5 py-1.5 text-left font-medium">{TERMINOLOGY.groupLabel}</th>
												<th className="px-2.5 py-1.5 text-right font-medium">状态</th>
											</tr>
										</thead>
										<tbody className="divide-y divide-rule-soft">
											{payload.sources.map((s) => (
												<tr key={s.source_id}>
													<td className="tnum px-2.5 py-1.5 font-mono text-ink">{s.source_id}</td>
													<td className="px-2.5 py-1.5 text-ink">{s.name}</td>
													<td className="px-2.5 py-1.5 text-muted">{s.group_name || "-"}</td>
													<td className="px-2.5 py-1.5 text-right text-positive">{s.status || "正常"}</td>
												</tr>
											))}
										</tbody>
									</table>
								</div>
							</div>
						) : null}

						{payload.rows && payload.rows.length > 0 ? (() => {
							const visibleRows = showAllRows ? payload.rows : payload.rows.slice(0, 6);
							const extra = payload.rows.length - 6;
							return (
								<div className="space-y-1.5">
									<div className="flex items-center gap-1.5 text-table text-quiet">
										<Activity className="size-3 text-primary" aria-hidden="true" />
										<span>共同步 {payload.count ?? payload.rows.length} 条实时记录</span>
									</div>
									<div className="overflow-hidden rounded border border-rule-soft">
										<pre className="m-0 max-h-48 overflow-auto bg-surface p-2 font-mono text-table text-ink">
											{JSON.stringify(visibleRows, null, 2)}
										</pre>
										{extra > 0 ? (
											<div className="border-t border-rule-soft bg-surface/60 px-2.5 py-1 text-center">
												<button
													type="button"
													onClick={() => setShowAllRows((v) => !v)}
													className="text-table font-medium text-primary hover:underline"
												>
													{showAllRows ? "收起明细" : `展开其余 ${extra} 条`}
												</button>
											</div>
										) : null}
									</div>
								</div>
							);
						})() : null}
					</>
				)}

				{payload.checked_at ? (
					<div className="flex items-center justify-end border-t border-rule-soft pt-2 text-table text-quiet">
						<span>检查时间 {payload.checked_at.slice(11, 19)}</span>
					</div>
				) : null}
			</div>
		</div>
	);
}
