import MoneyEquivalent from "../common/MoneyEquivalent";
import { useMemo, useRef, useState } from "react";
import useModalDialog from "../common/useModalDialog";
import SmartSelect from "../common/SmartSelect";
import { useCategories } from "../../context/CategoryContext";
import DatePicker from "../common/DatePicker";
import { localDate } from "../../utils/finance";
import { formatMoney } from "../../utils/money.js";
import { formatVndAsThousands, parseThousandsToVnd, sanitizeThousandsInput } from "../../utils/moneyInput.js";
import QuickChips from "./QuickChips";
import { input, button, primary } from "./ui";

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
  const modalDialog = useModalDialog(onClose, saving);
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

  return (
    <dialog
      ref={modalDialog.ref}
      aria-labelledby="transaction-title"
      onCancel={modalDialog.onCancel}
      className="fixed inset-0 m-auto max-h-[94dvh] w-[calc(100%-1.5rem)] max-w-[610px] overflow-visible rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/65 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
    >
      <div className="max-h-[94dvh] overflow-y-auto overscroll-contain rounded-2xl p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id="transaction-title" className="text-xl font-extrabold tracking-tight">
            {transaction ? "Sửa giao dịch" : "Thêm giao dịch"}
          </h2>
          <button type="button" onClick={close} disabled={saving} aria-label="Đóng form"
            className={`${button} !size-9 !min-h-9 shrink-0 !p-0`}>×</button>
        </div>
        {onQuick && !transaction && !repeatMonthly && <div className="mb-4 grid min-w-0 gap-1.5">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Khoản hay dùng · bấm là lưu cho ngày {draft.date.slice(8)}/{draft.date.slice(5, 7)}</p>
          <QuickChips items={quickItems.filter((item) => item.type === draft.type)} disabled={saving} onManage={onManageQuick}
            onUse={(item) => { onQuick(item, draft.date); onClose(); }} />
        </div>}
        <form onSubmit={submit} className="grid gap-4">
          <fieldset disabled={saving} className="grid min-w-0 gap-4">
            <div className="grid grid-cols-2 gap-2">
              {[ ["expense", "Khoản chi"], ["income", "Khoản thu"] ].map(([type, label]) => (
                <button type="button" key={type} aria-pressed={draft.type === type}
                  className={`${draft.type === type ? primary : button} !min-h-10 !py-2`}
                  onClick={() => changeType(type)}>{label}</button>
              ))}
            </div>

            <label className="grid gap-1.5 text-sm font-semibold">
              <span className="flex flex-wrap items-baseline gap-x-1.5">Số tiền <span className="text-xs font-normal text-slate-500 dark:text-slate-400">(nghìn đồng)</span></span>
              <input
                ref={amountRef}
                data-autofocus
                inputMode="decimal"
                required
                value={amountText}
                onChange={(event) => { setAmountText(sanitizeThousandsInput(event.target.value)); setError(""); }}
                placeholder="0"
                className={`${input} !min-h-12 !py-2 !text-base font-medium tabular-nums placeholder:font-normal placeholder:text-slate-400`}
              />
              <MoneyEquivalent value={amountText} allowZero={false} />
            </label>
            <div className="flex flex-wrap gap-1.5" aria-label="Số tiền gợi ý">
              {SUGGESTED_AMOUNTS.map((thousands) => <button type="button" key={thousands}
                className={`${button} !min-h-8 !rounded-lg !px-2.5 !py-1 !text-xs`}
                onClick={() => { setAmountText(String(thousands)); setError(""); }}>
                {formatMoney(thousands * 1000)}
              </button>)}
            </div>

            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              <div className="grid min-w-0 gap-1.5 text-sm font-semibold">
                <span>Danh mục</span>
                {draft.type === "expense"
                  ? <ExpenseCategoryPicker groups={groups} categories={expenseCategories} value={draft.category} onChange={(v) => change("category", v)} />
                  : <IncomeCategoryPicker categories={incomeCategories} value={draft.category} onChange={(v) => change("category", v)} />}
              </div>
              <label className="grid min-w-0 gap-1.5 text-sm font-semibold">
                Ngày giao dịch
                <DatePicker label="Ngày giao dịch" value={draft.date} onChange={(v) => change("date", v)} disabled={saving} />
              </label>
            </div>
            {!transaction && <div className="-mt-1 flex gap-1.5" role="group" aria-label="Chọn nhanh ngày">
              {[["Hôm nay", 0], ["Hôm qua", -1], ["Hôm kia", -2]].map(([label, days]) => {
                const date = dayOffset(days);
                return <button key={label} type="button" aria-pressed={draft.date === date} onClick={() => change("date", date)}
                  className={`${button} !min-h-9 flex-1 !rounded-lg !px-2 !py-1 !text-xs sm:flex-none sm:!px-3 ${draft.date === date ? "!border-emerald-600 !bg-emerald-50 !text-emerald-800 dark:!bg-emerald-950/50 dark:!text-emerald-300" : ""}`}>{label}</button>;
              })}
            </div>}

            <label className="grid gap-1.5 text-sm font-semibold">
              <span className="flex flex-wrap items-baseline gap-x-1.5">Ghi chú <span className="text-xs font-normal text-slate-500">(tùy chọn)</span></span>
              <input value={draft.note} onChange={(e) => change("note", e.target.value)}
                placeholder="Nội dung giao dịch, nguồn thu…" maxLength={500} className={`${input} placeholder:font-normal placeholder:text-slate-400`} />
            </label>
            {!transaction && <div className="rounded-xl border border-[#dce9df] bg-[#f7fbf8] px-3.5 py-3 dark:border-slate-700 dark:bg-slate-800/50">
              <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold">
                <input type="checkbox" checked={repeatMonthly} onChange={(event) => setRepeatMonthly(event.target.checked)}
                  className="size-4 shrink-0 accent-emerald-600" />
                <span>Lặp lại hằng tháng</span>
              </label>
              {!repeatMonthly && onSaveTemplate && <label className="mt-2.5 flex cursor-pointer items-center gap-3 text-sm font-semibold">
                <input type="checkbox" checked={keepTemplate} onChange={(event) => setKeepTemplate(event.target.checked)}
                  className="size-4 shrink-0 accent-emerald-600" />
                <span>Lưu làm mẫu nhập nhanh</span>
              </label>}
              {repeatMonthly && <p className="mt-1.5 pl-7 text-xs leading-5 text-slate-600 dark:text-slate-300">
                Bắt đầu từ {draft.date.split("-").reverse().join("/")}, sau đó lặp cùng ngày mỗi tháng.
                {draft.type === "income" ? "Khi nhận tiền, bấm “Ghi đã nhận” để cộng vào thực thu." : "Khoản chi tự cộng vào tổng chi của mỗi tháng, không cần ghi lại."}
                Có thể sửa hoặc dừng tại tab Định kỳ.
              </p>}
            </div>}
            {!repeatMonthly && draft.date > localDate() && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                {draft.type === "expense" && draft.date.slice(0, 7) === localDate().slice(0, 7)
                  ? "Ngày này chưa tới, nhưng khoản chi được tính ngay vào tổng chi và ngân sách tháng này."
                  : `Dự kiến: khoản này được tính từ ${draft.type === "expense" ? `đầu tháng ${Number(draft.date.slice(5, 7))}` : "ngày giao dịch"}.`}
              </p>
            )}
          </fieldset>

          {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-300">{error}</p>}
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <button type="button" className={`${button} !min-h-10`} disabled={saving} onClick={close}>Hủy</button>
            {/* Enter uses the first submit button in the DOM, so the main one comes first and is only shown last. */}
            <button type="submit" className={`${primary} order-last !min-h-10`} disabled={saving}>{saving ? "Đang lưu…" : repeatMonthly ? "Lưu lịch định kỳ" : "Lưu giao dịch"}</button>
            {!transaction && !repeatMonthly && <button type="submit" value="another" className={`${button} !min-h-10 !px-3`} disabled={saving}>Lưu, thêm tiếp</button>}
          </div>
        </form>
      </div>
    </dialog>
  );
}
