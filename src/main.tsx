import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App";
import { MotionRoot } from "./components/MotionPrimitives";
import { StoreProvider } from "./data/store";

createRoot(document.getElementById("root")!).render(
	<StrictMode>
		<BrowserRouter>
			<MotionRoot>
				<StoreProvider>
					<App />
				</StoreProvider>
			</MotionRoot>
		</BrowserRouter>
	</StrictMode>,
);
