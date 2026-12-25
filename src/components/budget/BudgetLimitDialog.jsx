import { useState } from "react";
import SmartSelect from "../common/SmartSelect";
import Modal from "../common/Modal";
import { Field, MoneyField } from "../common/Field";
import { ghost, primary } from "../finance/ui";
import { formatVndAsThousands, parseThousandsToVnd } from "../../utils/moneyInput";

export default function BudgetLimitDialog({ mode, categories, budget, categoryId: initialId, onSave, onClose }) {
  const isTotal = mode === "total";
  const [categoryId, setCategoryId] = useState(initialId || categories[0]?.id || "");
  const original = isTotal ? budget.total : budget.categories?.[categoryId];
  const [amountText, setAmountText] = useState(() => original ? formatVndAsThousands(original) : "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const amount = amountText.trim() ? parseThousandsToVnd(amountText, { allowZero: true }) : 0;
  const valid = Number.isSafeInteger(amount) && amount >= 0;

  function selectCategory(id) {
    setCategoryId(id);
    setAmountText(budget.categories?.[id] ? formatVndAsThousands(budget.categories[id]) : "");
    setError("");
  }

  async function submit(event) {
    event.preventDefault();
    if (!valid || (!isTotal && !categoryId)) { setError("Hãy nhập hạn mức hợp lệ và chọn danh mục."); return; }
    setSaving(true); setError("");
    try { await onSave({ categoryId: isTotal ? null : categoryId, amount }); onClose(); }
    catch (reason) { setError(reason?.message || "Không lưu được hạn mức. Hãy thử lại."); }
    finally { setSaving(false); }
  }
  return <Modal title={isTotal ? "Ngân sách tháng" : initialId ? "Sửa hạn mức" : "Đặt hạn mức danh mục"} onClose={onClose} busy={saving} onSubmit={submit} error={error} size="sm"
    footer={<><button type="button" className={ghost} disabled={saving} onClick={onClose}>Hủy</button>
      <button type="submit" className={primary} disabled={saving || !valid || (!isTotal && !categoryId)}>{saving ? "Đang lưu…" : "Lưu hạn mức"}</button></>}>
    <fieldset disabled={saving} className="grid min-w-0 gap-4">
      {!isTotal && <Field group label="Danh mục">
        <SmartSelect label="Chọn danh mục hạn mức" value={categoryId} onChange={selectCategory}
          options={categories.map((cat) => ({ value: cat.id, label: `${cat.icon || "•"} ${cat.name}` }))} />
      </Field>}
      <MoneyField label="Hạn mức" large autoFocus allowZero value={amountText} onChange={(value) => { setAmountText(value); setError(""); }} />
      <p className="text-[13px] leading-5 text-slate-500 dark:text-slate-400">Dùng cho tháng đang chọn và các tháng sau. Nhập 0 để bỏ hạn mức.</p>
    </fieldset>
  </Modal>;
}
