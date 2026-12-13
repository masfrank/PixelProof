import { CheckCircle2, ChevronRight, ExternalLink, Loader2, RefreshCw, Save, Search } from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { agentApi, type ApiAgentHealth, type ApiAgentSettings, type ApiGatewayModel } from "../../api/agent";
import { TERMINOLOGY } from "../../config/brand";
import { useStore } from "../../data/store";
import { Button, Field, Input, Pill, SectionTitle, Select } from "../ui";

interface ModelPresetSpec {
	key: "daily" | "fast" | "writing" | "deep";
	title: string;
	badge?: string;
	tag: string;
	preferredIds: string[];
	fallbackName: string;
	description: string;
}

const MODEL_PRESETS: ModelPresetSpec[] = [
	{
		key: "daily",
		title: "日常巡检",
		badge: "默认推荐",
		tag: "速度与质量均衡",
		preferredIds: ["deepseek-chat", "gpt-4o-mini"],
		fallbackName: "通用均衡模型",
		description: "日常异常巡检、指标汇总、生成运营简报与标准问询，综合性价比最高。",
	},
	{
		key: "fast",
		title: "快速查数",
		tag: "响应最快",
		preferredIds: ["gemini-2.5-flash", "gpt-4o-mini"],
		fallbackName: "轻量高速模型",
		description: "临时查询单节点数据、快速生成图表、拉取台账汇总，响应最快。",
	},
	{
		key: "writing",
		title: "复盘总结",
		tag: "条理清晰",
		preferredIds: ["claude-sonnet-4", "gpt-4.1"],
		fallbackName: "长文本表达模型",
		description: "整理周报月报、归因分析报告与团队知识库沉淀文档。",
	},
	{
		key: "deep",
		title: "深度归因",
		tag: "分析最深 · 耗时略长",
		preferredIds: ["claude-opus-4", "o3"],
		fallbackName: "深度推理模型",
		description: "多分组交叉归因、规则阈值调优试算、复杂异常根因排查。",
	},
];

export function ModelGatewaySettingsCard({ onSaved }: { onSaved?: (saved: ApiAgentSettings) => void }) {
	const { toast } = useStore();
	const [health, setHealth] = useState<ApiAgentHealth | null>(null);
	const [settings, setSettings] = useState<ApiAgentSettings | null>(null);
	const [models, setModels] = useState<ApiGatewayModel[]>([]);
	const [gatewayReachable, setGatewayReachable] = useState<boolean | null>(null);
	const [gatewayError, setGatewayError] = useState<string>("");
	const [loading, setLoading] = useState(true);
	const [refreshingModels, setRefreshingModels] = useState(false);
	const [saving, setSaving] = useState(false);

	const [baseUrl, setBaseUrl] = useState("https://api.openai.com/v1");
	const [selectedModelId, setSelectedModelId] = useState("gpt-4o-mini");
	const [observerModelId, setObserverModelId] = useState("gpt-4o-mini");
	const [omEnabled, setOmEnabled] = useState(true);
	const [reasoningEffort, setReasoningEffort] = useState("");
	const [maxSteps, setMaxSteps] = useState("8");
	const [temperature, setTemperature] = useState("0.2");
	const [scope, setScope] = useState<"global" | "user">("global");
	const [searchQuery, setSearchQuery] = useState("");

	const baseUrlId = useId();
	const searchId = useId();
	const modelSelectId = useId();

	const fetchAll = useCallback(async (probeUrl?: string, signal?: AbortSignal) => {
		const [h, m] = await Promise.all([
			agentApi.health(signal).catch(() => null),
			agentApi.models(probeUrl, signal).catch(() => null),
		]);
		return { h, m };
	}, []);

	const applyLoaded = useCallback(
		(h: ApiAgentHealth | null, m: { models?: ApiGatewayModel[]; gateway_reachable: boolean; error?: string } | null, preserveDraft: boolean) => {
			if (h) {
				setHealth(h);
				setSettings(h.settings);
				if (!preserveDraft) {
					setBaseUrl(h.settings.base_url);
					setSelectedModelId(h.settings.model_id);
					setObserverModelId(h.settings.observer_model_id || h.settings.model_id);
					setOmEnabled(h.settings.observational_memory_enabled !== false);
					setReasoningEffort(h.settings.reasoning_effort || "");
					setMaxSteps(String(h.settings.max_steps || 8));
					setTemperature(String(h.settings.temperature ?? 0.2));
					setScope(h.settings.can_edit_global ? "global" : "user");
				}
			}
			if (m) {
				setModels(m.models ?? []);
				setGatewayReachable(m.gateway_reachable);
				setGatewayError(m.error || "");
			}
		},
		[],
	);

	const handleRefreshModels = useCallback(
		async (probeUrl?: string) => {
			setRefreshingModels(true);
			try {
				const { h, m } = await fetchAll(probeUrl);
				applyLoaded(h, m, Boolean(probeUrl));
			} finally {
				setLoading(false);
				setRefreshingModels(false);
			}
		},
		[applyLoaded, fetchAll],
	);

	useEffect(() => {
		const ac = new AbortController();
		let active = true;
		void fetchAll(undefined, ac.signal)
			.then(({ h, m }) => {
				if (!active) return;
				applyLoaded(h, m, false);
			})
			.finally(() => {
				if (!active) return;
				setLoading(false);
			});
		return () => {
			active = false;
			ac.abort();
		};
	}, [applyLoaded, fetchAll]);

	const resolvedPresets = useMemo(() => {
		const usedIds = new Set<string>();
		return MODEL_PRESETS.map((preset) => {
			const matched =
				preset.preferredIds
					.map((id) => models.find((m) => m.id === id))
					.find((m): m is ApiGatewayModel => Boolean(m && !usedIds.has(m.id))) ?? null;
			const modelId = matched?.id ?? preset.preferredIds[0];
			usedIds.add(modelId);
			return {
				...preset,
				modelId,
				displayName: matched?.display_name || preset.fallbackName,
			};
		});
	}, [models]);

	const filteredModels = useMemo(() => {
		const hasToolCallFlag = models.some((m) => m.tool_call);
		const kw = searchQuery.trim().toLowerCase();
		return models.filter((m) => {
			if (hasToolCallFlag && !m.tool_call) return false;
			if (!kw) return true;
			return m.id.toLowerCase().includes(kw) || m.display_name.toLowerCase().includes(kw) || m.owned_by.toLowerCase().includes(kw);
		});
	}, [models, searchQuery]);

	const moreModels = useMemo(() => {
		const presetIdSet = new Set(resolvedPresets.map((p) => p.modelId));
		return filteredModels.filter((m) => !presetIdSet.has(m.id));
	}, [filteredModels, resolvedPresets]);

	const isKnownInDropdown = useMemo(
		() => resolvedPresets.some((p) => p.modelId === selectedModelId) || moreModels.some((m) => m.id === selectedModelId),
		[moreModels, resolvedPresets, selectedModelId],
	);

	const activeModelMeta = useMemo(() => models.find((m) => m.id === selectedModelId) ?? null, [models, selectedModelId]);

	const observerModelOptions = useMemo(() => {
		const subset = models.filter((m) => m.recommended || m.id.includes("flash") || m.id.includes("mini")).slice(0, 30);
		if (observerModelId && !subset.some((m) => m.id === observerModelId)) {
			const exact = models.find((m) => m.id === observerModelId);
			if (exact) return [exact, ...subset];
		}
		return subset;
	}, [models, observerModelId]);

	const handleSave = async (resetToGlobal = false) => {
		if (!resetToGlobal && !selectedModelId.trim()) {
			toast("请选择一个可用模型", "warn");
			return;
		}
		setSaving(true);
		try {
			const parsedTemp = Number.parseFloat(temperature);
			const parsedSteps = Number.parseInt(maxSteps, 10);
			const saved = await agentApi.saveSettings({
				scope: settings?.can_edit_global ? scope : "user",
				base_url: settings?.can_edit_global ? baseUrl.trim() : undefined,
				model_id: resetToGlobal ? "" : selectedModelId.trim(),
				display_name: resetToGlobal ? "" : activeModelMeta?.display_name || selectedModelId.trim(),
				observer_model_id: resetToGlobal ? undefined : observerModelId.trim(),
				observational_memory_enabled: resetToGlobal ? undefined : omEnabled,
				reasoning_effort: reasoningEffort,
				temperature: Number.isFinite(parsedTemp) ? parsedTemp : 0.2,
				max_steps: Number.isFinite(parsedSteps) ? parsedSteps : 8,
				context_length: activeModelMeta?.context_length || settings?.context_length || 128000,
				reset_to_global: resetToGlobal,
			});
			setSettings(saved);
			setBaseUrl(saved.base_url);
			setSelectedModelId(saved.model_id);
			setObserverModelId(saved.observer_model_id || saved.model_id);
			setOmEnabled(saved.observational_memory_enabled !== false);
			setReasoningEffort(saved.reasoning_effort || "");
			setMaxSteps(String(saved.max_steps));
			setTemperature(String(saved.temperature));
			toast(resetToGlobal ? "已恢复为全局默认模型" : `已保存模型配置：${saved.display_name}`);
			onSaved?.(saved);
			void agentApi.health().then(setHealth).catch(() => {});
		} catch (e) {
			toast(e instanceof Error ? e.message : "保存模型设置失败", "warn");
		} finally {
			setSaving(false);
		}
	};

	const canEditGlobal = Boolean(settings?.can_edit_global);
	const serviceReady = Boolean(health?.sidecar_reachable && gatewayReachable);

	return (
		<div data-testid="model-gateway-settings-card" data-saved-model-id={settings?.model_id || ""} className="flex flex-col gap-4">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<SectionTitle>{TERMINOLOGY.copilotLabel}模型网关配置</SectionTitle>
				<div className="flex flex-wrap items-center gap-1.5">
					<Pill tone={loading || gatewayReachable === null ? "neutral" : serviceReady ? "ok" : "warn"}>
						{loading || gatewayReachable === null
							? "检测中…"
							: serviceReady
								? "服务已连接"
								: health?.sidecar_reachable
									? "模型网关未连接"
									: "助手服务未连接"}
					</Pill>
					<Link
						to="/copilot"
						className="inline-flex items-center gap-1 rounded-[5px] border border-primary/35 bg-primary-soft px-2 py-0.5 text-table font-medium text-primary hover:bg-primary hover:text-primary-ink"
					>
						打开助手工作台
						<ExternalLink className="size-3" aria-hidden="true" />
					</Link>
				</div>
			</div>

			<p className="m-0 text-sm text-quiet">
				支持任意 OpenAI 兼容网关；涉及数据修改、豁免或规则阈值变更的高风险动作，均需人工确认后才会执行。
			</p>

			{gatewayError ? (
				<div role="alert" className="rounded-[5px] border border-negative/30 bg-negative-soft px-3 py-2 text-sm text-negative">
					{gatewayError}
				</div>
			) : null}

			<form
				className="flex flex-col gap-4"
				onSubmit={(e) => {
					e.preventDefault();
					void handleSave(false);
				}}
			>
				<div className="flex flex-col gap-2">
					<div className="flex flex-wrap items-baseline justify-between gap-2">
						<span className="text-sm font-medium text-muted">常用场景模型</span>
						<span className="text-table text-quiet">点选对应场景，再点底部「保存模型设置」生效</span>
					</div>
					<div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
						{resolvedPresets.map((preset) => {
							const active = selectedModelId === preset.modelId;
							return (
								<button
									key={preset.key}
									type="button"
									data-testid={`model-preset-${preset.key}`}
									onClick={() => setSelectedModelId(preset.modelId)}
									className={`flex flex-col items-start gap-1.5 rounded-[6px] border px-3.5 py-3 text-left transition-colors ${
										active ? "border-primary bg-primary-soft/70 text-ink" : "border-rule bg-surface text-muted hover:border-quiet hover:text-ink"
									}`}
								>
									<div className="flex w-full items-center justify-between gap-2">
										<div className="flex flex-wrap items-center gap-1.5">
											<span className="text-body font-semibold text-ink">{preset.title}</span>
											{preset.badge ? (
												<span className="rounded-[4px] bg-primary/15 px-1.5 py-0.5 text-table font-medium text-primary">
													{preset.badge}
												</span>
											) : null}
										</div>
										<div className="flex shrink-0 items-center gap-1.5">
											<span className="text-table text-quiet">{preset.tag}</span>
											{active ? <CheckCircle2 className="size-4 text-primary" aria-hidden="true" /> : null}
										</div>
									</div>
									<p className="m-0 text-sm leading-5 text-muted">{preset.description}</p>
									<div className="text-table text-quiet">选用：{preset.displayName}</div>
								</button>
							);
						})}
					</div>
				</div>

				<div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_14rem]">
					<Field label="其他模型（备选）">
						<select
							id={modelSelectId}
							name="model_id"
							aria-label="其他模型（备选）"
							value={selectedModelId}
							onChange={(e) => setSelectedModelId(e.target.value)}
							className="min-h-9 w-full rounded-[5px] border border-rule bg-panel px-2.5 text-sm text-ink focus:border-primary focus:outline-none"
						>
							{!isKnownInDropdown && selectedModelId ? <option value={selectedModelId}>{selectedModelId}（当前已选）</option> : null}
							<optgroup label="常用场景模型">
								{resolvedPresets.map((preset) => (
									<option key={preset.modelId} value={preset.modelId}>
										{preset.title} · {preset.displayName}
									</option>
								))}
							</optgroup>
							{moreModels.length > 0 ? (
								<optgroup label="更多可用模型">
									{moreModels.map((m) => (
										<option key={m.id} value={m.id}>
											{m.display_name}（{m.id}）
										</option>
									))}
								</optgroup>
							) : null}
						</select>
					</Field>

					<Field label="生效范围">
						<Select
							value={canEditGlobal ? scope : "user"}
							onChange={(v) => setScope(v as "global" | "user")}
							wide
							options={
								canEditGlobal
									? [
											{ value: "global", label: "全局默认（全员生效）" },
											{ value: "user", label: "仅我本人设置" },
										]
									: [{ value: "user", label: "仅我本人设置" }]
							}
						/>
					</Field>
				</div>

				<details className="wb-accordion group rounded-[6px] border border-rule-soft bg-surface px-3.5 py-2.5">
					<summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium text-muted select-none hover:text-ink [&::-webkit-details-marker]:hidden">
						<span className="flex items-center gap-1.5">
							<ChevronRight className="size-4 text-quiet transition-transform duration-[var(--dur-fast)] group-open:rotate-90" aria-hidden="true" />
							<span>高级设置</span>
						</span>
						<span className="text-table text-quiet">模型筛选、网关地址与长对话精简</span>
					</summary>

					<div className="mt-3 flex flex-col gap-3 border-t border-rule-soft pt-3">
						<Field label={`筛选备选模型（当前 ${filteredModels.length} 个可用）`}>
							<div className="relative">
								<Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-quiet" aria-hidden="true" />
								<input
									id={searchId}
									type="search"
									value={searchQuery}
									onChange={(e) => setSearchQuery(e.target.value)}
									placeholder="按模型名称或编号筛选备选模型…"
									className="min-h-9 w-full rounded-[5px] border border-rule bg-panel pr-2.5 pl-8 text-sm text-ink placeholder:text-faint focus:border-primary focus:outline-none"
								/>
							</div>
						</Field>
						<div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
							<Field label={canEditGlobal ? "模型服务网关地址" : "模型服务网关地址（由主管维护）"}>
								<Input
									id={baseUrlId}
									name="gateway_base_url"
									value={baseUrl}
									disabled={!canEditGlobal}
									onChange={(v) => {
										if (canEditGlobal) setBaseUrl(v);
									}}
									placeholder="https://api.openai.com/v1"
									className={!canEditGlobal ? "opacity-70" : ""}
								/>
							</Field>
							<div className="flex items-end">
								<Button
									type="button"
									variant="outline"
									disabled={refreshingModels}
									onClick={() => void handleRefreshModels(canEditGlobal ? baseUrl.trim() : undefined)}
									icon={<RefreshCw className={`size-3.5 ${refreshingModels ? "animate-spin" : ""}`} aria-hidden="true" />}
								>
									{refreshingModels ? "刷新中…" : "刷新模型列表"}
								</Button>
							</div>
						</div>

						<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
							<Field label="推理档位">
								<Select
									value={reasoningEffort}
									onChange={setReasoningEffort}
									wide
									options={[
										{ value: "", label: "跟随模型默认" },
										{ value: "low", label: "简洁（响应快）" },
										{ value: "medium", label: "均衡" },
										{ value: "high", label: "详细（耗时长）" },
									]}
								/>
							</Field>
							<Field label="单轮最大查询步数">
								<Select
									value={maxSteps}
									onChange={setMaxSteps}
									wide
									options={[
										{ value: "4", label: "4 步（快速查询）" },
										{ value: "6", label: "6 步（标准）" },
										{ value: "8", label: "8 步（推荐）" },
										{ value: "12", label: "12 步（复杂排查）" },
									]}
								/>
							</Field>
							<Field label="回答严谨度">
								<Select
									value={temperature}
									onChange={setTemperature}
									wide
									options={[
										{ value: "0", label: "0.0（最严谨）" },
										{ value: "0.2", label: "0.2（推荐·数据口吻）" },
										{ value: "0.5", label: "0.5（均衡）" },
										{ value: "0.7", label: "0.7（开放总结）" },
									]}
								/>
							</Field>
						</div>

						<div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
							<Field label="长对话摘要辅助模型">
								<select
									aria-label="长对话摘要辅助模型"
									name="observer_model_id"
									value={observerModelId}
									onChange={(e) => setObserverModelId(e.target.value)}
									className="min-h-9 w-full rounded-[5px] border border-rule bg-panel px-2.5 text-sm text-ink focus:border-primary focus:outline-none"
								>
									{!observerModelOptions.some((m) => m.id === observerModelId) && observerModelId ? (
										<option value={observerModelId}>{observerModelId}</option>
									) : null}
									{observerModelOptions.map((m) => (
										<option key={m.id} value={m.id}>
											{m.display_name} ({m.id})
										</option>
									))}
								</select>
							</Field>
							<div className="flex items-end">
								<label className="inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-[5px] border border-rule bg-panel px-3 text-sm text-ink">
									<input type="checkbox" checked={omEnabled} onChange={(e) => setOmEnabled(e.target.checked)} />
									<span>自动精简长对话</span>
								</label>
							</div>
						</div>
					</div>
				</details>

				<div className="flex flex-wrap items-center justify-end gap-2 border-t border-rule-soft pt-3">
					{settings?.has_user_override ? (
						<Button type="button" variant="outline" disabled={saving} onClick={() => void handleSave(true)}>
							恢复全局默认
						</Button>
					) : null}
					<Button
						type="submit"
						variant="primary"
						disabled={saving || !selectedModelId}
						icon={saving ? <Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> : <Save className="size-3.5" aria-hidden="true" />}
					>
						{saving ? "保存中…" : "保存模型设置"}
					</Button>
				</div>
			</form>
		</div>
	);
}
