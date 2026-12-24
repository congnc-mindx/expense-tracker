import { useRef } from "react";
import { shortMoney } from "../../utils/money";

const chip = "inline-flex min-h-11 max-w-[15rem] shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 disabled:opacity-50";

/** One tap records the entry. Dashed = suggested from habit, solid = pinned by the user. */
export default function QuickChips({ items, onUse, onManage, disabled = false }) {
  const last = useRef({ id: "", at: 0 });
  function use(item, at) {
    // A double tap must not record the same meal twice.
    if (last.current.id === item.id && at - last.current.at < 900) return;
    last.current = { id: item.id, at };
    onUse(item);
  }
  return <div className="flex min-w-0 gap-2 overflow-x-auto overscroll-x-contain p-0.5 [scrollbar-width:none]" role="group" aria-label="Khoản hay dùng">
    {items.map((item) => <button key={item.id} type="button" disabled={disabled} onClick={(event) => use(item, event.timeStamp)}
      aria-label={`Ghi ngay ${item.title} ${shortMoney(item.amount)}`}
      className={`${chip} ${item.suggested ? "border-dashed" : ""} border-slate-300 bg-white text-slate-700 hover:border-emerald-500 hover:bg-emerald-50 active:bg-emerald-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800`}>
      <span aria-hidden="true">{item.icon}</span>
      <span className="truncate">{item.title}</span>
      <span className={`shrink-0 font-extrabold tabular-nums ${item.type === "income" ? "text-emerald-700 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>{shortMoney(item.amount)}</span>
    </button>)}
    <button type="button" disabled={disabled} onClick={onManage} className={`${chip} border-transparent text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-slate-800`}>
      {items.length ? "Sửa mẫu" : "+ Tạo mẫu nhập nhanh"}
    </button>
  </div>;
}
