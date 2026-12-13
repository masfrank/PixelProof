import { m } from "motion/react";
import { Suspense, lazy, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Skeleton, TableSkeleton } from "./components/MotionPrimitives";
import { Shell } from "./components/Shell";
import { Toasts } from "./components/ui";
import { BRAND_CONFIG, TERMINOLOGY } from "./config/brand";
import { CopilotSyncProvider } from "./data/copilotSync";
import { useStore } from "./data/store";
import { T_FAST } from "./lib/motion";
import { ROUTE_LOADERS } from "./lib/routePreload";
import Login from "./pages/Login";
import TensorHomePage from "./pages/TensorHomePage";

const OverviewPage = lazy(ROUTE_LOADERS.overview);
const EntitiesPage = lazy(ROUTE_LOADERS.entities);
const EntityDetailPage = lazy(ROUTE_LOADERS.entityDetail);
const RulesPage = lazy(ROUTE_LOADERS.rules);
const CopilotWorkbench = lazy(ROUTE_LOADERS.copilot);
const Settings = lazy(ROUTE_LOADERS.settings);
const NotFound = lazy(ROUTE_LOADERS.notFound);

function titleForPath(pathname: string): string {
	const suffix = BRAND_CONFIG.pageTitleSuffix;
	if (pathname === "/") return `${suffix} — Bittensor 设计稿转零 Bug 网页与金融合规自动验收子网`;
	if (pathname === "/login") return `登录 | ${suffix}`;
	if (pathname === "/workbench") return `运营总览 | ${suffix}`;
	if (pathname.startsWith("/entities/")) return `节点详情 | ${suffix}`;
	if (pathname.startsWith("/entities")) return `${TERMINOLOGY.entitySingular}台账 | ${suffix}`;
	if (pathname.startsWith("/rules")) return `规则中心 | ${suffix}`;
	if (pathname.startsWith("/copilot")) return `助手工作台 | ${suffix}`;
	if (pathname.startsWith("/settings")) return `系统设置 | ${suffix}`;
	return `页面不存在 | ${suffix}`;
}

function PageLoading({ label = "正在加载页面…" }: { label?: string }) {
	return (
		<m.div
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			transition={T_FAST}
			aria-busy="true"
			aria-label={label}
			className="flex flex-col gap-5"
		>
			<div className="flex items-end justify-between gap-4">
				<div className="space-y-2">
					<Skeleton className="h-8 w-36" />
					<Skeleton className="h-4 w-56" />
				</div>
				<Skeleton className="h-9 w-24 rounded-[6px]" />
			</div>
			<div className="grid grid-cols-2 gap-4 border-y border-rule py-4 sm:grid-cols-4">
				{[0, 1, 2, 3].map((idx) => (
					<div key={idx} className="space-y-2">
						<Skeleton className="h-3.5 w-16" />
						<Skeleton className="h-6 w-24" />
					</div>
				))}
			</div>
			<div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_356px]">
				<div className="overflow-hidden rounded-[6px] border border-rule bg-panel">
					<TableSkeleton rows={6} cols={5} />
				</div>
				<div className="space-y-3 rounded-[6px] border border-rule bg-panel p-5">
					<Skeleton className="h-5 w-28" />
					<Skeleton className="h-20 w-full" />
					<Skeleton className="h-12 w-full" />
				</div>
			</div>
		</m.div>
	);
}

export default function App() {
	const { user, loading, ready, error, reload } = useStore();
	const location = useLocation();

	useEffect(() => {
		document.title = titleForPath(location.pathname);
	}, [location.pathname]);

	// Hackathon public showcase homepage renders directly at "/" without requiring backend login
	if (location.pathname === "/") {
		return (
			<>
				<TensorHomePage />
				<Toasts />
			</>
		);
	}

	if (!user) {
		return location.pathname === "/login" ? (
			<>
				<Login />
				<Toasts />
			</>
		) : (
			<Navigate to="/login" replace />
		);
	}

	if (location.pathname === "/login") return <Navigate to="/workbench" replace />;

	return (
		<CopilotSyncProvider>
			<Shell>
				{!ready && loading ? (
					<PageLoading label="正在拉取数据…" />
				) : !ready && error ? (
					<div className="flex min-h-[60vh] items-center justify-center">
						<div className="w-[min(92vw,420px)] rounded-[6px] border border-rule bg-panel p-5 text-center">
							<div className="text-body font-medium text-negative">{error}</div>
							<p className="mt-2 text-sm leading-6 text-quiet">服务暂不可用，请刷新重试或联系管理员检查服务状态。</p>
							<button
								type="button"
								onClick={() => void reload()}
								className="mt-4 inline-flex min-h-9 items-center justify-center rounded-[6px] bg-primary px-4 text-body font-medium text-primary-ink transition-[background-color,transform] duration-[var(--dur-fast)] ease-[var(--ease-out-expo)] hover:bg-primary/90 active:scale-[0.975] motion-reduce:active:scale-100"
							>
								重新加载
							</button>
						</div>
					</div>
				) : (
					<Suspense fallback={<PageLoading />}>
						<Routes>
							<Route path="/workbench" element={<OverviewPage />} />
							<Route path="/entities" element={<EntitiesPage />} />
							<Route path="/entities/:entityId" element={<EntityDetailPage />} />
							<Route path="/rules" element={<RulesPage />} />
							<Route path="/copilot" element={<CopilotWorkbench />} />
							<Route path="/settings" element={<Settings />} />
							<Route path="*" element={<NotFound />} />
						</Routes>
					</Suspense>
				)}
			</Shell>
			<Toasts />
		</CopilotSyncProvider>
	);
}
