const loadOverview = () => import("../pages/OverviewPage");
const loadEntities = () => import("../pages/EntitiesPage");
const loadEntityDetail = () => import("../pages/EntityDetailPage");
const loadRules = () => import("../pages/RulesPage");
const loadCopilot = () => import("../pages/CopilotWorkbench");
const loadSettings = () => import("../pages/Settings");
const loadNotFound = () => import("../pages/NotFound");

export const ROUTE_LOADERS = {
	overview: loadOverview,
	entities: loadEntities,
	entityDetail: loadEntityDetail,
	rules: loadRules,
	copilot: loadCopilot,
	settings: loadSettings,
	notFound: loadNotFound,
} as const;

const ROUTE_PRELOADERS: Record<string, () => Promise<unknown>> = {
	"/": loadOverview,
	"/entities": loadEntities,
	"/rules": loadRules,
	"/copilot": loadCopilot,
	"/settings": loadSettings,
};

export function prefetchRoute(path: string): void {
	const basePath = path.split("?")[0] || "/";
	const loader = basePath.startsWith("/entities/") ? loadEntityDetail : ROUTE_PRELOADERS[basePath];
	if (!loader) return;
	void loader().catch(() => undefined);
}
