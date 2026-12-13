import { BookOpen, Check, ChevronRight, Database, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { domainApi, type ApiDBMetrics } from "../api/domain";
import { FieldRegistryManager } from "../components/FieldRegistryManager";
import { KnowledgeBasePanel } from "../components/agent/KnowledgeBasePanel";
import { ModelGatewaySettingsCard } from "../components/agent/ModelGatewaySettingsCard";
import { CardListSkeleton, TabPanel, UnderlineTabs } from "../components/MotionPrimitives";
import { PageHead } from "../components/Shell";
import { Button, Card, Field, Input, SectionTitle, Segmented, Select } from "../components/ui";
import { TERMINOLOGY } from "../config/brand";
import { ACCENT_PRESETS, DEFAULT_ACCENT_PRESET } from "../config/themePresets";
import { useCopilotSync } from "../data/copilotSync";
import { useStore, type UserPrefs } from "../data/store";
import type { ThemeMode } from "../data/theme";
import { cx } from "../lib/format";

type SettingsTab = "general" | "caliber" | "assistant" | "ops";

const formatBytes = (bytes: number) => {
	if (!bytes || bytes <= 0) return "0 B";
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
	return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
};

const DEFAULT_USER_PREFS: Partial<UserPrefs> = {
	onlyOpenAlerts: true,
	range: "7",
	caliber: "settled",
};

export default function Settings() {
	const {
		user,
		groups,
		toast,
		canEditRules,
		dataDate,
		prefs,
		savePrefs,
		theme,
		resolvedTheme,
		systemTheme,
		accent,
		setTheme,
		setAccent,
	} = useStore();
	const { bumpSettingsRev } = useCopilotSync();
	const [searchParams, setSearchParams] = useSearchParams();

	const rawTab = searchParams.get("tab");
	const activeTab: SettingsTab =
		rawTab === "caliber" || rawTab === "assistant"
			? rawTab
			: rawTab === "ops" && canEditRules
				? "ops"
				: "general";

	const setTab = (next: SettingsTab) => {
		setSearchParams(next === "general" ? {} : { tab: next }, { replace: true });
	};

	const [pwd, setPwd] = useState({ old: "", next: "", confirm: "" });
	const [pwdBusy, setPwdBusy] = useState(false);
	const [prefsSavedHint, setPrefsSavedHint] = useState(false);
	const prefsHintTimerRef = useRef<number | null>(null);
	const [dbMetrics, setDbMetrics] = useState<ApiDBMetrics | null>(null);
	const [dbError, setDbError] = useState<string>("");
	const [dbBusy, setDbBusy] = useState<"" | "refresh" | "checkpoint" | "backup" | "check" | "maintain" | "optimize" | "vacuum" | "reindex">("");

	const refreshDbMetrics = useCallback(async () => {
		if (!canEditRules) return;
		setDbBusy("refresh");
		setDbError("");
		try {
			const snap = await domainApi.dbMetrics();
			setDbMetrics(snap);
		} catch (e) {
			setDbError(e instanceof Error ? e.message : "加载数据库状态失败");
		} finally {
			setDbBusy("");
		}
	}, [canEditRules]);

	useEffect(() => {
		if (!canEditRules) return;
		let alive = true;
		void domainApi
			.dbMetrics()
			.then((snap) => {
				if (!alive) return;
				setDbMetrics(snap);
				setDbError("");
			})
			.catch((e) => {
				if (!alive) return;
				setDbError(e instanceof Error ? e.message : "加载数据库状态失败");
			});
		return () => {
			alive = false;
		};
	}, [canEditRules]);

	useEffect(() => {
		return () => {
			if (prefsHintTimerRef.current !== null) window.clearTimeout(prefsHintTimerRef.current);
		};
	}, []);

	const flashSavedHint = () => {
		if (prefsHintTimerRef.current !== null) window.clearTimeout(prefsHintTimerRef.current);
		setPrefsSavedHint(true);
		prefsHintTimerRef.current = window.setTimeout(() => {
			setPrefsSavedHint(false);
			prefsHintTimerRef.current = null;
		}, 1800);
	};

	const updatePrefImmediate = (patch: Partial<UserPrefs>) => {
		savePrefs(patch);
		flashSavedHint();
	};

	const handleChangePassword = async () => {
		if (!pwd.old || !pwd.next) {
			toast("请填写当前密码与新密码", "warn");
			return;
		}
		if (pwd.next.length < 6 || pwd.next.length > 32) {
			toast("新密码长度需在 6 至 32 位之间", "warn");
			return;
		}
		if (pwd.next !== pwd.confirm) {
			toast("两次输入的新密码不一致", "warn");
			return;
		}
		setPwdBusy(true);
		try {
			await domainApi.changePassword(pwd.old, pwd.next);
			toast("密码已修改，下次登录请使用新密码");
			setPwd({ old: "", next: "", confirm: "" });
		} catch (e) {
			toast(e instanceof Error ? e.message : "密码修改失败", "warn");
		} finally {
			setPwdBusy(false);
		}
	};

	const runDbOp = async (op: "checkpoint" | "backup" | "check" | "maintain" | "optimize" | "vacuum" | "reindex") => {
		setDbBusy(op);
		try {
			if (op === "checkpoint") {
				await domainApi.dbCheckpoint("truncate");
				toast("日志同步已完成");
			} else if (op === "backup") {
				const info = await domainApi.dbBackup();
				toast(`在线热备完成（${formatBytes(info.size_bytes ?? 0)}）`);
			} else if (op === "maintain") {
				const res = await domainApi.dbMaintain("analyze");
				toast(`统计分析完成（${res.tables?.length ?? 0} 张表，${res.duration_ms ?? 0}ms）`);
			} else if (op === "optimize") {
				const res = await domainApi.dbMaintain("optimize");
				toast(`碎片整理完成（${res.tables?.length ?? 0} 张表，${res.duration_ms ?? 0}ms）`);
			} else if (op === "vacuum") {
				const res = await domainApi.dbMaintain("vacuum");
				toast(`空间清理完成（${res.tables?.length ?? 0} 张表，${res.duration_ms ?? 0}ms）`);
			} else if (op === "reindex") {
				const res = await domainApi.dbMaintain("reindex");
				toast(`索引重建完成（${res.tables?.length ?? 0} 张表，${res.duration_ms ?? 0}ms）`);
			} else {
				const rep = await domainApi.dbCheck("quick");
				toast(rep.ok ? "健康巡检通过" : "健康巡检发现异常", rep.ok ? "ok" : "warn");
			}
			await refreshDbMetrics();
		} catch (e) {
			toast(e instanceof Error ? e.message : "操作失败", "warn");
		} finally {
			setDbBusy("");
		}
	};

	const driverKey = (dbMetrics?.driver ?? "").toLowerCase();
	const isSqlite = driverKey === "sqlite";
	const driverLabel =
		driverKey === "sqlite" ? "SQLite" : driverKey === "mysql" ? "MySQL" : driverKey === "postgres" || driverKey === "pg" ? "PostgreSQL" : dbMetrics?.driver || "-";
	const schemaVer = dbMetrics?.schema_version || dbMetrics?.kernel?.user_version || 0;
	const roleLabel = user?.role === "admin" ? "系统管理员" : user?.role === "manager" ? "业务主管" : "一线专员";

	const tabs: Array<{ key: SettingsTab; label: string }> = [
		{ key: "general", label: "个人偏好与外观" },
		{ key: "caliber", label: "数据与口径" },
		{ key: "assistant", label: `${TERMINOLOGY.copilotLabel}与知识库` },
		...(canEditRules ? [{ key: "ops" as const, label: "系统运维" }] : []),
	];

	return (
		<div className="flex flex-col gap-5">
			<PageHead
				title="系统设置"
				meta={
					<>
						<span>{roleLabel}</span>
						<span className="h-2.5 w-px bg-rule" />
						<span>数据日 {dataDate}</span>
					</>
				}
			/>

			<UnderlineTabs
				ariaLabel="设置分类"
				layoutId="settings-section-tab"
				value={activeTab}
				onChange={setTab}
				items={tabs}
				className="border-b border-rule"
			/>

			{activeTab === "general" ? (
				<TabPanel key="tab-general" className="grid grid-cols-1 gap-5 lg:grid-cols-2">
					<Card className="lg:col-span-2">
						<SectionTitle
							aside={
								<div className="flex items-center gap-3">
									<span className={prefsSavedHint ? "text-sm font-medium text-positive" : "text-sm text-quiet"}>
										{prefsSavedHint ? "已保存并生效" : "修改即生效 · 仅存本机"}
									</span>
									<Button
										size="sm"
										variant="quiet"
										icon={<RotateCcw className="size-3.5" />}
										onClick={() => {
											setTheme("system");
											setAccent(DEFAULT_ACCENT_PRESET);
											savePrefs(DEFAULT_USER_PREFS);
											flashSavedHint();
											toast("偏好已恢复默认设置");
										}}
									>
										恢复默认
									</Button>
								</div>
							}
						>
							工作台外观与配色
						</SectionTitle>
						<div className="mt-4 flex flex-col gap-5">
							<Field label="明暗模式（明昼澄纸 / 深墨夜盘）">
								<Segmented
									ariaLabel="选择界面外观主题"
									value={theme}
									onChange={(v) => {
										setTheme(v as ThemeMode);
										flashSavedHint();
									}}
									options={[
										{ value: "system", label: `跟随系统（${systemTheme === "paper" ? "浅色" : "深色"}）` },
										{ value: "paper", label: "明昼 · 澄纸" },
										{ value: "night", label: "深墨 · 夜盘" },
									]}
								/>
							</Field>

							<div>
								<div className="mb-2 text-sm font-medium text-muted">品牌强调色（5 套行业预设）</div>
								<div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
									{ACCENT_PRESETS.map((preset) => {
										const active = accent === preset.id;
										const swatch = resolvedTheme === "night" ? preset.darkPrimary : preset.lightPrimary;
										return (
											<button
												key={preset.id}
												type="button"
												data-testid={`accent-preset-${preset.id}`}
												aria-pressed={active}
												onClick={() => {
													setAccent(preset.id);
													flashSavedHint();
												}}
												className={cx(
													"wb-press flex flex-col items-start gap-1.5 rounded-[6px] border px-3 py-2.5 text-left transition-colors duration-[var(--dur-fast)]",
													active ? "border-primary bg-primary-soft/60 text-ink" : "border-rule bg-panel text-muted hover:border-quiet hover:text-ink",
												)}
											>
												<div className="flex w-full items-center justify-between gap-2">
													<span className="flex items-center gap-2">
														<span className="size-3.5 shrink-0 rounded-full border border-black/15" style={{ background: swatch }} aria-hidden="true" />
														<span className="text-sm font-semibold text-ink">{preset.label}</span>
													</span>
													{active ? <Check className="size-3.5 text-primary" aria-hidden="true" /> : null}
												</div>
												<span className="text-xs leading-snug text-quiet">{preset.description}</span>
											</button>
										);
									})}
								</div>
							</div>

							<div className="grid grid-cols-1 gap-3 border-t border-rule-soft pt-4 sm:grid-cols-3">
								<Field label="异常列表默认筛选">
									<Select
										value={prefs.onlyOpenAlerts ? "open" : "all"}
										onChange={(v) => updatePrefImmediate({ onlyOpenAlerts: v === "open" })}
										wide
										className="w-full"
										options={[
											{ value: "open", label: "仅看未处置异常" },
											{ value: "all", label: "展示全部提醒" },
										]}
									/>
								</Field>
								<Field label="详情趋势默认跨度">
									<Select
										value={prefs.range}
										onChange={(v) => updatePrefImmediate({ range: v as UserPrefs["range"] })}
										wide
										className="w-full"
										options={[
											{ value: "1", label: "单日" },
											{ value: "3", label: "近 3 日" },
											{ value: "7", label: "近 7 日" },
											{ value: "14", label: "近 14 日" },
										]}
									/>
								</Field>
								<Field label="指标统计口径">
									<Select
										value={prefs.caliber}
										onChange={(v) => updatePrefImmediate({ caliber: v as UserPrefs["caliber"] })}
										wide
										className="w-full"
										options={[
											{ value: "settled", label: "已归档（T+1）" },
											{ value: "realtime", label: "实时快照" },
										]}
									/>
								</Field>
							</div>
						</div>
					</Card>

					<Card>
						<SectionTitle aside={<span className="text-sm text-quiet">由管理员统一维护</span>}>当前账号</SectionTitle>
						<div className="mt-4 flex flex-col gap-3">
							<Field label="账号 / 昵称">
								<div className="flex min-h-9 items-center gap-2 rounded-[5px] border border-rule bg-raised/30 px-2.5 text-body text-ink">
									<span>{user?.name || "-"}</span>
									{user?.username && user.username !== user.name ? <span className="num text-sm text-quiet">({user.username})</span> : null}
								</div>
							</Field>
							<Field label="邮箱">
								<div className="flex min-h-9 items-center rounded-[5px] border border-rule bg-raised/30 px-2.5 text-body text-muted">
									{user?.email || "未绑定"}
								</div>
							</Field>
							<Field label="角色与数据范围">
								<div className="flex min-h-9 items-center gap-2 rounded-[5px] border border-rule bg-raised/30 px-2.5 text-body text-muted">
									<span className="truncate">
										{roleLabel} · {canEditRules ? `全部分组（${groups.length} 组）` : groups.map((g) => g.group_name).join(" / ") || "授权分组"}
									</span>
								</div>
							</Field>
						</div>
					</Card>

					<Card>
						<SectionTitle>修改密码</SectionTitle>
						<form
							className="mt-4 flex flex-col gap-3"
							onSubmit={(e) => {
								e.preventDefault();
								void handleChangePassword();
							}}
						>
							<Field label="当前密码" error="请填写当前密码">
								<Input
									id="settings-pwd-old"
									name="current_password"
									type="password"
									autoComplete="current-password"
									required
									value={pwd.old}
									onChange={(v) => setPwd({ ...pwd, old: v })}
								/>
							</Field>
							<Field label="新密码" hint="6 至 32 位字符" error="密码长度需为 6 至 32 位">
								<Input
									id="settings-pwd-next"
									name="new_password"
									type="password"
									autoComplete="new-password"
									required
									minLength={6}
									maxLength={32}
									value={pwd.next}
									onChange={(v) => setPwd({ ...pwd, next: v })}
								/>
							</Field>
							<Field label="确认新密码" error="请再次输入新密码">
								<Input
									id="settings-pwd-confirm"
									name="confirm_password"
									type="password"
									autoComplete="new-password"
									required
									minLength={6}
									maxLength={32}
									value={pwd.confirm}
									onChange={(v) => setPwd({ ...pwd, confirm: v })}
								/>
							</Field>
							<div className="flex items-center justify-between gap-2">
								<span className="text-sm text-quiet">6 至 32 位，修改后立即生效</span>
								<Button type="submit" variant="outline" disabled={pwdBusy}>
									{pwdBusy ? "提交中…" : "确认修改"}
								</Button>
							</div>
						</form>
					</Card>
				</TabPanel>
			) : null}

			{activeTab === "caliber" ? (
				<TabPanel key="tab-caliber" className="flex flex-col gap-5">
					<Card>
						<SectionTitle>口径说明</SectionTitle>
						<ul className="mt-3 grid list-disc gap-x-6 gap-y-2 pl-4 text-body leading-6 text-muted md:grid-cols-2">
							<li>数据默认按基准日（T+1）归档统计；所有聚合指标以所选「数据日期」为准。</li>
							<li>
								{TERMINOLOGY.targetMetricLabel} = {TERMINOLOGY.primaryMetricLabel} ÷ {TERMINOLOGY.outputMetricLabel}；有投入但产出为 0 时记为「{TERMINOLOGY.zeroOutputLabel}」。
							</li>
							<li>阈值规则按优先级依次判定，命中首条规则即触发对应异常提醒或建议动作。</li>
							<li>所有人工处置、豁免保护与规则变更均记录审计日志，支持 RBAC 分组权限隔离。</li>
						</ul>
					</Card>

					{canEditRules ? (
						<Card>
							<SectionTitle aside={<span className="text-sm text-quiet">仅主管/管理员可配置 · 保存后全站视图生效</span>}>
								<span className="inline-flex items-center gap-2">
									<SlidersHorizontal className="size-4 text-primary" aria-hidden="true" />
									<span>表格字段与口径配置</span>
								</span>
							</SectionTitle>
							<FieldRegistryManager enabled={canEditRules} toast={toast} />
						</Card>
					) : null}
				</TabPanel>
			) : null}

			{activeTab === "assistant" ? (
				<TabPanel key="tab-assistant" className="flex flex-col gap-5">
					<Card>
						<ModelGatewaySettingsCard onSaved={() => bumpSettingsRev()} />
					</Card>

					<Card>
						<details className="wb-accordion group">
							<summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 select-none [&::-webkit-details-marker]:hidden">
								<span className="flex items-center gap-2 text-heading font-semibold text-ink transition-colors duration-[var(--dur-fast)] hover:text-primary">
									<ChevronRight className="size-4 text-quiet transition-transform duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] group-open:rotate-90" aria-hidden="true" />
									<BookOpen className="size-4 text-primary" aria-hidden="true" />
									<span>团队知识库</span>
								</span>
								<span className="text-sm text-quiet">运营制度、历史复盘与指标说明（点击展开）</span>
							</summary>
							<div className="wb-details-body mt-4">
								<KnowledgeBasePanel />
							</div>
						</details>
					</Card>
				</TabPanel>
			) : null}

			{activeTab === "ops" && canEditRules ? (
				<TabPanel key="tab-ops" className="flex flex-col gap-5">
					{!dbMetrics && !dbError ? (
						<Card>
							<CardListSkeleton count={3} />
						</Card>
					) : null}

					{dbError && !dbMetrics ? (
						<Card>
							<div className="flex flex-wrap items-center justify-between gap-3">
								<div>
									<div className="text-heading font-semibold text-ink">系统运维 · 数据库健康与备份</div>
									<div className="mt-1 text-table text-negative">{dbError}</div>
								</div>
								<Button size="sm" variant="outline" disabled={!!dbBusy} onClick={() => void refreshDbMetrics()}>
									{dbBusy === "refresh" ? "重试中…" : "重新加载"}
								</Button>
							</div>
						</Card>
					) : null}

					{dbMetrics ? (
						<Card>
							<details className="wb-accordion group" open>
								<summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3 select-none [&::-webkit-details-marker]:hidden">
									<span className="flex items-center gap-2 text-heading font-semibold text-ink transition-colors duration-[var(--dur-fast)] hover:text-primary">
										<ChevronRight className="size-4 text-quiet transition-transform duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] group-open:rotate-90" aria-hidden="true" />
										<Database className="size-4 text-primary" aria-hidden="true" />
										<span>系统运维 · 数据库健康与备份</span>
										<span className={dbMetrics.corrupted ? "text-sm font-medium text-negative" : "text-sm font-medium text-positive"}>
											{dbMetrics.corrupted ? "异常" : "正常"}
										</span>
										<span className="tnum text-sm font-normal text-quiet">
											{driverLabel}
											{!isSqlite && dbMetrics.database_name ? ` (${dbMetrics.database_name})` : ""}
											{schemaVer > 0 ? ` · v${schemaVer}` : ""}
										</span>
									</span>
									<span className="text-sm text-quiet">仅管理员可用</span>
								</summary>

								<div className="wb-details-body mt-4">
									<dl className="grid grid-cols-1 divide-y divide-rule-soft border-y border-rule-soft sm:grid-cols-3 sm:divide-x sm:divide-y-0">
										{[
											isSqlite
												? { k: "库体积 / 日志", v: `${formatBytes(dbMetrics.db_size_bytes)} / ${formatBytes(dbMetrics.wal_size_bytes)}` }
												: {
														k: "库体积 / 连接占用",
														v: `${formatBytes(dbMetrics.db_size_bytes)} / 写 ${dbMetrics.write_pool?.in_use ?? 0}/${dbMetrics.write_pool?.max_open_connections ?? 0}${
															dbMetrics.read_pool ? ` · 读 ${dbMetrics.read_pool.in_use}/${dbMetrics.read_pool.max_open_connections}` : ""
														}`,
													},
											{ k: "总查询 / 慢查询", v: `${dbMetrics.monitor?.total_queries ?? 0} / ${dbMetrics.monitor?.slow_queries ?? 0}` },
											{ k: "锁重试 / 热备份数", v: `${dbMetrics.monitor?.retry_succeeded ?? 0} 次 · ${dbMetrics.backups?.length ?? 0} 份` },
										].map((item) => (
											<div key={item.k} className="px-3 py-2.5 first:sm:pl-0 last:sm:pr-0">
												<dt className="text-sm text-quiet">{item.k}</dt>
												<dd className="tnum mt-1 text-body font-medium text-ink">{item.v}</dd>
											</div>
										))}
									</dl>

									{!isSqlite && dbMetrics.pg_kernel ? (
										<dl className="grid grid-cols-1 divide-y divide-rule-soft border-b border-rule-soft sm:grid-cols-3 sm:divide-x sm:divide-y-0">
											{[
												{ k: "共享缓存 / 命中率", v: `${formatBytes(dbMetrics.pg_kernel.shared_buffers_bytes)} / ${dbMetrics.pg_kernel.cache_hit_ratio.toFixed(2)}%` },
												{ k: "待清理行 / 空闲事务 / 等待锁", v: `${dbMetrics.pg_kernel.dead_tuple_total} / ${dbMetrics.pg_kernel.idle_in_tx_conns} / ${dbMetrics.pg_kernel.waiting_locks}` },
												{ k: "活跃连接 / 最长事务", v: `${dbMetrics.pg_kernel.active_conns}/${dbMetrics.pg_kernel.max_connections} · ${dbMetrics.pg_kernel.longest_tx_sec.toFixed(1)}s` },
											].map((item) => (
												<div key={item.k} className="px-3 py-2.5 first:sm:pl-0 last:sm:pr-0">
													<dt className="text-sm text-quiet">{item.k}</dt>
													<dd className="tnum mt-1 text-body font-medium text-ink">{item.v}</dd>
												</div>
											))}
										</dl>
									) : null}

									<div className="mt-3 flex flex-wrap items-center gap-2">
										<Button size="sm" variant="outline" disabled={!!dbBusy} onClick={() => void refreshDbMetrics()}>
											{dbBusy === "refresh" ? "刷新中…" : "刷新指标"}
										</Button>
										{isSqlite ? (
											<Button size="sm" variant="outline" disabled={!!dbBusy} onClick={() => void runDbOp("checkpoint")}>
												{dbBusy === "checkpoint" ? "回收中…" : "WAL 回收"}
											</Button>
										) : null}
										{driverKey === "mysql" || driverKey === "postgres" || driverKey === "pg" ? (
											<Button size="sm" variant="outline" disabled={!!dbBusy} onClick={() => void runDbOp("maintain")}>
												{dbBusy === "maintain" ? "分析中…" : "统计分析 (ANALYZE)"}
											</Button>
										) : null}
										<Button size="sm" variant="outline" disabled={!!dbBusy} onClick={() => void runDbOp("backup")}>
											{dbBusy === "backup" ? "备份中…" : "在线热备"}
										</Button>
										<Button size="sm" variant="outline" disabled={!!dbBusy} onClick={() => void runDbOp("check")}>
											{dbBusy === "check" ? "巡检中…" : "健康巡检"}
										</Button>
									</div>
								</div>
							</details>
						</Card>
					) : null}
				</TabPanel>
			) : null}
		</div>
	);
}
