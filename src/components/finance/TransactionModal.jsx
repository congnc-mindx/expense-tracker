import { useMemo, useRef, useState } from "react";
import SmartSelect from "../common/SmartSelect";
import { useCategories } from "../../context/CategoryContext";
import DatePicker from "../common/DatePicker";
import { localDate } from "../../utils/finance";
import { shortMoney } from "../../utils/money.js";
import { formatVndAsThousands, parseThousandsToVnd } from "../../utils/moneyInput.js";
import QuickChips from "./QuickChips";
import Modal from "../common/Modal";
import Segmented from "../common/Segmented";
import { Field, MoneyField } from "../common/Field";
import { button, chip, chipOn, ghost, input, primary } from "./ui";

const SUGGESTED_AMOUNTS = [50, 100, 200, 500];
const LAST_CATEGORY = "zwhis-last-category-";
const rememberCategory = (type, id) => { try { window.localStorage.setItem(LAST_CATEGORY + type, id); } catch { /* storage may be blocked */ } };
/** The category used last time is the likeliest next one; fall back to the first visible. */
function initialCategory(categories, type) {
  const usable = categories.filter((item) => !item.hidden && !item.locked);
  let last = null;
  try { last = window.localStorage.getItem(LAST_CATEGORY + type); } catch { /* storage may be blocked */ }
  return usable.find((item) => item.id === last)?.id || usable[0]?.id || "";
}
function dayOffset(days) { const date = new Date(); date.setDate(date.getDate() + days); return localDate(date); }

function ExpenseCategoryPicker({ groups, categories, value, onChange }) {
  const options = useMemo(() => groups.map((group) => ({
    label: group.name,
    options: categories
      .filter((category) => category.groupId === group.id && !category.locked && (!category.hidden || category.id === value))
      .map((category) => ({ value: category.id, label: `${category.icon || ""} ${category.name}`.trim() })),
  })).filter((group) => group.options.length), [groups, categories, value]);

  return <SmartSelect
    label="Danh mục"
    value={value}
    onChange={onChange}
    options={options}
    accordionGroups
  />;
}

function IncomeCategoryPicker({ categories, value, onChange }) {
  const options = categories
    .filter((cat) => !cat.locked && (!cat.hidden || cat.id === value))
    .map((cat) => ({ value: cat.id, label: cat.name }));
  return <SmartSelect label="Danh mục" value={value} onChange={onChange} options={options} />;
}

export default function TransactionModal({ transaction, defaultType, onSave, onSaveRecurring, recurringDefault = false, quickItems = [], onQuick, onManageQuick, onSaveTemplate, onClose }) {
  const lock = useRef(false);
  const amountRef = useRef(null);
  const { expense: expenseCategories, income: incomeCategories, groups } = useCategories();
  const [draft, setDraft] = useState(() => ({
    type: defaultType,
    category: initialCategory(defaultType === "income" ? incomeCategories : expenseCategories, defaultType),
    date: localDate(),
    note: "",
    status: "actual",
    source: "",
    ...transaction,
  }));
  const [amountText, setAmountText] = useState(() => transaction ? formatVndAsThousands(transaction.amount) : "");
  const [repeatMonthly, setRepeatMonthly] = useState(() => !transaction && recurringDefault);
  const [keepTemplate, setKeepTemplate] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const amount = parseThousandsToVnd(amountText);

  function change(field, value) {
    setDraft((previous) => ({ ...previous, [field]: value }));
    setError("");
  }
  function changeType(type) {
    if (type === draft.type) return;
    const choices = type === "income" ? incomeCategories : expenseCategories;
    setDraft((previous) => ({
      ...previous,
      type,
      category: initialCategory(choices, type),
    }));
    setError("");
  }
  function close() {
    if (!lock.current) onClose();
  }
  async function submit(event) {
    event.preventDefault();
    if (lock.current) return;
    const another = event.nativeEvent.submitter?.value === "another";
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setError("Hãy nhập số tiền hợp lệ theo nghìn đồng. VD: 355 = 355.000 đ.");
      return;
    }
    lock.current = true;
    setSaving(true);
    setError("");
    try {
      if (repeatMonthly && !transaction) {
        if (!onSaveRecurring) throw new Error("Chưa sẵn sàng tạo lịch định kỳ.");
        const category = (draft.type === "income" ? incomeCategories : expenseCategories)
          .find((item) => item.id === draft.category);
        await onSaveRecurring({ type: draft.type, category: draft.category, amount,
          title: draft.note.trim().slice(0, 100) || category?.name || "Khoản định kỳ",
          note: draft.note, day: Number(draft.date.slice(8, 10)), startMonth: draft.date.slice(0, 7),
          endMonth: "", active: true });
      } else {
        await onSave({ ...draft, amount, status: "actual" }, transaction?.id);
        if (!transaction) rememberCategory(draft.type, draft.category);
        // The transaction is already saved: a template problem must not make it look failed.
        if (keepTemplate && onSaveTemplate) await onSaveTemplate({ type: draft.type, category: draft.category, title: draft.note, amount });
      }
      if (another) {
        // Keep type, category and date: receipts are usually entered in a batch.
        setAmountText("");
        setKeepTemplate(false);
        setDraft((previous) => ({ ...previous, note: "" }));
        window.setTimeout(() => amountRef.current?.focus());
        return;
      }
      onClose();
    } catch (reason) {
      setError(reason.message || "Chưa lưu được giao dịch.");
    } finally {
      lock.current = false;
      setSaving(false);
    }
  }

  const future = !repeatMonthly && draft.date > localDate();
  return <Modal title={transaction ? "Sửa giao dịch" : "Thêm giao dịch"} onClose={close} busy={saving} onSubmit={submit} error={error}
    footer={<>
      {/* Enter uses the first submit button in the DOM, so the main one comes first and is only shown last. */}
      <button type="submit" className={`${primary} order-last max-sm:flex-1`} disabled={saving}>{saving ? "Đang lưu…" : repeatMonthly ? "Lưu lịch định kỳ" : "Lưu giao dịch"}</button>
      <button type="button" className={`${ghost} max-sm:hidden`} disabled={saving} onClick={close}>Hủy</button>
      {!transaction && !repeatMonthly && <button type="submit" value="another" className={`${button} max-sm:flex-1 max-sm:!px-2`} disabled={saving}>Lưu, thêm tiếp</button>}
    </>}>
    <fieldset disabled={saving} className="grid min-w-0 gap-4">
      <Segmented label="Loại giao dịch" value={draft.type} onChange={changeType} options={[{ value: "expense", label: "Khoản chi" }, { value: "income", label: "Khoản thu" }]} />
      {onQuick && !transaction && !repeatMonthly && <div className="grid min-w-0 gap-1.5">
        <p className="text-[13px] text-slate-600 dark:text-slate-300">Bấm một khoản hay dùng để lưu ngay cho ngày {draft.date.slice(8)}/{draft.date.slice(5, 7)}</p>
        <QuickChips items={quickItems.filter((item) => item.type === draft.type)} disabled={saving} onManage={onManageQuick}
          onUse={(item) => { onQuick(item, draft.date); onClose(); }} />
      </div>}

      <div className="grid gap-2">
        <MoneyField label="Số tiền" large autoFocus required inputRef={amountRef} value={amountText} onChange={(value) => { setAmountText(value); setError(""); }} />
        <div className="grid grid-cols-4 gap-2" role="group" aria-label="Số tiền gợi ý">
          {SUGGESTED_AMOUNTS.map((thousands) => <button type="button" key={thousands} className={`${chip} !px-1 tabular-nums ${amount === thousands * 1000 ? chipOn : ""}`}
            onClick={() => { setAmountText(String(thousands)); setError(""); }}>{shortMoney(thousands * 1000)}</button>)}
        </div>
      </div>

      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <Field group label="Danh mục">
          {draft.type === "expense"
            ? <ExpenseCategoryPicker groups={groups} categories={expenseCategories} value={draft.category} onChange={(v) => change("category", v)} />
            : <IncomeCategoryPicker categories={incomeCategories} value={draft.category} onChange={(v) => change("category", v)} />}
        </Field>
        <Field group label="Ngày">
          <DatePicker label="Ngày giao dịch" value={draft.date} onChange={(v) => change("date", v)} disabled={saving} />
          {!transaction && <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Chọn nhanh ngày">
            {[["Hôm nay", 0], ["Hôm qua", -1], ["Hôm kia", -2]].map(([label, days]) => {
              const date = dayOffset(days);
              return <button key={label} type="button" aria-pressed={draft.date === date} onClick={() => change("date", date)} className={`${chip} !px-0 whitespace-nowrap ${draft.date === date ? chipOn : ""}`}>{label}</button>;
            })}
          </div>}
        </Field>
      </div>

      <Field label="Ghi chú" note="(tùy chọn)">
        <input value={draft.note} onChange={(e) => change("note", e.target.value)} placeholder={draft.type === "income" ? "VD: Thưởng tháng" : "VD: Ăn trưa với nhóm"} maxLength={500} className={input} />
      </Field>
      {!transaction && <div className="grid gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
        <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
          <input type="checkbox" checked={repeatMonthly} onChange={(event) => setRepeatMonthly(event.target.checked)} />Lặp lại hằng tháng</label>
        {repeatMonthly ? <p className="-mt-1 pl-8 text-[13px] leading-5 text-slate-600 dark:text-slate-300">
          Bắt đầu từ {draft.date.split("-").reverse().join("/")}, sau đó lặp cùng ngày mỗi tháng.{" "}
          {draft.type === "income" ? "Khi nhận tiền, bấm “Ghi đã nhận” để cộng vào thực thu." : "Khoản chi tự cộng vào tổng chi của mỗi tháng, không cần ghi lại."}{" "}
          Sửa hoặc dừng ở tab Định kỳ.</p>
          : onSaveTemplate && <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
            <input type="checkbox" checked={keepTemplate} onChange={(event) => setKeepTemplate(event.target.checked)} />Lưu làm mẫu nhập nhanh</label>}
      </div>}
      {future && <p className="rounded-xl bg-amber-50 px-3.5 py-3 text-[13px] leading-5 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
        {draft.type === "expense" && draft.date.slice(0, 7) === localDate().slice(0, 7)
          ? "Ngày này chưa tới, nhưng khoản chi được tính ngay vào tổng chi và ngân sách tháng này."
          : `Dự kiến: khoản này được tính từ ${draft.type === "expense" ? `đầu tháng ${Number(draft.date.slice(5, 7))}` : "ngày giao dịch"}.`}</p>}
    </fieldset>
  </Modal>;
}
