import { FlaskConical, History, Lock, Pencil } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { domainApi, type ApiRuleSimulateResp } from "../api/domain";
import { CardListSkeleton } from "../components/MotionPrimitives";
import { PageHead } from "../components/Shell";
import { AgentRuleSimCard } from "../components/agent/AgentRuleSimCard";
import { Button, Card, Field, Input, Modal, SectionTitle, Select } from "../components/ui";
import { useStore } from "../data/store";
import { cx, formatDateTimeMinute } from "../lib/format";
import { useSafeAutoAnimate } from "../lib/motion";
import { formatRuleDisplayValue } from "../lib/ruleMeta";
import type { RuleConfig } from "../types";

export default function RulesPage() {
	const { rules, saveRule, canEditRules, toast } = useStore();
	const [ruleChanges, setRuleChanges] = useState<
		Array<{ id: number; rule_key: string; name: string; value: string; operator: string; changed_at: string }>
	>([]);
	const [editRule, setEditRule] = useState<RuleConfig | null>(null);
	const [editDraft, setEditDraft] = useState("");
	const [saving, setSaving] = useState(false);
	const [filterKey, setFilterKey] = useState("");
	const [showKeys, setShowKeys] = useState(false);
	const [histLoading, setHistLoading] = useState(false);

	// 沙盒试算状态
	const [simRuleKey, setSimRuleKey] = useState("overrun_multiplier");
	const [simValue, setSimValue] = useState("1.35");
	const [simDays, setSimDays] = useState("7");
	const [simBusy, setSimBusy] = useState(false);
	const [simResult, setSimResult] = useState<ApiRuleSimulateResp | null>(null);

	useEffect(() => {
		if (!rules.length) return;
		let alive = true;
		const timer = window.setTimeout(() => {
			setHistLoading(true);
			void (async () => {
				try {
					const rows: Array<{ id: number; rule_key: string; name: string; value: string; operator: string; changed_at: string }> = [];
					await Promise.all(
						rules.map(async (r) => {
							try {
								const h = await domainApi.ruleHistory(r.rule_key);
								for (const x of h) {
									rows.push({
										id: x.id,
										rule_key: x.rule_key,
										name: r.name,
										value: x.rule_value,
										operator: x.operator_name,
										changed_at: x.updated_at,
									});
								}
							} catch {
								/* ignore single history fetch error */
							}
						}),
					);
					if (!alive) return;
					setRuleChanges(rows.sort((a, b) => (b.changed_at ?? "").localeCompare(a.changed_at ?? "")));
				} finally {
					if (alive) setHistLoading(false);
				}
			})();
		}, 0);
		return () => {
			alive = false;
			window.clearTimeout(timer);
		};
	}, [rules]);

	const visibleChanges = useMemo(
		() => (filterKey ? ruleChanges.filter((c) => c.rule_key === filterKey) : ruleChanges),
		[ruleChanges, filterKey],
	);
	const ruleHistListRef = useSafeAutoAnimate<HTMLDivElement>({
		itemCount: visibleChanges.slice(0, 20).length,
		maxItems: 40,
	});

	const openEditModal = (r: RuleConfig) => {
		setEditRule(r);
		if (r.kind === "percent") {
			setEditDraft(String(Math.round(Number(r.rule_value) * 10000) / 100));
		} else {
			setEditDraft(r.rule_value);
		}
	};

	const handleSaveEdit = async () => {
		if (!editRule || !canEditRules || saving) return;
		let stored = editDraft.trim();
		if (editRule.kind === "toggle") {
			stored = stored === "true" || stored === "1" ? "true" : "false";
		} else {
			const parsed = Number(stored);
			if (!stored || !Number.isFinite(parsed) || parsed < 0) {
				toast(`「${editRule.name}」请输入有效的非负数字`, "warn");
				return;
			}
			if (editRule.kind === "percent") {
				stored = String(Math.round(parsed * 100) / 10000);
			}
		}
		setSaving(true);
		try {
			await saveRule(editRule.rule_key, stored);
			setEditRule(null);
		} catch (e) {
			toast(e instanceof Error ? e.message : "保存规则失败", "warn");
		} finally {
			setSaving(false);
		}
	};

	const runSimulation = async () => {
		if (!simRuleKey || !simValue.trim() || simBusy) return;
		setSimBusy(true);
		try {
			const targetRule = rules.find((r) => r.rule_key === simRuleKey);
			let stored = simValue.trim();
			if (targetRule?.kind === "percent") {
				const n = Number(stored);
				if (Number.isFinite(n)) stored = String(Math.round(n * 100) / 10000);
			}
			const res = await domainApi.simulateRules({
				overrides: { [simRuleKey]: stored },
				days: Number(simDays) || 7,
			});
			setSimResult(res);
		} catch (e) {
			toast(e instanceof Error ? e.message : "规则试算失败", "warn");
		} finally {
			setSimBusy(false);
		}
	};

	const filterRuleName = rules.find((r) => r.rule_key === filterKey)?.name;

	return (
		<div className="flex flex-col gap-5">
			<PageHead
				title="规则中心"
				meta={
					<>
						<span>{rules.length} 个阈值规则</span>
						<span className="h-2.5 w-px bg-rule" />
						<span>支持历史数据沙盒试算与审计追踪</span>
						<span className="h-2.5 w-px bg-rule" />
						{canEditRules ? <span className="text-primary">主管权限 · 可修改</span> : <span className="text-warn">只读 · 仅主管可改</span>}
					</>
				}
			/>

			{!canEditRules ? (
				<div className="flex items-center gap-2 rounded-[6px] border border-warn/25 bg-warn-soft/25 px-3 py-2 text-body text-warn">
					<Lock className="size-4" />
					当前为只读权限，仅业务主管或管理员可修改阈值规则。
				</div>
			) : null}

			<div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px]">
				<div className="flex min-w-0 flex-col gap-5">
					<Card pad={false} className="min-w-0 overflow-hidden">
						<div className="px-5 py-3.5">
							<SectionTitle
								aside={
									<button
										type="button"
										onClick={() => setShowKeys((v) => !v)}
										className={cx("text-sm text-quiet hover:text-ink", showKeys && "text-primary")}
									>
										{showKeys ? "隐藏参数标识" : "显示参数标识"}
									</button>
								}
							>
								阈值规则配置
							</SectionTitle>
						</div>
						<div className="h-px bg-rule" />
						<div className="wb-scroll-shadows overflow-x-auto">
							<table className="w-full min-w-[560px] border-collapse text-table">
								<thead className="border-b border-rule bg-panel text-quiet">
									<tr>
										<th className="px-4 py-2.5 text-left font-medium">规则名称与说明</th>
										<th className="px-3 py-2.5 text-right font-medium">当前阈值</th>
										<th className="px-3 py-2.5 text-center font-medium">状态</th>
										<th className="px-4 py-2.5 text-right font-medium">操作</th>
									</tr>
								</thead>
								<tbody className="divide-y divide-rule-soft">
									{rules.map((r) => (
										<tr key={r.rule_key} className="hover:bg-raised/35">
											<td className="px-4 py-3">
												<div className="flex items-center gap-2 text-body font-medium text-ink">
													<span>{r.name}</span>
													{showKeys ? <code className="text-xs font-normal text-quiet">{r.rule_key}</code> : null}
												</div>
												<div className="mt-1 text-sm leading-5 text-quiet">{r.description}</div>
											</td>
											<td className="tnum px-3 py-3 text-right font-semibold text-ink whitespace-nowrap">
												{formatRuleDisplayValue(r.rule_key, r.rule_value)}
											</td>
											<td className="px-3 py-3 text-center whitespace-nowrap">
												<span className={r.active ? "text-positive font-medium" : "text-quiet"}>{r.active ? "生效" : "停用"}</span>
											</td>
											<td className="px-4 py-3 text-right whitespace-nowrap">
												<div className="inline-flex items-center gap-2">
													{canEditRules ? (
														<Button size="sm" variant="outline" icon={<Pencil className="size-3" />} onClick={() => openEditModal(r)}>
															编辑
														</Button>
													) : null}
													<button
														type="button"
														onClick={() => setFilterKey((k) => (k === r.rule_key ? "" : r.rule_key))}
														className={cx("inline-flex min-h-8 items-center gap-1 text-sm hover:text-primary", filterKey === r.rule_key ? "text-primary font-medium" : "text-quiet")}
													>
														<History className="size-3.5" />
														历史
													</button>
												</div>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</Card>

					{/* 实时沙盒试算卡片 */}
					<Card>
						<SectionTitle>
							<span className="inline-flex items-center gap-2">
								<FlaskConical className="size-4 text-primary" aria-hidden="true" />
								<span>规则调优沙盒试算</span>
							</span>
						</SectionTitle>
						<p className="mt-1.5 text-sm text-quiet">
							在不改动线上配置的前提下，用历史归档数据预演阈值修改后的命中变化与潜在误判风险。
						</p>
						<div className="mt-4 flex flex-wrap items-end gap-3">
							<Field label="选择目标规则" className="min-w-[180px] flex-1">
								<Select
									value={simRuleKey}
									onChange={(k) => {
										setSimRuleKey(k);
										const found = rules.find((r) => r.rule_key === k);
										if (found) {
											setSimValue(
												found.kind === "percent"
													? String(Math.round(Number(found.rule_value) * 10000) / 100)
													: found.rule_value,
											);
										}
									}}
									options={rules.map((r) => ({ value: r.rule_key, label: r.name }))}
									className="w-full"
								/>
							</Field>
							<Field label="拟调整阈值" className="w-36">
								<Input value={simValue} onChange={setSimValue} inputMode="decimal" placeholder="输入试算值" />
							</Field>
							<Field label="回看窗口" className="w-28">
								<Select
									value={simDays}
									onChange={setSimDays}
									options={[
										{ value: "7", label: "近 7 天" },
										{ value: "14", label: "近 14 天" },
										{ value: "30", label: "近 30 天" },
									]}
								/>
							</Field>
							<Button variant="primary" disabled={simBusy} onClick={() => void runSimulation()}>
								{simBusy ? "试算中…" : "运行沙盒试算"}
							</Button>
						</div>

						{simResult ? (
							<div className="mt-4">
								<AgentRuleSimCard payload={simResult} />
							</div>
						) : null}
					</Card>
				</div>

				{/* 右侧变更审计历史 */}
				<Card>
					<SectionTitle
						aside={
							<div className="flex items-center gap-2">
								{filterKey ? (
									<button type="button" onClick={() => setFilterKey("")} className="text-sm text-primary hover:underline">
										看全部
									</button>
								) : null}
								<span className="tnum text-sm text-quiet">{visibleChanges.length} 次</span>
							</div>
						}
					>
						{filterRuleName ? `${filterRuleName} · 历史` : "最近修改历史"}
					</SectionTitle>
					<div ref={ruleHistListRef} className="mt-4 flex flex-col gap-3">
						{histLoading ? (
							<CardListSkeleton count={4} />
						) : visibleChanges.length === 0 ? (
							<div className="py-6 text-center text-sm text-quiet">暂无规则变更记录</div>
						) : (
							visibleChanges.slice(0, 20).map((c) => (
								<div key={c.id} className="rounded-[5px] border border-rule-soft bg-surface p-3 text-sm">
									<div className="flex items-center justify-between gap-2">
										<span className="font-medium text-ink">{c.name}</span>
										<code className="tnum font-semibold text-primary">{formatRuleDisplayValue(c.rule_key, c.value)}</code>
									</div>
									<div className="tnum mt-1 text-xs text-quiet">
										{c.operator || "系统"} · {formatDateTimeMinute(c.changed_at)}
									</div>
								</div>
							))
						)}
					</div>
				</Card>
			</div>

			<Modal
				open={Boolean(editRule)}
				onClose={() => !saving && setEditRule(null)}
				preventClose={saving}
				width={440}
				title={editRule ? `编辑规则：${editRule.name}` : "编辑规则"}
				footer={
					<>
						<Button variant="quiet" disabled={saving} onClick={() => setEditRule(null)}>
							取消
						</Button>
						<Button variant="primary" disabled={saving} onClick={() => void handleSaveEdit()}>
							{saving ? "保存中…" : "保存并记入审计"}
						</Button>
					</>
				}
			>
				{editRule ? (
					<div className="flex flex-col gap-3">
						<p className="m-0 text-sm leading-relaxed text-muted">{editRule.description}</p>
						{editRule.kind === "toggle" ? (
							<Field label="开关状态">
								<Select
									value={editDraft === "true" || editDraft === "1" ? "true" : "false"}
									onChange={setEditDraft}
									options={[
										{ value: "true", label: "已开启" },
										{ value: "false", label: "已关闭" },
									]}
									className="w-full"
								/>
							</Field>
						) : (
							<Field label={`阈值 (${editRule.unit || "数值"})`}>
								<Input value={editDraft} onChange={setEditDraft} inputMode="decimal" />
							</Field>
						)}
					</div>
				) : null}
			</Modal>
		</div>
	);
}
