import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import AuthGate from "./auth/AuthGate";

// A tab left open across a deploy asks for page files that no longer exist: reload once.
window.addEventListener("vite:preloadError", (event) => {
  try {
    const last = Number(window.sessionStorage.getItem("zwhis-reload") || 0);
    if (Date.now() - last < 60_000 || !navigator.onLine) return;
    window.sessionStorage.setItem("zwhis-reload", String(Date.now()));
    event.preventDefault();
    window.location.reload();
  } catch { /* storage may be blocked: let the error boundary handle it */ }
});

if (import.meta.env.PROD && "serviceWorker" in navigator)
  window.addEventListener("load", () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}));

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthGate />
  </StrictMode>,
);
