import { useState } from "react";
import NavIcon from "../finance/NavIcon";

/**
 * Wraps the secondary filters of a filter grid. From `sm` up the children sit in the
 * parent grid exactly as before (display: contents). On phones they fold behind one
 * "Bộ lọc" button so the list starts higher on the screen; the search box stays visible.
 */
export default function MobileFilters({ active = 0, onReset, children }) {
  const [open, setOpen] = useState(false);
  return <>
    <div className="flex items-center gap-2 sm:hidden">
      <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)}
        className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors ${active ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200" : "border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"}`}>
        <NavIcon name="filter" size={16} />Bộ lọc
        {active > 0 && <span className="grid size-5 place-items-center rounded-full bg-emerald-600 text-[11px] font-bold text-white">{active}</span>}
        <span aria-hidden="true" className={`text-xs transition-transform ${open ? "rotate-180" : ""}`}>▾</span>
      </button>
      {active > 0 && onReset && <button type="button" onClick={onReset} className="min-h-10 rounded-xl px-2 text-sm font-semibold text-slate-500 underline-offset-2 hover:underline dark:text-slate-400">Bỏ lọc</button>}
    </div>
    <div className={`${open ? "contents" : "hidden"} sm:contents`}>{children}</div>
  </>;
}
