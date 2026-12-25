import { useMemo, useState } from "react";
import { useCategories } from "../../context/CategoryContext";
import { formatMoney } from "../../utils/money.js";
import { isActual, localDate } from "../../utils/finance";
import { dayHeading } from "../../utils/dayHeading";
import { alertBox, button, danger, ghost, iconButton, muted } from "./ui";
import NavIcon from "./NavIcon";

const tag = "rounded-md px-1.5 py-0.5 text-[11px] font-semibold";
const TAGS = {
  mindx: ["Theo bảng lương", "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"],
  recurring: ["Lặp hằng tháng", "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"],
  social: ["Sổ mừng", "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300"],
};

/** Rows already sorted by the caller; consecutive rows of one day share a heading and a day total. */
function groupByDay(rows) {
  const days = [];
  for (const tx of rows) {
    const last = days.at(-1);
    if (last?.date === tx.date) last.rows.push(tx); else days.push({ date: tx.date, rows: [tx] });
  }
  return days;
}

export default function TransactionList({ rows, onEdit, onDelete, onSocialNavigate, onRecurringPayment, compact = false }) {
  const { getCategoryById } = useCategories();
  const [pending, setPending] = useState(null);
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(null);
  const days = useMemo(() => groupByDay(rows), [rows]);
  const today = localDate();
  async function remove(id) {
    try {
      await onDelete(id);
      setPending(null);
      setError("");
    } catch (reason) {
      setError(reason.message || "Chưa xóa được giao dịch.");
    }
  }
  async function pay(tx) {
    if (!onRecurringPayment || paying) return;
    setPaying(tx.id); setError("");
    try { await onRecurringPayment(tx); }
    catch (reason) { setError(reason.message || "Không ghi được khoản định kỳ."); }
    finally { setPaying(null); }
  }
  if (!rows.length) return <p className={`py-10 text-center ${muted}`}>Chưa có giao dịch phù hợp.</p>;

  function renderRow(tx) {
    const category = getCategoryById(tx.category);
    const title = tx.virtual ? (tx.title || tx.note || category.name) : (tx.note || category.name);
    const editable = !tx.virtual && tx.origin !== "social" && Boolean(onEdit);
    const subtitle = [compact ? dayHeading(tx.date, today) : null, title !== category.name && category.name, tx.origin !== "social" && !tx.virtual && tx.source,
      tx.taxAmount > 0 && `${tx.payrollReceived ? "đã" : "ước tính"} trừ thuế ${formatMoney(tx.taxAmount)}`].filter(Boolean).join(", ");
    const tags = [tx.origin === "mindx" && !tx.payrollReceived ? ["Dự kiến, chờ bảng lương", "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300"] : TAGS[tx.origin] && (tx.origin === "recurring" && tx.autoAccrued ? ["Định kỳ, tự tính trong tháng", TAGS.recurring[1]] : TAGS[tx.origin]),
      tx.replaced && ["Ghi tay, đã thay bằng bảng lương", "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"],
      !tx.replaced && !isActual(tx) && tx.origin !== "mindx" && ["Dự kiến", "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-300"]].filter(Boolean);
    const content = <>
      <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-lg dark:bg-slate-800">{category.icon}</span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 break-words text-sm font-semibold leading-5">{title}</span>
        {(subtitle || tags.length > 0) && <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          {subtitle && <span className="line-clamp-2 min-w-0 break-words">{subtitle}</span>}
          {tags.map(([text, tone]) => <span key={text} className={`${tag} ${tone}`}>{text}</span>)}
        </span>}
      </span>
      <span className={`shrink-0 whitespace-nowrap text-right text-[15px] font-bold tabular-nums ${tx.replaced ? "font-normal text-slate-500 line-through dark:text-slate-400" : tx.type === "income" ? "text-emerald-700 dark:text-emerald-400" : ""}`}>
        {tx.type === "income" ? "+" : "−"}{formatMoney(tx.amount)}
      </span>
    </>;
    const rowClass = "-mx-2 flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-1.5 text-left";
    const tap = "cursor-pointer transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-600 active:bg-slate-100 dark:hover:bg-slate-800/60 dark:active:bg-slate-800";
    const waiting = tx.date > today;
    return <article className="group flex flex-wrap items-center gap-x-3">
      {editable ? <button type="button" className={`${rowClass} ${tap}`} aria-label={`Sửa ${tx.note || category.name}`} onClick={() => onEdit(tx)}>{content}</button>
        : tx.origin === "social" && onSocialNavigate ? <button type="button" className={`${rowClass} ${tap}`} aria-label={`Xem trong sổ: ${title}`} onClick={onSocialNavigate}>{content}</button>
        : <div className={rowClass}>{content}</div>}
      {tx.virtual && !(tx.origin === "mindx" || tx.autoAccrued) && <button type="button" className={`${button} !min-h-10 max-sm:mb-2 max-sm:w-full`} disabled={paying === tx.id || waiting || !onRecurringPayment} onClick={() => pay(tx)}
        title={waiting ? "Chỉ ghi nhận khi đến hạn" : "Ghi khoản thu/chi thực tế"}>
        {paying === tx.id ? "Đang lưu…" : waiting ? "Chưa đến hạn" : tx.type === "income" ? "Ghi đã nhận" : "Ghi đã chi"}</button>}
      {editable && (pending === tx.id ? <div className="mb-2 flex w-full items-center justify-end gap-2 rounded-xl bg-rose-50 py-1.5 pl-4 pr-1.5 dark:bg-rose-950/60">
        <span className="mr-auto text-sm font-semibold text-rose-700 dark:text-rose-300">Xóa khoản này?</span>
        <button type="button" className={`${ghost} !min-h-10`} onClick={() => setPending(null)}>Hủy</button>
        <button type="button" className={`${danger} !min-h-10`} onClick={() => remove(tx.id)}>Xác nhận</button>
      </div> : <button type="button" className={`${iconButton} -mr-2 max-sm:-ml-2 text-slate-400 hover:!text-rose-600 dark:text-slate-500 dark:hover:!text-rose-400`} aria-label={`Xóa ${tx.note || category.name}`} title="Xóa"
        onClick={() => { setPending(tx.id); setError(""); }}><NavIcon name="trash" size={18} /></button>)}
    </article>;
  }

  if (compact) return <div className="grid gap-x-10 md:grid-cols-2">{rows.map((tx) => <div key={tx.id}>{renderRow(tx)}</div>)}</div>;

  return <div className="grid gap-3">
    {error && <p role="alert" className={alertBox}>{error}</p>}
    {days.map((day, index) => {
      const net = day.rows.reduce((sum, tx) => sum + (tx.replaced ? 0 : tx.type === "income" ? tx.amount : -tx.amount), 0);
      return <section key={`${day.date}-${index}`}>
        <h3 className="flex items-baseline justify-between gap-3 border-b border-slate-100 pb-1.5 text-[13px] font-semibold text-slate-600 dark:border-slate-800 dark:text-slate-300">
          <span>{dayHeading(day.date, today)}</span>
          {day.rows.length > 1 && <span className="font-medium tabular-nums text-slate-500 dark:text-slate-400">{net > 0 ? "+" : net < 0 ? "−" : ""}{formatMoney(Math.abs(net))}</span>}
        </h3>
        <div className="pt-1">{day.rows.map((tx) => <div key={tx.id}>{renderRow(tx)}</div>)}</div>
      </section>;
    })}
  </div>;
}
