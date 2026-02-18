import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Default to the premium dark theme (can be made user-toggleable later)
document.documentElement.classList.add("dark");

createRoot(document.getElementById("root")!).render(<App />);

