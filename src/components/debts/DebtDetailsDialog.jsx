import { useState } from "react";
import DatePicker from "../common/DatePicker";
import Modal from "../common/Modal";
import Meter from "../common/Meter";
import { Field, MoneyField } from "../common/Field";
import NavIcon from "../finance/NavIcon";
import { button, chip, chipOn, ghostDanger, iconButton, input, muted, primary, well } from "../finance/ui";
import { formatMoney } from "../../utils/money";
import { formatVndAsThousands, parseThousandsToVnd } from "../../utils/moneyInput";
import { debtPaidPercent, debtPayments, debtStatus, outstandingDebtAmount, paidDebtAmount } from "../../utils/debts";
import { localDate } from "../../utils/finance";
import { useConfirm } from "../common/ConfirmProvider";
import useIncrementalList from "../common/useIncrementalList";
import LoadMoreButton from "../common/LoadMoreButton";

const formatDate = (value) => value ? value.split("-").reverse().join("/") : "—";

export default function DebtDetailsDialog({ debt, onClose, onEdit, onDelete, onPayment, onRemovePayment }) {
  const confirm = useConfirm();
  const [amountText, setAmountText] = useState("");
  const [date, setDate] = useState(localDate());
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const rest = outstandingDebtAmount(debt);
  const paid = paidDebtAmount(debt);
  const payments = debtPayments(debt).slice().sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0));
  const paging = useIncrementalList(payments, [debt.id], 10);
  const parsed = parseThousandsToVnd(amountText);
  const isReceivable = debt.direction === "receivable";
  const status = debtStatus(debt);

  const fill = (value) => { setAmountText(formatVndAsThousands(value)); setError(""); };
  async function submit(event) {
    event.preventDefault();
    if (busy || rest <= 0) return;
    const amount = parsed;
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > rest) {
      setError("Nhập số tiền hợp lệ và không vượt số còn nợ."); return;
    }
    if (date > localDate()) { setError("Ngày thanh toán không hợp lệ: ngày này chưa tới."); return; }
    if (date < debt.date) { setError("Ngày thanh toán không được trước ngày ghi nợ."); return; }
    setBusy(true); setError("");
    try {
      await onPayment(debt.id, { amount, date, note: note.trim() || (amount === rest ? "Tất toán" : "") });
      setAmountText(""); setNote("");
    } catch (reason) { setError(reason?.message || "Chưa ghi nhận được khoản trả."); }
    finally { setBusy(false); }
  }

  async function removePayment(payment) {
    const accepted = await confirm({ title: "Xóa lần thanh toán?", message: `Khoản ${formatMoney(payment.amount)} sẽ được cộng lại vào số còn nợ.`, confirmLabel: "Xóa thanh toán", destructive: true });
    if (!accepted) return;
    setBusy(true); setError("");
    try { await onRemovePayment(debt.id, payment.id); }
    catch (reason) { setError(reason?.message || "Chưa xóa được thanh toán."); }
    finally { setBusy(false); }
  }

  async function removeDebt() {
    const accepted = await confirm({ title: "Xóa khoản nợ?", message: "Xóa luôn lịch sử thanh toán của khoản này.", confirmLabel: "Xóa khoản nợ", destructive: true });
    if (!accepted) return;
    setBusy(true); setError("");
    try { await onDelete(debt.id); onClose(); }
    catch (reason) { setError(reason?.message || "Chưa xóa được khoản nợ."); setBusy(false); }
  }

  const after = Number.isSafeInteger(parsed) && parsed > 0 && parsed <= rest ? rest - parsed : null;
  const half = Math.round(rest / 2000) * 1000;
  const percent = debtPaidPercent(debt);
  const due = !debt.dueDate ? "Chưa đặt hạn trả" : `Hẹn trả ${formatDate(debt.dueDate)}`;

  return <Modal size="lg" title={debt.person} onClose={onClose} busy={busy} error={error}
    eyebrow={<span className={isReceivable ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"}>{isReceivable ? "Người khác nợ tôi" : "Tôi đang nợ"}</span>}
    description={`Ghi ngày ${formatDate(debt.date)}. ${due}.`}
    footer={<><button type="button" className={`${ghostDanger} mr-auto -ml-3`} disabled={busy} onClick={removeDebt}><NavIcon name="trash" size={18} />Xóa</button>
      <button type="button" className={button} disabled={busy} onClick={onEdit}><NavIcon name="edit" size={18} />Sửa khoản nợ</button></>}>
    <div className="grid gap-5 pt-2">
      <section aria-label="Số còn lại">
        {status === "paid" ? <p className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-emerald-700 dark:text-emerald-400"><NavIcon name="check" size={26} />Đã tất toán</p>
          : <p className="flex flex-wrap items-baseline gap-x-2"><strong className={`text-3xl font-extrabold tracking-tight tabular-nums ${isReceivable ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"}`}>{formatMoney(rest)}</strong><span className={muted}>còn phải {isReceivable ? "thu" : "trả"}</span></p>}
        <Meter className="mt-3" value={percent} label={`Đã ${isReceivable ? "thu" : "trả"} ${percent}%`} />
        <p className="mt-2 flex justify-between gap-3 text-[13px] tabular-nums text-slate-600 dark:text-slate-300">
          <span>{isReceivable ? "Đã thu" : "Đã trả"} <strong>{formatMoney(paid)}</strong></span><span>Ban đầu <strong>{formatMoney(debt.amount)}</strong></span></p>
      </section>
      {debt.note && <p className={`${well} whitespace-pre-wrap break-words px-3.5 py-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300`}>{debt.note}</p>}

      {rest > 0 && <form className="grid gap-4 border-t border-slate-200 pt-5 dark:border-slate-800" onSubmit={submit}>
        <h3 className="text-base font-bold">{isReceivable ? "Ghi tiền vừa thu" : "Ghi tiền vừa trả"}</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid min-w-0 content-start gap-1.5">
            <MoneyField label="Số tiền" disabled={busy} value={amountText} onChange={(value) => { setAmountText(value); setError(""); }} />
            <div className="flex flex-wrap gap-2" role="group" aria-label="Điền nhanh số tiền">
          {half > 0 && half < rest && <button type="button" className={`${chip} ${parsed === half ? chipOn : ""}`} disabled={busy} onClick={() => fill(half)}>Một nửa</button>}
          <button type="button" className={`${chip} ${parsed === rest ? chipOn : ""}`} disabled={busy} onClick={() => fill(rest)}>{isReceivable ? "Thu hết" : "Trả hết"}</button>
        </div>
          </div>
          <Field group label={isReceivable ? "Ngày thu" : "Ngày trả"}><DatePicker label="Ngày thanh toán" value={date} onChange={setDate} disabled={busy} /></Field>
        </div>
        <Field label="Ghi chú" note="(tùy chọn)">
          <input className={input} maxLength={500} value={note} disabled={busy} onChange={(event) => setNote(event.target.value)} placeholder="VD: Chuyển khoản lần 1" />
        </Field>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p aria-live="polite" className="text-sm text-slate-600 dark:text-slate-300">{after === null ? "" : after === 0 ? "Khoản này sẽ được tất toán." : <>Sau lần này còn <strong className="tabular-nums">{formatMoney(after)}</strong></>}</p>
          <button type="submit" className={`${primary} max-sm:w-full`} disabled={busy}>{busy ? "Đang lưu…" : after === 0 ? "Lưu và tất toán" : "Lưu thanh toán"}</button>
        </div>
      </form>}

      <section className="border-t border-slate-200 pt-5 dark:border-slate-800">
        <h3 className="text-base font-bold">Lịch sử thanh toán</h3>
        {payments.length ? <div className="mt-1 divide-y divide-slate-100 dark:divide-slate-800">
          {paging.visible.map((payment) => <div key={payment.id} className="flex items-center gap-3 py-2.5">
            <div className="min-w-0 flex-1"><p className="text-sm font-semibold tabular-nums">{formatDate(payment.date)}</p>
              {payment.note && <p className="break-words text-xs text-slate-500 dark:text-slate-400">{payment.note}</p>}</div>
            <p className="shrink-0 text-sm font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{formatMoney(payment.amount)}</p>
            <button type="button" className={`${iconButton} -mr-2 hover:!text-rose-600 dark:hover:!text-rose-400`} disabled={busy} onClick={() => removePayment(payment)} title="Xóa lần này" aria-label={`Xóa thanh toán ${formatMoney(payment.amount)} ngày ${formatDate(payment.date)}`}><NavIcon name="trash" size={18} /></button>
          </div>)}
          <LoadMoreButton remaining={paging.remaining} batch={10} onClick={paging.loadMore} noun="lần trả" />
        </div> : <p className={`mt-1 ${muted}`}>Mỗi lần {isReceivable ? "thu" : "trả"} bạn ghi ở trên sẽ hiện tại đây.</p>}
      </section>
    </div>
  </Modal>;
}
