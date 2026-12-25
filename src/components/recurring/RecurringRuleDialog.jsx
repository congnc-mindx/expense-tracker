import { useState } from "react";
import SmartSelect from "../common/SmartSelect";
import { useCategories } from "../../context/CategoryContext";
import { formatVndAsThousands, parseThousandsToVnd } from "../../utils/moneyInput";
import { recurringType, validateRecurringRule } from "../../utils/recurringExpenses";
import { recurringStart } from "../../utils/recurringRevision";
import Modal from "../common/Modal";
import { Field, MoneyField } from "../common/Field";
import { ghost, input, primary } from "../finance/ui";

/** Used only for editing existing recurring rules. Creating new rules uses TransactionModal. */
export default function RecurringRuleDialog({ rule, month, onSave, onClose }) {
  const categories = useCategories();
  const type = recurringType(rule);
  const [draft, setDraft] = useState(() => ({ title: "", category: categories[type].find(c => !c.locked && !c.hidden)?.id || "",
    day: 1, startMonth: month, endMonth: "", note: "", active: true, ...rule, ...(rule ? { startMonth: recurringStart(rule) } : {}), type }));
  const [amountText, setAmountText] = useState(() => rule ? formatVndAsThousands(rule.amount) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const change = (key, value) => { setDraft(d => ({ ...d, [key]: value })); setError(""); };
  async function submit(event) {
    event.preventDefault(); if (busy) return;
    try {
      const value = validateRecurringRule({ ...draft, amount: parseThousandsToVnd(amountText) }, categories);
      setBusy(true); await onSave(value, rule?.id); onClose();
    } catch (reason) { setError(reason.message || "Không lưu được khoản định kỳ."); }
    finally { setBusy(false); }
  }
  const options = type === "income" ? null : categories.groups;
  const usable = categories[type].filter((cat) => !cat.locked && (!cat.hidden || cat.id === draft.category));
  const choice = (cat) => ({ value: cat.id, label: `${cat.icon || ""} ${cat.name}`.trim() });
  return <Modal title={`Sửa khoản ${type === "income" ? "thu" : "chi"} định kỳ`} onClose={onClose} busy={busy} onSubmit={submit} error={error} size="lg"
    footer={<><button type="button" className={ghost} disabled={busy} onClick={onClose}>Hủy</button><button type="submit" disabled={busy} className={primary}>{busy ? "Đang lưu…" : "Lưu thay đổi"}</button></>}>
    <fieldset disabled={busy} className="grid min-w-0 gap-4">
      <Field label="Tên khoản"><input data-autofocus required maxLength={100} className={input} placeholder="VD: YouTube Premium, tiền lương" value={draft.title} onChange={(event) => change("title", event.target.value)} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <MoneyField label="Số tiền" required value={amountText} onChange={setAmountText} />
        <Field label="Ngày trong tháng" help="Tháng thiếu ngày thì tính vào cuối tháng."><input type="number" inputMode="numeric" min="1" max="31" required className={`${input} tabular-nums`} value={draft.day} onChange={(event) => change("day", Number(event.target.value))} /></Field>
      </div>
      <Field group label="Danh mục"><SmartSelect label="Danh mục khoản định kỳ" value={draft.category} onChange={(value) => change("category", value)}
        options={options ? options.map((group) => ({ label: group.name, options: usable.filter((cat) => cat.groupId === group.id).map(choice) })).filter((group) => group.options.length) : usable.map(choice)} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Bắt đầu từ tháng"><input type="month" min="2023-01" max="2091-12" required className={input} value={draft.startMonth} onChange={(event) => change("startMonth", event.target.value)} /></Field>
        <Field label="Dừng sau tháng" note="(tùy chọn)"><input type="month" min={draft.startMonth} max="2091-12" className={input} value={draft.endMonth} onChange={(event) => change("endMonth", event.target.value)} /></Field>
      </div>
      <Field label="Ghi chú" note="(tùy chọn)"><input className={input} maxLength={500} value={draft.note} onChange={(event) => change("note", event.target.value)} /></Field>
      <p className="text-[13px] leading-5 text-slate-500 dark:text-slate-400">Số tiền, danh mục và ngày mới áp dụng từ tháng này. Tháng bắt đầu và tháng dừng áp dụng cho cả các tháng trước.</p>
    </fieldset>
  </Modal>;
}
