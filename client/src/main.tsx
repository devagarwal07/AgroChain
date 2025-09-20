import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ClerkProvider } from "@clerk/clerk-react";
import App from "./App";
import "./index.css";

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined;

const rootEl = document.getElementById("root")!;

if (PUBLISHABLE_KEY) {
	createRoot(rootEl).render(
		<StrictMode>
			<ClerkProvider publishableKey={PUBLISHABLE_KEY} afterSignOutUrl="/">
				{/* mark presence for conditional rendering */}
				<App />
			</ClerkProvider>
		</StrictMode>
	);
} else {
	// Graceful fallback: still render the app (session auth) without Clerk
	console.warn("Clerk publishable key missing; rendering without ClerkProvider.");
	createRoot(rootEl).render(
		<StrictMode>
			<App disableClerk />
		</StrictMode>
	);
}
