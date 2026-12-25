import { formatMoney } from "../../utils/money";
import { panel } from "./ui";

/** The month as one flow: money in is the track, money out fills it, the budget is a mark on the way. */
export default function MonthFlow({ income, expense, expected = 0, budget = 0, daysLeft = 0, onBudget }) {
  const left = income - expense;
  const scale = Math.max(income + expected, expense, budget);
  const share = (value) => scale > 0 ? Math.min(100, value / scale * 100) : 0;
  const room = budget - expense;
  const perDay = budget > 0 && room > 0 && daysLeft > 0 ? Math.floor(room / daysLeft / 1000) * 1000 : 0;
  const mark = share(budget);
  return <section className={`${panel} grid gap-5`} aria-label="Dòng tiền trong tháng">
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <p className="text-sm text-slate-600 dark:text-slate-300">{left < 0 ? "Chi nhiều hơn thu" : "Thu trừ chi còn lại"}</p>
        <p className={`mt-1 break-words text-[2rem] font-extrabold leading-tight tracking-tight tabular-nums sm:text-[2.75rem] ${left < 0 ? "text-rose-600 dark:text-rose-400" : ""}`}>{formatMoney(Math.abs(left))}</p>
        {expected > 0 && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Nếu nhận đủ khoản dự kiến: {left + expected < 0 ? "thiếu" : "còn"} <strong className="tabular-nums text-slate-900 dark:text-white">{formatMoney(Math.abs(left + expected))}</strong></p>}
      </div>
      <div className="text-sm sm:text-right">
        {budget > 0 ? <>
          <p className="text-slate-600 dark:text-slate-300">{room < 0 ? "Vượt ngân sách" : "Ngân sách còn"} <strong className={`tabular-nums ${room < 0 ? "text-rose-600 dark:text-rose-400" : "text-slate-900 dark:text-white"}`}>{formatMoney(Math.abs(room))}</strong></p>
          <p className="mt-0.5 text-[13px] text-slate-500 dark:text-slate-400">{room < 0 ? `Đã dùng ${Math.round(expense / budget * 100)}% hạn mức` : perDay > 0 ? `Chi khoảng ${formatMoney(perDay)} mỗi ngày là vừa` : `Đã dùng ${Math.round(expense / budget * 100)}% hạn mức`}</p>
        </> : <button type="button" className="min-h-10 font-semibold text-emerald-700 hover:underline dark:text-emerald-400" onClick={onBudget}>Đặt ngân sách tháng</button>}
      </div>
    </div>

    <div role="img" aria-label={`Thu ${formatMoney(income)}${expected > 0 ? `, dự kiến thu thêm ${formatMoney(expected)}` : ""}, chi ${formatMoney(expense)}${budget > 0 ? `, ngân sách ${formatMoney(budget)}` : ""}`} className={budget > 0 ? "pb-6" : ""}>
      <div className="relative">
        <div className="relative h-5 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800 sm:h-6">
          {expected > 0 && <div className="zw-hatch absolute inset-y-0 left-0 transition-[width] duration-500 ease-out" style={{ width: `${share(income + expected)}%` }} />}
          <div className="absolute inset-y-0 left-0 bg-emerald-500 transition-[width] duration-500 ease-out dark:bg-emerald-600" style={{ width: `${share(income)}%` }} />
          <div className="absolute inset-y-0 left-0 border-r-2 border-white bg-rose-500 transition-[width] duration-500 ease-out dark:border-slate-900" style={{ width: `${share(expense)}%` }} />
        </div>
        {budget > 0 && <div aria-hidden="true" className="absolute -top-1 bottom-[-0.375rem] w-0.5 rounded bg-slate-900 transition-[left] duration-500 ease-out dark:bg-white" style={{ left: `calc(${mark}% - 1px)` }}>
          <span className={`absolute top-full whitespace-nowrap pt-0.5 text-xs text-slate-600 dark:text-slate-300 ${mark > 60 ? "right-0" : "left-0"}`}>Ngân sách {formatMoney(budget)}</span></div>}
      </div>
    </div>

    <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
      {[["Đã nhận", income, "bg-emerald-500 dark:bg-emerald-600"], ["Đã chi", expense, "bg-rose-500"], ...(expected > 0 ? [["Dự kiến thu thêm", expected, "zw-hatch"]] : [])].map(([label, value, dot]) => <div key={label} className="flex items-center gap-2">
        <dt className="flex items-center gap-2 text-slate-600 dark:text-slate-300"><i aria-hidden="true" className={`size-2.5 rounded-[3px] ${dot}`} />{label}</dt>
        <dd className="font-bold tabular-nums">{formatMoney(value)}</dd></div>)}
    </dl>
  </section>;
}
