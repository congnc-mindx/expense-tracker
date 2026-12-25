import { useState } from "react";
import RecurringRuleDialog from "./RecurringRuleDialog";
import { useCategories } from "../../context/CategoryContext";
import { formatMoney } from "../../utils/money";
import { recurringType } from "../../utils/recurringExpenses";
import Segmented from "../common/Segmented";
import NavIcon from "../finance/NavIcon";
import { button, ghost, heading, iconButton, muted, panel } from "../finance/ui";
import useIncrementalList from "../common/useIncrementalList";
import LoadMoreButton from "../common/LoadMoreButton";

/** Shared management surface for recurring income AND expense, including legacy expense rules. */
export default function RecurringManager({ rules, month, onSave, onRemove, onToggle, onCreate, busy, error }) {
  const { getCategoryById } = useCategories();
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState("all");
  const [working, setWorking] = useState("");
  const [localError, setLocalError] = useState("");
  const visibleRules = rules.filter((rule) => !rule.archived);
  const filtered = visibleRules.filter(rule => filter === "all" || recurringType(rule) === filter)
    .sort((a, b) => Number(b.active) - Number(a.active) || (b.updatedAt || 0) - (a.updatedAt || 0));
  const paging = useIncrementalList(filtered, [filter], 10);
  const income = visibleRules.filter(rule => recurringType(rule) === "income").length;
  const expense = visibleRules.filter(rule => recurringType(rule) === "expense").length;

  async function apply(action, rule) {
    if (busy || working) return;
    setWorking(rule.id); setLocalError("");
    try { await action(rule); }
    catch (reason) { setLocalError(reason.message || "Không cập nhật được lịch định kỳ."); }
    finally { setWorking(""); }
  }
  return <section className={`${panel} min-w-0`} aria-label="Quản lý khoản định kỳ">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h2 className={heading}>Khoản thu chi định kỳ</h2>
        <p className={`mt-1 max-w-2xl ${muted}`}>Khoản chi tự tính từ tháng đến hạn; khoản thu khác vẫn ghi nhận khi nhận tiền.</p></div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} onClick={() => onCreate("expense")}><NavIcon name="plus" size={18} />Khoản chi</button>
        <button type="button" className={button} onClick={() => onCreate("income")}><NavIcon name="plus" size={18} />Khoản thu</button>
      </div>
    </div>
    <Segmented small label="Lọc loại khoản định kỳ" value={filter} onChange={setFilter} className="mt-4 w-full sm:w-96"
      options={[{ value: "all", label: "Tất cả", count: visibleRules.length }, { value: "expense", label: "Khoản chi", count: expense }, { value: "income", label: "Khoản thu", count: income }]} />
    {(localError || error) && <p role="alert" className="mt-3 text-sm text-rose-600 dark:text-rose-400">{localError || error}</p>}
    {filtered.length ? <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
      {paging.visible.map(rule => <article key={rule.id} className="flex flex-wrap items-center gap-3 py-4">
        <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-xl ${recurringType(rule) === "income" ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" : "bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300"}`}><NavIcon name="repeat" size={20} /></span>
        <div className="min-w-0 flex-[1_1_200px]">
          <p className="break-words text-sm font-bold">{rule.title}</p>
          <p className={`mt-1 text-xs ${muted}`}>{getCategoryById(rule.category).name}, ngày {rule.day} mỗi tháng</p>
          <p className={`mt-1 text-xs font-semibold ${rule.active ? "text-emerald-700 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}`}>{rule.active ? "Đang lặp" : "Tạm dừng"}{rule.endMonth ? `, đến hết ${rule.endMonth.split("-").reverse().join("/")}` : ""}</p>
        </div>
        <p className={`font-bold tabular-nums ${recurringType(rule) === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>{recurringType(rule) === "income" ? "+" : "−"}{formatMoney(rule.amount)}</p>
        <div className="-mr-2 flex items-center max-sm:ml-auto">
          <button type="button" disabled={busy || Boolean(working)} className={`${ghost} !min-h-10 !px-3`} onClick={() => apply(onToggle, rule)}>{rule.active ? "Tạm dừng" : "Tiếp tục"}</button>
          <button type="button" disabled={busy || Boolean(working)} className={iconButton} title="Sửa" aria-label={`Sửa ${rule.title}`} onClick={() => setEditing(rule)}><NavIcon name="edit" size={18} /></button>
          <button type="button" disabled={busy || Boolean(working)} className={`${iconButton} hover:!text-rose-600`} title="Xóa" aria-label={`Xóa ${rule.title}`} onClick={() => apply(onRemove, rule)}><NavIcon name="trash" size={18} /></button>
        </div>
      </article>)}
      <LoadMoreButton remaining={paging.remaining} batch={10} onClick={paging.loadMore} noun="lịch" />
    </div> : <div className="mt-5 rounded-xl border border-dashed border-slate-200 px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400 dark:border-slate-700">Chưa có khoản nào. Thêm tiền nhà, tiền mạng hoặc lương để khỏi phải ghi lại mỗi tháng.</div>}
    {editing && <RecurringRuleDialog rule={editing} month={month} onSave={onSave} onClose={() => setEditing(null)}/>}
  </section>;
}
