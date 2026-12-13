import { useState } from "react";
import { useCategories } from "../../context/CategoryContext";
import { formatMoney } from "../../utils/money.js";
import { isActual, localDate } from "../../utils/finance";
import { button, muted } from "./ui";
import NavIcon from "./NavIcon";

export default function TransactionList({ rows, onEdit, onDelete, onSocialNavigate, onRecurringPayment }) {
  const { getCategoryById } = useCategories();
  const [pending, setPending] = useState(null);
  const [error, setError] = useState("");
  async function remove(id) {
    try {
      await onDelete(id);
      setPending(null);
      setError("");
    } catch (reason) {
      setError(reason.message || "Chưa xóa được giao dịch.");
    }
  }
  const [paying,setPaying]=useState(null);
  async function pay(tx) {
    if (!onRecurringPayment || paying) return;
    setPaying(tx.id);setError("");
    try { await onRecurringPayment(tx); }
    catch(reason) { setError(reason.message || "Không ghi được khoản định kỳ."); }
    finally { setPaying(null); }
  }
  if (!rows.length)
    return (
      <p className={`py-10 text-center ${muted}`}>Chưa có giao dịch phù hợp.</p>
    );
  return (
    <div className="divide-y divide-slate-100 dark:divide-slate-800">
      {error && (
        <p role="alert" className="py-3 text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
      {rows.map((tx) => {
        const category = getCategoryById(tx.category);
        const title = tx.virtual ? (tx.title || tx.note || category.name) : (tx.note || category.name);
        const editable = !tx.virtual && tx.origin !== "social" && Boolean(onEdit);
        const content = <>
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-xl dark:bg-slate-800">
            {category.icon}
          </span>
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 break-words text-sm font-semibold">{title}</span>
            <span className={`mt-0.5 block truncate text-xs ${muted}`}>
              {category.name}{tx.source ? ` · ${tx.source}` : ""} · {tx.date.split("-").reverse().join("/")}
            </span>
            {(tx.origin === "mindx" || tx.origin === "recurring" || !isActual(tx) || tx.origin === "social") && <span className="mt-1 flex flex-wrap gap-1">
              {tx.origin === "mindx" && <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">Lương mindX · tự đồng bộ</span>}
              {tx.origin === "recurring" && <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">{tx.autoAccrued ? "Chi định kỳ · tự tính trong tháng" : "Lặp hằng tháng"}</span>}
              {tx.origin === "social" && <span className="rounded-md bg-pink-50 px-1.5 py-0.5 text-[11px] font-semibold text-pink-700 dark:bg-pink-950/40 dark:text-pink-300">Sổ mừng</span>}
              {!isActual(tx) && <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">Dự kiến</span>}
            </span>}
          </span>
          <span className={`shrink-0 whitespace-nowrap text-right text-sm font-bold tabular-nums ${tx.type === "income" ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
            {tx.type === "income" ? "+" : "−"}{formatMoney(tx.amount)}
          </span>
        </>;
        const rowClass = "-mx-2 flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-2 text-left";
        return (
          <article key={tx.id} className="flex flex-wrap items-center gap-x-1 gap-y-2 py-1.5 sm:gap-x-3 sm:py-2">
            {editable ? <button type="button" className={`${rowClass} cursor-pointer transition-colors hover:bg-slate-50 active:bg-emerald-50 dark:hover:bg-slate-800/60 dark:active:bg-slate-800`}
              aria-label={`Sửa ${tx.note || category.name}`} onClick={() => onEdit(tx)}>{content}</button>
              : tx.origin === "social" && onSocialNavigate ? <button type="button" className={`${rowClass} cursor-pointer transition-colors hover:bg-slate-50 active:bg-emerald-50 dark:hover:bg-slate-800/60`}
                aria-label={`Xem trong sổ: ${title}`} onClick={onSocialNavigate}>{content}</button>
              : <div className={rowClass}>{content}</div>}
            {tx.virtual && !(tx.origin === "mindx" || tx.autoAccrued) && <div className="flex w-full justify-end sm:w-auto">
              <button type="button" className={`${button} !min-h-9 !text-xs`} disabled={paying===tx.id || tx.date>localDate() || !onRecurringPayment} onClick={()=>pay(tx)}
                title={tx.date>localDate()?"Chỉ ghi nhận khi đến hạn":"Ghi khoản thu/chi thực tế vào Firebase"}>
                {paying===tx.id ? "Đang lưu…" : tx.date>localDate() ? "Chưa đến hạn" : tx.type === "income" ? "Ghi đã nhận" : "Ghi đã chi"}
              </button>
            </div>}
            {editable && (pending === tx.id ? (
              <div className="flex w-full items-center justify-end gap-2 rounded-xl bg-rose-50 p-2 dark:bg-rose-950/30 sm:w-auto sm:bg-transparent sm:p-0 dark:sm:bg-transparent">
                <span className="mr-auto text-xs font-semibold text-rose-700 dark:text-rose-300 sm:mr-0">Xóa khoản này?</span>
                <button type="button" className={`${button} !min-h-9 !border-rose-300 !text-rose-700 dark:!text-rose-300`} onClick={() => remove(tx.id)}>Xác nhận</button>
                <button type="button" className={`${button} !min-h-9`} onClick={() => setPending(null)}>Hủy</button>
              </div>
            ) : (
              <div className="flex shrink-0 gap-2">
                <button type="button" className={`${button} max-sm:!hidden`} tabIndex={-1} aria-hidden="true" onClick={() => onEdit(tx)}>Sửa</button>
                <button type="button" className={`${button} !size-10 !min-h-10 !p-0 text-slate-400 hover:!text-rose-600 sm:!size-auto sm:!min-h-11 sm:!px-4 sm:text-slate-700 dark:sm:text-slate-200`}
                  aria-label={`Xóa ${tx.note || category.name}`} title="Xóa"
                  onClick={() => { setPending(tx.id); setError(""); }}>
                  <NavIcon name="trash" size={18} className="sm:hidden" /><span className="hidden sm:inline">Xóa</span>
                </button>
              </div>
            ))}
          </article>
        );
      })}
    </div>
  );
}
