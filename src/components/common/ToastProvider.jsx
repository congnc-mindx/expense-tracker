import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

const Context = createContext(() => {});

/** Short confirmations with an optional action (Hoàn tác / Xem). One at a time, newest wins. */
export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const surface = useRef(null);
  const show = useCallback((message, options = {}) => setToast({ id: Date.now() + Math.random(), message, ...options }), []);
  useEffect(() => {
    if (!toast) return;
    // The popover top layer keeps the message visible above an open <dialog>.
    try { surface.current?.showPopover?.(); } catch { /* already open */ }
    const timer = window.setTimeout(() => setToast(null), toast.duration || (toast.action ? 7000 : 3500));
    return () => window.clearTimeout(timer);
  }, [toast]);
  const tone = toast?.tone === "error" ? "bg-rose-700 text-white" : "bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900";
  return <Context.Provider value={show}>{children}
    {toast && <div key={toast.id} ref={surface} popover="manual" role={toast.tone === "error" ? "alert" : "status"}
      className={`zwhis-toast fixed inset-x-0 mx-auto w-fit max-w-[calc(100%-1.5rem)] items-center gap-3 rounded-xl border-0 px-4 py-2.5 text-sm font-semibold shadow-xl ${tone}`}>
      <span className="min-w-0">{toast.message}</span>
      {toast.action && <button type="button" className="min-h-9 shrink-0 rounded-lg px-2 font-extrabold underline underline-offset-4"
        onClick={() => { const run = toast.action.run; setToast(null); run(); }}>{toast.action.label}</button>}
    </div>}
  </Context.Provider>;
}

export const useToast = () => useContext(Context);
