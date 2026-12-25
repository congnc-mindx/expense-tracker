import { useMemo, useState } from "react";
import { annualCashflow } from "../../utils/annualCashflow";
import { formatMoney } from "../../utils/money";
import { heading, muted, panel } from "./ui";

const axisNumber = (amount) => {
  if (amount >= 1_000_000_000)
    return `${(amount / 1_000_000_000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} tỷ`;
  if (amount >= 1_000_000)
    return `${(amount / 1_000_000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}tr`;
  if (amount >= 1_000) return `${Math.round(amount / 1_000)}k`;
  return String(Math.round(amount));
};

export default function AnnualCashflowChart({
  transactions,
  selectedMonth,
  onMonthChange,
}) {
  const year = Number(selectedMonth.slice(0, 4));
  const { months, income, expense, balance, scale } = useMemo(
    () => annualCashflow(transactions, year),
    [transactions, year],
  );
  const [hovered, setHovered] = useState(null);
  const shown = months.find((month) => month.key === hovered) || months.find((month) => month.key === selectedMonth) || months[0];
  const hasData = income > 0 || expense > 0;

  return <section className={panel} aria-labelledby="annual-cashflow-title">
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
      <div><h2 id="annual-cashflow-title" className={heading}>Thu và chi năm {year}</h2>
        <p className="text-[13px] tabular-nums text-slate-500 dark:text-slate-400">Cả năm {balance < 0 ? "chi nhiều hơn thu" : "còn dư"} {formatMoney(Math.abs(balance))}</p></div>
      {/* Follows the pointer; returns to the selected month when it leaves. */}
      <dl className="grid grid-cols-[auto_auto] gap-x-3 text-[13px] leading-5 max-sm:flex max-sm:w-full max-sm:flex-wrap max-sm:gap-x-4" aria-live="polite">
        <dt className="col-span-2 font-bold sm:text-right">Tháng {shown.month}</dt>
        {[["Thu", shown.income, "bg-emerald-500"], ["Chi", shown.expense, "bg-rose-500"]].map(([label, value, dot]) => <div key={label} className="contents max-sm:flex max-sm:gap-1.5">
          <dt className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300"><i aria-hidden="true" className={`size-2.5 rounded-[3px] ${dot}`} />{label}</dt>
          <dd className="text-right font-bold tabular-nums">{formatMoney(value)}</dd></div>)}
      </dl>
    </div>

    <div className="mt-5 grid grid-cols-[2.5rem_minmax(0,1fr)] gap-2">
      <div aria-hidden="true" className="flex h-44 flex-col justify-between text-right text-[11px] leading-none tabular-nums text-slate-500 dark:text-slate-400 sm:h-56">
        {[1, 0.5, 0].map((part) => <span key={part} className={part === 1 ? "-mt-1" : part === 0 ? "-mb-1" : ""}>{part ? axisNumber(scale * part) : 0}</span>)}
      </div>
      <div className="min-w-0">
        <div className="relative h-44 sm:h-56" onPointerLeave={() => setHovered(null)}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col justify-between">
            {[0, 1, 2].map((line) => <div key={line} className="border-t border-slate-200 dark:border-slate-800" />)}</div>
          <div className="relative grid h-full grid-cols-12">
            {months.map((month) => {
              const selected = selectedMonth === month.key;
              return <button key={month.key} type="button" onClick={() => onMonthChange(month.key)} onPointerEnter={(event) => event.pointerType !== "touch" && setHovered(month.key)} onFocus={() => setHovered(month.key)} onBlur={() => setHovered(null)}
                aria-label={`Tháng ${month.month}: thu nhập ${formatMoney(month.income)}, chi tiêu ${formatMoney(month.expense)}. Chọn tháng này`} aria-pressed={selected}
                className={`flex h-full min-w-0 cursor-pointer items-end justify-center gap-0.5 rounded-t-lg px-[12%] transition-colors focus-visible:outline-2 focus-visible:outline-emerald-600 ${selected ? "bg-slate-100 dark:bg-slate-800/70" : "hover:bg-slate-50 dark:hover:bg-slate-800/40"}`}>
                <span aria-hidden="true" className="w-full max-w-4 rounded-t-[4px] bg-emerald-500 transition-[height] duration-500 ease-out" style={{ height: `${month.income / scale * 100}%` }} />
                <span aria-hidden="true" className="w-full max-w-4 rounded-t-[4px] bg-rose-500 transition-[height] duration-500 ease-out" style={{ height: `${month.expense / scale * 100}%` }} />
              </button>;
            })}
          </div>
        </div>
        <div aria-hidden="true" className="mt-2 grid grid-cols-12">
          {months.map((month) => <span key={month.key} className={`text-center text-xs tabular-nums ${selectedMonth === month.key ? "font-bold" : "text-slate-500 dark:text-slate-400"}`}>{month.month}</span>)}
        </div>
      </div>
    </div>
    {!hasData && <p className={`mt-3 text-center ${muted}`}>Năm này chưa có khoản thu hoặc chi.</p>}
  </section>;
}
