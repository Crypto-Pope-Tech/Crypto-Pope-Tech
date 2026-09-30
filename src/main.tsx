import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { registerServiceWorkers } from "./lib/registerServiceWorkers";

// Default to the premium dark theme (can be made user-toggleable later)
document.documentElement.classList.add("dark");

// Inside the Android app, skip the landing page and start at sign in.
const isNativeApp = Boolean((window as Window & { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.());
if (isNativeApp && (location.pathname === "/" || location.pathname === "/index.html")) {
  history.replaceState(null, "", "/auth/login");
}

const root = document.getElementById("root");
if (!root) throw new Error("App root is missing");
createRoot(root).render(<App />);

window.addEventListener('load', () => { void registerServiceWorkers(); });

