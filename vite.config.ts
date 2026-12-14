import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import type { IncomingMessage, ServerResponse } from "node:http";
import { chainStatusHandler } from "./server/chain-status.mjs";

function chainStatusMiddleware(req: IncomingMessage, res: ServerResponse, next: () => void) {
	if (req.url?.split("?")[0] !== "/api/chain-status") { next(); return; }
	void chainStatusHandler(req, res);
}

const proxyTarget = process.env.VITE_PROXY_TARGET || "http://127.0.0.1:18080";

export default defineConfig({
	plugins: [react(), tailwindcss(), {
		name: "pixelproof-chain-status",
		configureServer(server) { server.middlewares.use(chainStatusMiddleware); },
		configurePreviewServer(server) { server.middlewares.use(chainStatusMiddleware); },
	}],
	server: {
		port: 18081,
		host: "0.0.0.0",
		proxy: {
			"/api": {
				target: proxyTarget,
				changeOrigin: true,
			},
			"/health": {
				target: proxyTarget,
				changeOrigin: true,
			},
		},
	},
	build: {
		rolldownOptions: {
			output: {
				codeSplitting: {
					groups: [
						{
							name: "vendor-react",
							test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)/,
							priority: 20,
						},
						{
							name: "vendor-motion",
							test: /node_modules[\\/](motion|framer-motion|@formkit[\\/]auto-animate)/,
							priority: 18,
						},
						{
							name: "vendor-charts",
							test: /node_modules[\\/](recharts|d3-|victory-vendor)/,
							priority: 15,
						},
						{
							name: "vendor-agent",
							test: /node_modules[\\/](@assistant-ui|@ai-sdk|ai[\\/]|react-markdown|remark-gfm|micromark|mdast-util|unist-util)/,
							priority: 14,
						},
						{
							name: "vendor-icons",
							test: /node_modules[\\/]lucide-react/,
							priority: 10,
						},
					],
				},
			},
		},
	},
});
