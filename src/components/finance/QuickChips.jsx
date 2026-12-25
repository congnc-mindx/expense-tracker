import { useRef } from "react";
import { shortMoney } from "../../utils/money";
import { chip } from "./ui";
import NavIcon from "./NavIcon";

/** One tap records the entry. Dashed = suggested from habit, solid = pinned by the user. */
export default function QuickChips({ items, onUse, onManage, disabled = false }) {
  const last = useRef({ id: "", at: 0 });
  function use(item, at) {
    // A double tap must not record the same meal twice.
    if (last.current.id === item.id && at - last.current.at < 900) return;
    last.current = { id: item.id, at };
    onUse(item);
  }
  return <div className="flex min-w-0 gap-2 zw-fade-x overflow-x-auto overscroll-x-contain p-0.5 [scrollbar-width:none]" role="group" aria-label="Khoản hay dùng">
    {items.map((item) => <button key={item.id} type="button" disabled={disabled} onClick={(event) => use(item, event.timeStamp)}
      aria-label={`Ghi ngay ${item.title} ${shortMoney(item.amount)}`}
      className={`${chip} !min-h-11 max-w-[15rem] shrink-0 bg-white dark:bg-slate-900 ${item.suggested ? "border-dashed" : ""}`}>
      <span aria-hidden="true">{item.icon}</span>
      <span className="truncate">{item.title}</span>
      <span className={`shrink-0 font-bold tabular-nums ${item.type === "income" ? "text-emerald-700 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>{shortMoney(item.amount)}</span>
    </button>)}
    <button type="button" disabled={disabled} onClick={onManage} className={`${chip} !min-h-11 shrink-0 !border-transparent !text-emerald-700 dark:!text-emerald-400`}>
      <NavIcon name={items.length ? "edit" : "plus"} size={16} />{items.length ? "Sửa mẫu" : "Tạo mẫu nhập nhanh"}
    </button>
  </div>;
}
