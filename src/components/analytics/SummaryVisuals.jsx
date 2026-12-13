import { useMemo, useState } from "react";
import { panel, muted } from "../finance/ui";
import { formatMoney, shortMoney } from "../../utils/money";
import { percentChange } from "../../utils/summaryAnalytics";

/* Compact, mobile-first summary visuals. Colour jobs:
   income = emerald, expense = rose (the app-wide convention, always with a text label),
   magnitude (calendar, heatmap) = one hue (rose) light→dark. */


const cardTitle = "text-sm font-extrabold sm:text-base";

/** ▲/▼ change versus the previous period. `goodWhenUp` decides the colour. */
export function DeltaChip({ current, previous, goodWhenUp = true, label }) {
  const change = percentChange(current, previous);
  if (change === null) return <span className="text-[11px] text-slate-400">Chưa có kỳ trước</span>;
  const up = change > 0;
  const good = change === 0 ? null : up === goodWhenUp;
  const tone = good === null ? "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
    : good ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300" : "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300";
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${tone}`} title={`Kỳ trước: ${formatMoney(previous)}`}>
    {change === 0 ? "=" : up ? "▲" : "▼"} {Math.abs(change)}%{label ? <span className="font-medium opacity-80">{label}</span> : null}
  </span>;
}

/** Headline card: net result, savings rate and how income was split. */
export function PeriodHero({ income, expense, previousIncome, previousExpense, compareLabel, extra = [] }) {
  const balance = income - expense;
  const savingRate = income > 0 ? Math.round(balance / income * 100) : null;
  const spentShare = income > 0 ? Math.min(100, expense / income * 100) : expense > 0 ? 100 : 0;
  return <section className={`${panel} grid gap-4`} aria-label="Tóm tắt kỳ">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Chênh lệch thu – chi</p>
        <p className={`mt-0.5 text-2xl font-extrabold tabular-nums sm:text-3xl ${balance < 0 ? "text-rose-600 dark:text-rose-400" : "text-emerald-700 dark:text-emerald-400"}`}>{balance > 0 ? "+" : ""}{formatMoney(balance)}</p>
      </div>
      <div className="text-right">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Tỷ lệ tiết kiệm</p>
        <p className="mt-0.5 text-xl font-extrabold tabular-nums">{savingRate === null ? "—" : `${savingRate}%`}</p>
      </div>
    </div>
    <div>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" role="img"
        aria-label={income > 0 ? `Đã chi ${Math.round(spentShare)}% thu nhập` : "Chưa có thu nhập"}>
        <div className="h-full rounded-l-full bg-rose-500" style={{ width: `${spentShare}%` }} />
        {income > expense && <div className="h-full flex-1 rounded-r-full bg-emerald-500" />}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
        <span><i className="mr-1 inline-block size-2 rounded-full bg-rose-500" />Đã chi {income > 0 ? `${Math.round(expense / income * 100)}%` : ""} thu nhập</span>
        {income > expense && <span><i className="mr-1 inline-block size-2 rounded-full bg-emerald-500" />Còn lại</span>}
      </div>
    </div>
    <div className="grid grid-cols-2 gap-2 sm:gap-3">
      {[["Thực thu", income, previousIncome, true, "text-emerald-700 dark:text-emerald-400"], ["Thực chi", expense, previousExpense, false, "text-rose-600 dark:text-rose-400"]].map(([label, value, previous, goodWhenUp, tone]) =>
        <div key={label} className="min-w-0 rounded-xl bg-[#f5faf7] p-3 dark:bg-slate-950/50">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</p>
          <p className={`mt-0.5 break-words text-base font-extrabold tabular-nums sm:text-lg ${tone}`}>{formatMoney(value)}</p>
          <div className="mt-1"><DeltaChip current={value} previous={previous} goodWhenUp={goodWhenUp} label={compareLabel ? ` ${compareLabel}` : ""} /></div>
        </div>)}
    </div>
    {extra.length > 0 && <dl className="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800 sm:grid-cols-4">
      {extra.map((item) => <div key={item.label} className="min-w-0"><dt className="truncate text-slate-500 dark:text-slate-400">{item.label}</dt><dd className="truncate font-bold tabular-nums">{item.value}</dd></div>)}
    </dl>}
  </section>;
}

/** Budget used so far vs. where a steady pace would be today. */
export function BudgetPace({ total, spent, month, today }) {
  if (!(total > 0)) return null;
  const [y, m] = month.split("-").map(Number);
  const days = new Date(y, m, 0).getDate();
  const current = today.slice(0, 7);
  const elapsed = month < current ? days : month > current ? 0 : Number(today.slice(8));
  const used = Math.round(spent / total * 100);
  const pace = Math.round(elapsed / days * 100);
  const over = spent > total;
  const ahead = !over && elapsed > 0 && elapsed < days && used > pace + 5;
  const status = over ? { text: `Vượt ${formatMoney(spent - total)}`, tone: "text-rose-600 dark:text-rose-400", bar: "bg-rose-500" }
    : ahead ? { text: "Chi nhanh hơn nhịp", tone: "text-amber-700 dark:text-amber-400", bar: "bg-amber-500" }
    : { text: "Trong nhịp", tone: "text-emerald-700 dark:text-emerald-400", bar: "bg-emerald-500" };
  const perDay = elapsed < days && !over ? Math.floor((total - spent) / (days - elapsed) / 1000) * 1000 : null;
  return <section className={`${panel} grid gap-3`} aria-label="Nhịp chi so với ngân sách">
    <div className="flex items-center justify-between gap-2">
      <h2 className={cardTitle}>Ngân sách tháng</h2>
      <span className={`text-xs font-bold ${status.tone}`}>{over ? "⚠ " : ""}{status.text}</span>
    </div>
    <div className="relative">
      <div className="h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div className={`h-full rounded-full ${status.bar}`} style={{ width: `${Math.min(100, used)}%` }} />
      </div>
      {elapsed > 0 && elapsed < days && <span aria-hidden="true" className="absolute -top-1 h-5 w-0.5 rounded bg-slate-700 dark:bg-slate-200" style={{ left: `${pace}%` }} />}
    </div>
    <p className="text-xs text-slate-600 dark:text-slate-300">
      Đã chi <strong className="tabular-nums">{formatMoney(spent)}</strong> / {formatMoney(total)} (<strong>{used}%</strong>)
      {elapsed > 0 && elapsed < days && <> · vạch đen = nhịp đều ngày {elapsed}/{days} ({pace}%)</>}
      {perDay !== null && perDay > 0 && <> · còn ~<strong className="tabular-nums">{formatMoney(perDay)}</strong>/ngày</>}
    </p>
  </section>;
}

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
/** Month calendar, each day shaded by how much was spent. Tap a day for exact numbers. */
export function SpendingCalendar({ month, daily, firstWeekday, today }) {
  const max = Math.max(1, ...daily.map((d) => d.expense));
  const isCurrent = today.slice(0, 7) === month;
  const fallback = isCurrent ? Number(today.slice(8)) : daily.reduce((best, d) => d.expense > best.expense ? d : best, daily[0])?.day;
  const [selected, setSelected] = useState(null);
  const day = daily[(selected ?? fallback ?? 1) - 1] || daily[0];
  const activeDays = daily.filter((d) => d.expense > 0).length;
  const level = (v) => v <= 0 ? 0 : Math.min(4, Math.ceil(v / max * 4));
  const shades = ["bg-slate-50 dark:bg-slate-800/60", "bg-rose-100 dark:bg-rose-950", "bg-rose-200 dark:bg-rose-900", "bg-rose-400 text-white dark:bg-rose-700", "bg-rose-600 text-white dark:bg-rose-500"];
  return <section className={`${panel} grid content-start gap-3`} aria-label="Lịch chi tiêu">
    <div className="flex items-center justify-between gap-2">
      <h2 className={cardTitle}>Lịch chi tiêu</h2>
      <span className="text-xs text-slate-500 dark:text-slate-400">{activeDays}/{daily.length} ngày có chi</span>
    </div>
    <div className="grid grid-cols-7 gap-1 text-center">
      {WEEKDAYS.map((d) => <span key={d} className="text-[10px] font-bold text-slate-400">{d}</span>)}
      {Array.from({ length: firstWeekday }, (_, i) => <span key={`b${i}`} />)}
      {daily.map((d) => {
        const active = d.day === day?.day;
        const isToday = isCurrent && d.day === Number(today.slice(8));
        return <button key={d.day} type="button" onClick={() => setSelected(d.day)}
          title={`Ngày ${d.day}: chi ${formatMoney(d.expense)}${d.income ? ` · thu ${formatMoney(d.income)}` : ""}`}
          aria-label={`Ngày ${d.day}, chi ${formatMoney(d.expense)}`} aria-pressed={active}
          className={`relative grid aspect-square max-h-12 w-full place-items-center rounded-md text-[11px] font-semibold tabular-nums transition ${shades[level(d.expense)]} ${active ? "ring-2 ring-emerald-600 ring-offset-1 ring-offset-white dark:ring-emerald-400 dark:ring-offset-slate-900" : ""} ${isToday ? "underline decoration-2 underline-offset-2" : ""}`}>
          {d.day}
          {d.income > 0 && <i aria-hidden="true" className="absolute right-0.5 top-0.5 size-1.5 rounded-full bg-emerald-500 ring-1 ring-white dark:ring-slate-900" />}
        </button>;
      })}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f6f9f7] px-3 py-2 text-xs dark:bg-slate-950/50">
      <span className="font-bold">Ngày {day?.day}</span>
      <span className="tabular-nums">Chi <strong className="text-rose-600 dark:text-rose-400">{formatMoney(day?.expense || 0)}</strong>{day?.income > 0 && <> · Thu <strong className="text-emerald-700 dark:text-emerald-400">{formatMoney(day.income)}</strong></>}</span>
    </div>
    <div className="flex items-center justify-end gap-1 text-[10px] text-slate-500 dark:text-slate-400">
      <span className="mr-1">Ít</span>{shades.map((s, i) => <i key={i} className={`size-3 rounded-sm ${s}`} />)}<span className="ml-1">Nhiều</span>
      <span className="ml-3 inline-flex items-center gap-1"><i className="size-1.5 rounded-full bg-emerald-500" />có thu</span>
    </div>
  </section>;
}

/** One card, two views: grouped income/expense bars or the running balance line. */
export function CashflowCard({ title, rows, accumulated, unit = "kỳ" }) {
  const [view, setView] = useState("bars");
  const [selected, setSelected] = useState(null);
  const series = view === "bars" ? rows : accumulated;
  let fallback = series.length - 1;
  while (fallback > 0 && !series[fallback].income && !series[fallback].expense) fallback--;
  const index = Math.min(series.length - 1, selected ?? fallback);
  const active = series[index] || {};
  const label = (r) => r.title || r.label || (r.day ? `Ngày ${r.day}` : r.month ? `Tháng ${r.month}` : "");
  const max = Math.max(1, ...rows.flatMap((r) => [r.income, r.expense]));
  return <section className={`${panel} grid content-start gap-3`} aria-label={title}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className={cardTitle}>{title}</h2>
      <div role="tablist" aria-label="Kiểu biểu đồ" className="grid grid-cols-2 rounded-lg bg-slate-100 p-0.5 text-xs font-bold dark:bg-slate-800">
        {[["bars", "Thu – chi"], ["line", "Lũy kế"]].map(([id, text]) => <button key={id} type="button" role="tab" aria-selected={view === id}
          onClick={() => { setView(id); setSelected(null); }}
          className={`rounded-md px-2.5 py-1.5 transition ${view === id ? "bg-white text-emerald-700 shadow-sm dark:bg-slate-700 dark:text-emerald-300" : "text-slate-500 dark:text-slate-400"}`}>{text}</button>)}
      </div>
    </div>
    <div className="flex min-h-10 flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-xs">
      <span className="font-bold">{view === "bars" ? label(active) : `Đến ${label(active).toLowerCase()}`}</span>
      {view === "bars"
        ? <span className="tabular-nums"><span className="text-emerald-700 dark:text-emerald-400">Thu <strong>{formatMoney(active.income || 0)}</strong></span> · <span className="text-rose-600 dark:text-rose-400">Chi <strong>{formatMoney(active.expense || 0)}</strong></span></span>
        : <span className={`tabular-nums font-bold ${active.balance < 0 ? "text-rose-600 dark:text-rose-400" : "text-emerald-700 dark:text-emerald-400"}`}>Lũy kế {formatMoney(active.balance || 0)}</span>}
    </div>
    {view === "bars" ? <>
      <div className="grid h-36 items-end gap-1 border-b border-slate-200 dark:border-slate-700" style={{ gridTemplateColumns: `repeat(${rows.length},minmax(0,1fr))` }}>
        {rows.map((r, i) => <button key={label(r)} type="button" onClick={() => setSelected(i)} onMouseEnter={() => setSelected(i)}
          aria-label={`${label(r)}: thu ${formatMoney(r.income)}, chi ${formatMoney(r.expense)}`}
          className={`flex h-full min-w-0 items-end justify-center gap-0.5 rounded-t-md px-0.5 transition ${i === index ? "bg-emerald-500/10" : "hover:bg-slate-500/5"}`}>
          <span className="w-full max-w-5 rounded-t-[4px] bg-emerald-500" style={{ height: `${r.income ? Math.max(3, 100 * r.income / max) : 0}%` }} />
          <span className="w-full max-w-5 rounded-t-[4px] bg-rose-500" style={{ height: `${r.expense ? Math.max(3, 100 * r.expense / max) : 0}%` }} />
        </button>)}
      </div>
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${rows.length},minmax(0,1fr))` }}>
        {rows.map((r, i) => <span key={label(r)} className={`truncate text-center text-[10px] font-semibold ${i === index ? "text-slate-900 dark:text-white" : "text-slate-400"}`}>{r.label}</span>)}
      </div>
      <div className="flex gap-3 text-[11px] font-semibold text-slate-500 dark:text-slate-400"><span className="flex items-center gap-1"><i className="size-2 rounded-full bg-emerald-500" />Thu</span><span className="flex items-center gap-1"><i className="size-2 rounded-full bg-rose-500" />Chi</span><span className="ml-auto">Cột cao nhất {shortMoney(max)}</span></div>
    </> : <BalanceLine rows={accumulated} index={index} onSelect={setSelected} unit={unit} />}
  </section>;
}

function BalanceLine({ rows, index, onSelect }) {
  const values = rows.map((r) => Number(r.balance) || 0);
  const low = Math.min(0, ...values), high = Math.max(0, ...values);
  const pad = Math.max(1, high - low) * 0.1;
  const min = low - pad, max = high + pad;
  const W = 600, H = 160;
  const x = (i) => i / Math.max(1, rows.length - 1) * W;
  const y = (v) => H - (v - min) / (max - min) * H;
  const path = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const zero = y(0);
  const pick = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    onSelect(Math.max(0, Math.min(rows.length - 1, Math.round((event.clientX - box.left) / box.width * (rows.length - 1)))));
  };
  const v = values[index] ?? 0;
  return <div>
    <div className="relative h-36 cursor-crosshair touch-pan-y" onPointerMove={(e) => e.pointerType !== "touch" && pick(e)} onClick={pick}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" role="img" aria-label="Chênh lệch lũy kế">
        <line x1="0" x2={W} y1={zero} y2={zero} stroke="currentColor" strokeDasharray="4 5" opacity=".3" vectorEffect="non-scaling-stroke" />
        <path d={`${path} L${W},${zero} L0,${zero} Z`} fill={high >= Math.abs(low) ? "#10b981" : "#f43f5e"} opacity=".1" />
        <path d={path} fill="none" stroke={values.at(-1) >= 0 ? "#059669" : "#e11d48"} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <line x1={x(index)} x2={x(index)} y1="0" y2={H} stroke="currentColor" opacity=".2" vectorEffect="non-scaling-stroke" />
      </svg>
      <span aria-hidden="true" className={`absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white dark:ring-slate-900 ${v >= 0 ? "bg-emerald-600" : "bg-rose-600"}`}
        style={{ left: `${x(index) / W * 100}%`, top: `${y(v) / H * 100}%` }} />
      <span className="absolute left-0 top-0 text-[10px] font-semibold tabular-nums text-slate-400">{shortMoney(high)}</span>
      {low < 0 && <span className="absolute bottom-0 left-0 text-[10px] font-semibold tabular-nums text-slate-400">{shortMoney(low)}</span>}
    </div>
    <div className="mt-1 flex justify-between text-[10px] font-semibold text-slate-400"><span>{rows[0]?.label || "Ngày 1"}</span><span>Vạch đứt = 0 đ</span><span>{rows.at(-1)?.label || `Ngày ${rows.length}`}</span></div>
  </div>;
}

/** Biggest single expenses of the period. */
export function TopExpenses({ items, getCategoryById, title = "Khoản chi lớn nhất" }) {
  return <section className={`${panel} grid content-start gap-2`} aria-label={title}>
    <h2 className={cardTitle}>{title}</h2>
    {items.length === 0 ? <p className={muted}>Chưa có khoản chi.</p> : <ol className="grid">
      {items.map((tx, i) => {
        const category = getCategoryById(tx.category);
        return <li key={tx.id || i} className="flex min-w-0 items-center gap-2.5 border-b border-slate-100 py-2 last:border-0 dark:border-slate-800">
          <span className="w-4 shrink-0 text-center text-xs font-bold text-slate-400">{i + 1}</span>
          <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-base dark:bg-slate-800">{category.icon || "•"}</span>
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{tx.note || tx.title || category.name}</span>
            <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">{category.name} · {tx.date.split("-").reverse().join("/")}</span></span>
          <span className="shrink-0 text-sm font-bold tabular-nums text-rose-600 dark:text-rose-400">{formatMoney(tx.amount)}</span>
        </li>;
      })}
    </ol>}
  </section>;
}

/** Where the money came from: one-hue bars with direct labels. */
export function IncomeSources({ items, getCategoryById }) {
  const total = items.reduce((s, i) => s + i.amount, 0);
  return <section className={`${panel} grid content-start gap-2.5`} aria-label="Nguồn thu">
    <div className="flex items-center justify-between gap-2"><h2 className={cardTitle}>Nguồn thu</h2><span className="text-xs font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{formatMoney(total)}</span></div>
    {items.length === 0 ? <p className={muted}>Chưa có khoản thu.</p> : items.slice(0, 5).map((item) => {
      const category = getCategoryById(item.id);
      const pct = Math.round(item.amount / total * 100);
      return <div key={item.id} className="grid gap-1">
        <div className="flex justify-between gap-2 text-xs"><span className="truncate font-semibold">{category.name}</span><span className="shrink-0 tabular-nums text-slate-600 dark:text-slate-300">{formatMoney(item.amount)} · {pct}%</span></div>
        <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct}%` }} /></div>
      </div>;
    })}
  </section>;
}

/** Top categories × 12 months, shaded by amount. Tap a cell for the exact figure. */
export function CategoryHeatmap({ rows, getCategoryById }) {
  const max = Math.max(1, ...rows.flatMap((r) => r.months));
  const [cell, setCell] = useState(null);
  const shade = (v) => {
    if (v <= 0) return { className: "bg-slate-50 dark:bg-slate-800/60" };
    return { className: "bg-rose-500", style: { opacity: 0.18 + 0.82 * v / max } };
  };
  const active = useMemo(() => cell && rows.find((r) => r.id === cell.id), [cell, rows]);
  if (!rows.length) return null;
  return <section className={`${panel} grid content-start gap-3`} aria-label="Danh mục chi theo tháng">
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className={cardTitle}>Danh mục chi theo tháng</h2>
      <span className="text-xs text-slate-500 dark:text-slate-400">{active ? <>{getCategoryById(active.id).name} · T{cell.month + 1}: <strong className="tabular-nums text-slate-800 dark:text-slate-100">{formatMoney(active.months[cell.month])}</strong></> : "Chạm vào ô để xem số tiền"}</span></div>
    <div className="grid grid-cols-[minmax(64px,7rem)_repeat(12,minmax(0,1fr))] items-center gap-[3px]">
      <span />
      {Array.from({ length: 12 }, (_, m) => <span key={m} className="text-center text-[9px] font-bold text-slate-400 sm:text-[10px]">{m + 1}</span>)}
      {rows.map((row) => {
        const category = getCategoryById(row.id);
        return [<span key={`${row.id}-n`} className="truncate pr-1 text-[11px] font-semibold sm:text-xs" title={category.name}>{category.icon} {category.name}</span>,
          ...row.months.map((v, m) => {
            const s = shade(v);
            const on = cell?.id === row.id && cell.month === m;
            return <button key={`${row.id}-${m}`} type="button" onClick={() => setCell({ id: row.id, month: m })}
              aria-label={`${category.name} tháng ${m + 1}: ${formatMoney(v)}`} title={`${category.name} · T${m + 1}: ${formatMoney(v)}`}
              className={`relative aspect-square w-full rounded-[3px] ${on ? "ring-2 ring-emerald-600 dark:ring-emerald-400" : ""}`}>
              <span className={`absolute inset-0 rounded-[3px] ${s.className}`} style={s.style} />
            </button>;
          })];
      })}
    </div>
    <p className="text-[11px] text-slate-500 dark:text-slate-400">Ô càng đậm, chi càng nhiều (đậm nhất {shortMoney(max)}). Hiển thị 6 danh mục chi lớn nhất năm.</p>
  </section>;
}
