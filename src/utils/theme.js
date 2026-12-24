const KEY = "zwhis-dark";
/** Device copy of the synced preference, so the first paint already has the right theme (see index.html). */
export function storedDark() {
  try {
    const value = window.localStorage.getItem(KEY);
    if (value !== null) return value === "1";
  } catch { /* storage may be blocked */ }
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}
export function applyTheme(dark) {
  document.documentElement.classList.toggle("dark", dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0f172a" : "#ffffff");
  try { window.localStorage.setItem(KEY, dark ? "1" : "0"); } catch { /* storage may be blocked */ }
}
