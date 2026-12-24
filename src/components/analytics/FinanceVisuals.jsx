import { useState } from "react";
import { panel, muted } from "../finance/ui";
import { formatMoney } from "../../utils/money";

// Categorical slots in fixed order (validated light palette from the dataviz method); the
// last, grey, is reserved for the folded "Nhóm khác". Every swatch has a text label next to it.
const categoryColors = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2"];
const restColor = "#94a3b8";

/** Composition bar + ranked rows with share and change vs. the previous period. */
export function CategoryVisual({ title = "Cơ cấu chi tiêu", categories, previous = null, getCategoryById, maxShown = 6 }) {
  const [expanded, setExpanded] = useState(false);
  const total = categories.reduce((sum, cat) => sum + cat.amount, 0);
  const shown = expanded ? categories : categories.slice(0, maxShown);
  const remaining = categories.slice(shown.length).reduce((sum, cat) => sum + cat.amount, 0);
  const segments = [...categories.slice(0, maxShown), ...(categories.length > maxShown ? [{ id: "__rest", amount: categories.slice(maxShown).reduce((s, c) => s + c.amount, 0) }] : [])];
  const color = (id) => { const i = categories.findIndex((c) => c.id === id); return i >= 0 && i < maxShown ? categoryColors[i % categoryColors.length] : restColor; };
  // No data at all in the previous period → nothing meaningful to compare.
  if (previous && !previous.some((c) => c.amount > 0)) previous = null;
  const before = new Map((previous || []).map((c) => [c.id, c.amount]));
  return <section className={`${panel} grid content-start gap-3`} aria-label={title}>
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-sm font-extrabold sm:text-base">{title}</h2>
      {total > 0 && <span className="text-xs font-bold tabular-nums text-rose-600 dark:text-rose-400">{formatMoney(total)}</span>}
    </div>
    {total <= 0 ? <p className={muted}>Chưa có chi tiêu thực tế để phân tích.</p> : <>
      <div role="img" aria-label={`Tỷ trọng chi tiêu, tổng ${formatMoney(total)}`} className="flex h-3 gap-0.5 overflow-hidden rounded-full">
        {segments.map((cat) => <span key={cat.id} className="h-full first:rounded-l-full last:rounded-r-full" style={{ width: `${100 * cat.amount / total}%`, background: cat.id === "__rest" ? restColor : color(cat.id) }} />)}
      </div>
      <ul className="grid">
        {shown.map((cat) => {
          const source = getCategoryById(cat.id);
          const prev = before.get(cat.id) || 0;
          const change = previous ? (prev > 0 ? Math.round((cat.amount / prev - 1) * 100) : null) : undefined;
          return <li key={cat.id} className="flex min-w-0 items-center gap-2 border-b border-slate-100 py-2 last:border-0 dark:border-slate-800">
            <i aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: color(cat.id) }} />
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">{source.icon || "•"} {source.name}</span>
            {change !== undefined && <span className={`shrink-0 text-[11px] font-bold tabular-nums ${change === null ? "text-slate-500" : change > 0 ? "text-rose-600 dark:text-rose-400" : change < 0 ? "text-emerald-700 dark:text-emerald-400" : "text-slate-500"}`}
              title={prev ? `Kỳ trước: ${formatMoney(prev)}` : "Kỳ trước không chi"}>{change === null ? "mới" : `${change > 0 ? "▲" : change < 0 ? "▼" : "="}${Math.abs(change)}%`}</span>}
            <span className="w-24 shrink-0 text-right text-sm font-bold tabular-nums sm:w-28">{formatMoney(cat.amount)}</span>
            <span className="w-9 shrink-0 text-right text-xs tabular-nums text-slate-500 dark:text-slate-400">{Math.round(cat.amount / total * 100)}%</span>
          </li>;
        })}
      </ul>
      {categories.length > maxShown && <button type="button" onClick={() => setExpanded((v) => !v)} className="justify-self-start text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-400">
        {expanded ? "Thu gọn" : `Xem thêm ${categories.length - maxShown} danh mục (${formatMoney(remaining)})`}</button>}
      {previous && <p className="text-[11px] text-slate-500 dark:text-slate-400">▲▼ so với kỳ trước · tăng chi tô đỏ, giảm chi tô xanh.</p>}
    </>}
  </section>;
}
