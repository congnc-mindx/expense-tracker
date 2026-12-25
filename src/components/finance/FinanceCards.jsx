import { formatMoney } from "../../utils/money.js";

const TONE = { green: "text-emerald-700 dark:text-emerald-400", red: "text-rose-600 dark:text-rose-400", amber: "text-amber-700 dark:text-amber-400" };
const COLUMNS = { 2: "sm:grid-cols-2", 3: "sm:grid-cols-3", 4: "xl:grid-cols-4" };

/** Key figures as one ledger strip split by hairlines: they belong together, so they share one surface. */
export default function FinanceCards({ items, columns = 4 }) {
  return <dl className={`grid min-w-0 grid-cols-2 gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 dark:border-slate-800 dark:bg-slate-800 ${COLUMNS[columns]}`}>
    {items.map(({ label, value, color, hint, desktopOnly = false, wide = false }) => <div key={label}
      className={`min-w-0 bg-white px-4 py-3.5 dark:bg-slate-900 sm:px-5 sm:py-4 ${wide ? "max-sm:col-span-2" : ""} ${desktopOnly ? "max-sm:hidden" : ""}`}>
      <dt className="text-[13px] leading-5 text-slate-600 dark:text-slate-300">{label}</dt>
      <dd className={`mt-0.5 break-words text-lg font-bold leading-7 tracking-tight tabular-nums sm:text-xl ${TONE[color] || ""}`}>{typeof value === "number" ? formatMoney(value) : value}</dd>
      {hint && <dd className="text-xs leading-5 text-slate-500 dark:text-slate-400">{hint}</dd>}
    </div>)}
  </dl>;
}
