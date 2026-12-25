import { useState } from "react";
import DatePicker from "../common/DatePicker";
import Modal from "../common/Modal";
import Segmented from "../common/Segmented";
import { Field, MoneyField } from "../common/Field";
import NavIcon from "../finance/NavIcon";
import { ghost, iconButton, input, muted, primary } from "../finance/ui";
import { formatVndAsThousands, parseThousandsToVnd } from "../../utils/moneyInput";
import { localDate } from "../../utils/finance";
import { validateDebt } from "../../utils/debts";

export default function DebtFormDialog({ debt, initialDirection = "payable", onSave, onClose }) {
  const [direction, setDirection] = useState(debt?.direction || initialDirection);
  const [person, setPerson] = useState(debt?.person || "");
  const [amount, setAmount] = useState(debt ? formatVndAsThousands(debt.amount) : "");
  const [date, setDate] = useState(debt?.date || localDate());
  const [dueDate, setDueDate] = useState(debt?.dueDate || "");
  const [note, setNote] = useState(debt?.note || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const hasPayments = Boolean(debt?.payments?.length);
  const parsed = parseThousandsToVnd(amount);

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    try {
      const clean = validateDebt({ direction, person, amount: parsed, date, dueDate, note, payments: debt?.payments || [] });
      setSaving(true); setError("");
      await onSave(clean, debt?.id);
      onClose();
    } catch (reason) {
      setError(reason?.message || "Không thể lưu khoản nợ.");
    } finally { setSaving(false); }
  }

  return <Modal title={debt ? "Sửa khoản nợ" : "Ghi khoản nợ"} onClose={onClose} busy={saving} onSubmit={submit} error={error}
    footer={<><button type="button" className={ghost} disabled={saving} onClick={onClose}>Hủy</button>
      <button type="submit" className={primary} disabled={saving}>{saving ? "Đang lưu…" : debt ? "Lưu thay đổi" : "Lưu khoản nợ"}</button></>}>
    <fieldset disabled={saving} className="grid min-w-0 gap-4">
      <div>
        <Segmented label="Chiều khoản nợ" value={direction} onChange={setDirection} disabled={hasPayments}
          options={[{ value: "payable", label: "Tôi đang nợ" }, { value: "receivable", label: "Người khác nợ tôi" }]} />
        {hasPayments && <p className={`mt-2 text-xs ${muted}`}>Không đổi được chiều nợ khi đã có lần thanh toán.</p>}
      </div>
      <Field label={direction === "payable" ? "Tôi nợ ai?" : "Ai đang nợ tôi?"}>
        <input className={input} data-autofocus maxLength={120} required autoComplete="off" value={person} onChange={(event) => setPerson(event.target.value)} placeholder="VD: Minh Anh" />
      </Field>
      <MoneyField label="Số tiền" required large value={amount} onChange={setAmount} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field group label="Ngày phát sinh"><DatePicker label="Ngày phát sinh khoản nợ" value={date} onChange={setDate} disabled={saving} /></Field>
        <Field group label="Hẹn trả" note="(tùy chọn)">
          <div className="flex min-w-0 gap-1"><div className="min-w-0 flex-1"><DatePicker label="Ngày hẹn trả" value={dueDate} onChange={setDueDate} disabled={saving} /></div>
            {dueDate && <button className={`${iconButton} !size-11`} type="button" onClick={() => setDueDate("")} aria-label="Bỏ ngày hẹn"><NavIcon name="close" size={18} /></button>}
          </div>
        </Field>
      </div>
      <Field label="Ghi chú" note="(tùy chọn)">
        <input className={input} maxLength={1200} value={note} onChange={(event) => setNote(event.target.value)} placeholder="VD: Tiền mượn mua đồ" />
      </Field>
    </fieldset>
  </Modal>;
}
