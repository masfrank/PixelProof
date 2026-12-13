import { Eye, EyeOff, Moon, Sun } from "lucide-react";
import { m, AnimatePresence } from "motion/react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ApiError } from "../api/client";
import { BRAND_CONFIG, DEMO_CREDENTIALS } from "../config/brand";
import { useStore } from "../data/store";
import { T_FAST, T_NORMAL } from "../lib/motion";

export default function Login() {
	const { login, resolvedTheme, toggleTheme } = useStore();
	const navigate = useNavigate();
	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");
	const [showPwd, setShowPwd] = useState(false);
	const [busy, setBusy] = useState(false);
	const [err, setErr] = useState("");

	const submit = async () => {
		if (!username.trim() || !password) {
			setErr("请输入账号与密码");
			return;
		}
		setBusy(true);
		setErr("");
		try {
			await login(username.trim(), password);
			navigate("/");
		} catch (e) {
			setErr(e instanceof ApiError ? e.message : "登录失败");
		} finally {
			setBusy(false);
		}
	};

	return (
		<main className="grid min-h-dvh grid-cols-1 bg-surface text-ink lg:grid-cols-[0.92fr_1.08fr]">
			{/* 左侧几何建筑感工作台导言栏 */}
			<section className="relative hidden flex-col justify-between overflow-hidden bg-[#131822] p-10 text-[#f6f7f9] lg:flex">
				<svg
					aria-hidden="true"
					className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
					xmlns="http://www.w3.org/2000/svg"
				>
					<defs>
						<pattern id="wb-arch-grid" width="48" height="48" patternUnits="userSpaceOnUse">
							<path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1" />
						</pattern>
						<radialGradient id="wb-arch-glow" cx="30%" cy="25%" r="70%">
							<stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.45" />
							<stop offset="100%" stopColor="#131822" stopOpacity="0" />
						</radialGradient>
					</defs>
					<rect width="100%" height="100%" fill="url(#wb-arch-grid)" />
					<rect width="100%" height="100%" fill="url(#wb-arch-glow)" />
					<circle cx="78%" cy="28%" r="160" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
					<circle cx="78%" cy="28%" r="240" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
					<line x1="12%" y1="74%" x2="88%" y2="74%" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
				</svg>

				<div className="relative z-10 flex items-center gap-2.5 text-sm font-medium text-[#eef1f6]/90">
					<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="size-5 shrink-0 text-[#6b9eff]">
						<rect x="2" y="2" width="20" height="20" rx="5" stroke="currentColor" strokeWidth="1.8" />
						<path d="M6.5 8.5h11M6.5 12.25h6.5M6.5 16h8.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
						<circle cx="16.75" cy="12.25" r="1.5" fill="currentColor" />
					</svg>
					<span>{BRAND_CONFIG.shortName} · 智能运营工作台</span>
				</div>

				<m.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={T_NORMAL} className="relative z-10 max-w-[36ch]">
					<h1 className="m-0 text-[2rem] leading-[1.12] font-semibold tracking-[-0.03em] text-[#ffffff] xl:text-[2.25rem]">
						{BRAND_CONFIG.name}
					</h1>
					<p className="mt-3 text-body leading-relaxed text-[#d4dce8]">{BRAND_CONFIG.tagline}</p>
					<div className="mt-8 grid grid-cols-3 gap-4 border-t border-white/15 pt-5 text-xs text-[#b8c4d6]">
						<div>
							<div className="font-semibold text-white">指标台账</div>
							<div className="mt-1 leading-relaxed">分日趋势与分组健康度一览</div>
						</div>
						<div>
							<div className="font-semibold text-white">规则引擎</div>
							<div className="mt-1 leading-relaxed">阈值试算与异常自动预警</div>
						</div>
						<div>
							<div className="font-semibold text-white">人机协同</div>
							<div className="mt-1 leading-relaxed">检索知识库与安全审批执行</div>
						</div>
					</div>
				</m.div>
			</section>

			{/* 右侧工作台登录画布 */}
			<section className="relative flex flex-col justify-center bg-panel px-5 pt-16 pb-10 sm:px-12 sm:py-12 lg:border-l lg:border-rule">
				<button
					type="button"
					onClick={toggleTheme}
					title={resolvedTheme === "night" ? "切换到浅色模式" : "切换到深色模式"}
					aria-label={resolvedTheme === "night" ? "切换到浅色模式" : "切换到深色模式"}
					className="wb-press absolute top-4 right-4 inline-flex min-h-8 items-center gap-1.5 rounded-[5px] border border-rule bg-panel px-2.5 py-1 text-sm text-muted transition-colors duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] hover:border-quiet hover:text-ink sm:top-6 sm:right-6"
				>
					{resolvedTheme === "night" ? <Sun className="size-3.5 text-warn" aria-hidden="true" /> : <Moon className="size-3.5 text-primary" aria-hidden="true" />}
					<span>{resolvedTheme === "night" ? "浅色" : "深色"}</span>
				</button>

				<m.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={T_NORMAL} className="mx-auto w-full max-w-[380px]">
					<div className="lg:hidden">
						<div className="flex items-center gap-2.5">
							<h1 className="m-0 text-[1.75rem] leading-[1.15] font-semibold tracking-[-0.03em] text-ink">{BRAND_CONFIG.shortName}</h1>
						</div>
						<p className="mt-2 text-body leading-relaxed text-muted">{BRAND_CONFIG.name}</p>
					</div>

					<h2 className="mt-8 text-heading font-semibold tracking-[-0.02em] text-ink lg:mt-0">登录工作台</h2>

					<form
						className="mt-6 flex flex-col gap-4"
						onSubmit={(e) => {
							e.preventDefault();
							void submit();
						}}
					>
						<div className="wb-field flex flex-col gap-1.5">
							<label htmlFor="login-username" className="text-sm font-medium text-muted">
								账号
							</label>
							<input
								id="login-username"
								name="username"
								value={username}
								onChange={(e) => setUsername(e.target.value)}
								placeholder="请输入账号"
								autoComplete="username"
								spellCheck={false}
								autoCapitalize="none"
								autoCorrect="off"
								enterKeyHint="next"
								required
								autoFocus
								className="min-h-10 rounded-[5px] border border-rule bg-panel px-3 py-2 text-body text-ink outline-none transition-[border-color,background-color] duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] hover:border-quiet focus:border-primary"
							/>
							<span className="wb-field-error">请填写登录账号</span>
						</div>

						<div className="wb-field flex flex-col gap-1.5">
							<label htmlFor="login-password" className="text-sm font-medium text-muted">
								密码
							</label>
							<div className="relative flex items-center">
								<input
									id="login-password"
									name="password"
									type={showPwd ? "text" : "password"}
									value={password}
									onChange={(e) => setPassword(e.target.value)}
									placeholder="请输入密码"
									autoComplete="current-password"
									enterKeyHint="done"
									required
									className="min-h-10 w-full rounded-[5px] border border-rule bg-panel py-2 pr-10 pl-3 text-body text-ink outline-none transition-[border-color,background-color] duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] hover:border-quiet focus:border-primary"
								/>
								<button
									type="button"
									onClick={() => setShowPwd((v) => !v)}
									aria-label={showPwd ? "隐藏密码" : "显示密码"}
									aria-pressed={showPwd}
									className="wb-press absolute right-1.5 inline-flex min-h-7 min-w-7 items-center justify-center rounded-[4px] text-quiet transition-colors duration-[var(--dur-fast)] hover:text-ink"
								>
									{showPwd ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
								</button>
							</div>
							<span className="wb-field-error">请填写密码</span>
						</div>

						<AnimatePresence initial={false}>
							{err ? (
								<m.div
									key="login-error"
									role="alert"
									initial={{ opacity: 0, y: -4 }}
									animate={{ opacity: 1, y: 0 }}
									exit={{ opacity: 0, y: -4 }}
									transition={T_FAST}
									className="rounded-[5px] border border-negative/30 bg-negative-soft px-3 py-2 text-sm text-negative"
								>
									{err}
								</m.div>
							) : null}
						</AnimatePresence>

						<button
							type="submit"
							disabled={busy}
							className="wb-press mt-2 flex min-h-10 w-full items-center justify-center rounded-[5px] bg-primary px-4 py-2 text-body font-medium text-primary-ink transition-[background-color,opacity,transform] duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] hover:bg-primary/90 disabled:opacity-60"
						>
							{busy ? "登录中…" : "登录"}
						</button>
					</form>

					<div className="mt-6 rounded-[6px] border border-rule-soft bg-surface p-3.5">
						<div className="text-table font-semibold text-muted">演示账号（点击快速填入）</div>
						<div className="mt-2 flex flex-col gap-1.5">
							{DEMO_CREDENTIALS.map((cred) => (
								<button
									key={cred.username}
									type="button"
									onClick={() => {
										setUsername(cred.username);
										setPassword(cred.password);
										setErr("");
									}}
									className="flex items-center justify-between gap-2 rounded-[4px] border border-rule-soft bg-panel px-2.5 py-1.5 text-left text-table transition-colors hover:border-primary/50 hover:bg-primary-soft/30"
								>
									<span className="flex items-center gap-2">
										<span className="font-semibold text-ink">{cred.role}</span>
										<code className="tnum text-primary">{cred.username}</code>
										<code className="tnum text-quiet">{cred.password}</code>
									</span>
									<span className="hidden truncate text-quiet sm:inline">{cred.scopeHint}</span>
								</button>
							))}
						</div>
					</div>
				</m.div>
			</section>
		</main>
	);
}
