import { useState } from "react";
import SmartSelect from "../common/SmartSelect";
import { useCategories } from "../../context/CategoryContext";
import { MAX_TEMPLATES, templateKey, validateTemplate } from "../../utils/quickTemplates";
import { formatVndAsThousands } from "../../utils/moneyInput";
import { parseLooseMoney } from "../../utils/looseMoney";
import { formatMoney } from "../../utils/money";
import Modal from "../common/Modal";
import Segmented from "../common/Segmented";
import { Field } from "../common/Field";
import NavIcon from "./NavIcon";
import { alertBox, chip, ghost, iconButton, input, muted, primary } from "./ui";

export default function QuickTemplatesDialog({ items, saved, onSave, onClose }) {
  const config = useCategories();
  const first = (type) => config[type].find((cat) => !cat.locked && !cat.hidden)?.id || "";
  const blank = (type = "expense") => ({ id: "", type, title: "", category: first(type) });
  const [draft, setDraft] = useState(() => blank());
  const [amountText, setAmountText] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const stored = Array.isArray(saved?.items) ? saved.items : [];
  const hidden = Array.isArray(saved?.hidden) ? saved.hidden : [];
  const suggestions = items.filter((item) => item.suggested);
  const amount = amountText.trim() ? parseLooseMoney(amountText) : null;

  async function persist(next) {
    if (saving) return false;
    setSaving(true); setError("");
    try { await onSave({ items: next.items ?? stored, hidden: next.hidden ?? hidden }); return true; }
    catch (reason) { setError(reason.message || "Chưa lưu được mẫu."); return false; }
    finally { setSaving(false); }
  }
  async function submit(event) {
    event.preventDefault();
    try {
      if (!draft.id && stored.length >= MAX_TEMPLATES) throw new Error(`Tối đa ${MAX_TEMPLATES} mẫu. Hãy xóa bớt mẫu ít dùng.`);
      const clean = validateTemplate({ ...draft, amount }, config);
      const next = draft.id ? stored.map((item) => item.id === draft.id ? clean : item) : [...stored, clean];
      if (await persist({ items: next })) { setDraft(blank(draft.type)); setAmountText(""); }
    } catch (reason) { setError(reason.message); }
  }
  const pin = ({ type, category, title, amount: value }) => persist({ items: [...stored, validateTemplate({ type, category, title, amount: value }, config)] });
  const options = draft.type === "income"
    ? config.income.filter((cat) => !cat.locked && !cat.hidden).map((cat) => ({ value: cat.id, label: cat.name }))
    : config.groups.map((group) => ({ label: group.name, options: config.expense.filter((cat) => cat.groupId === group.id && !cat.locked && !cat.hidden)
      .map((cat) => ({ value: cat.id, label: `${cat.icon || ""} ${cat.name}`.trim() })) })).filter((group) => group.options.length);
  const describe = (item) => {
    const cat = config.getCategoryById(item.category);
    return <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{cat.icon} {item.title}</p>
      <p className={`truncate text-xs ${muted}`}>{cat.name}, {formatMoney(item.amount)}</p></div>;
  };

  const act = `${iconButton} hover:!text-slate-900 dark:hover:!text-white`;
  return <Modal title="Mẫu nhập nhanh" description="Bấm vào mẫu là ghi ngay giao dịch, có thể hoàn tác." onClose={onClose} busy={saving} size="lg">
    <form onSubmit={submit} className="grid gap-4">
      <Segmented label="Loại mẫu" value={draft.type} onChange={(type) => setDraft((old) => ({ ...old, type, category: first(type) }))} options={[{ value: "expense", label: "Khoản chi" }, { value: "income", label: "Khoản thu" }]} />
      <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-3">
        <Field label="Tên"><input data-autofocus className={input} maxLength={60} placeholder="VD: Ăn bún" value={draft.title} onChange={(event) => setDraft((old) => ({ ...old, title: event.target.value }))} /></Field>
        <Field label="Số tiền"><input className={`${input} tabular-nums`} inputMode="decimal" required maxLength={24} placeholder="40" value={amountText} onChange={(event) => { setAmountText(event.target.value); setError(""); }} />
          <span className={`text-xs font-normal leading-5 ${amount === null ? "text-slate-500 dark:text-slate-400" : Number.isFinite(amount) ? "text-emerald-700 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`} aria-live="polite">{amount === null ? "40 là 40.000 đ" : Number.isFinite(amount) ? `= ${formatMoney(amount)}` : "Chưa hợp lệ"}</span></Field>
      </div>
      <Field group label="Danh mục"><SmartSelect label="Danh mục của mẫu" value={draft.category} onChange={(category) => setDraft((old) => ({ ...old, category }))} options={options} accordionGroups={draft.type === "expense"} /></Field>
      {error && <p role="alert" className={alertBox}>{error}</p>}
      <div className="flex justify-end gap-2">
        {draft.id && <button type="button" className={ghost} disabled={saving} onClick={() => { setDraft(blank()); setAmountText(""); }}>Hủy sửa</button>}
        <button type="submit" className={primary} disabled={saving}>{draft.id ? "Lưu mẫu" : "Thêm mẫu"}</button>
      </div>
    </form>
    {stored.length > 0 && <section className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800"><h3 className="text-base font-bold">Mẫu của bạn</h3>
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">{stored.map((item) => <li key={item.id} className="flex items-center gap-1 py-2">
        {describe(item)}
        <button type="button" className={act} title="Sửa" aria-label={`Sửa mẫu ${item.title}`} disabled={saving} onClick={() => { setDraft(item); setAmountText(formatVndAsThousands(item.amount)); setError(""); }}><NavIcon name="edit" size={18} /></button>
        <button type="button" className={`${act} hover:!text-rose-600`} title="Xóa" aria-label={`Xóa mẫu ${item.title}`} disabled={saving} onClick={() => persist({ items: stored.filter((other) => other.id !== item.id), hidden: [...new Set([...hidden, templateKey(item)])].slice(-200) })}><NavIcon name="trash" size={18} /></button>
      </li>)}</ul></section>}
    {suggestions.length > 0 && <section className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800"><h3 className="text-base font-bold">Gợi ý từ thói quen</h3>
      <p className={`text-xs ${muted}`}>Khoản giống nhau từ 3 lần trong 90 ngày qua.</p>
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">{suggestions.map((item) => <li key={item.id} className="flex items-center gap-1 py-2">
        {describe(item)}
        <button type="button" className={chip} disabled={saving} onClick={() => pin(item)}>Ghim</button>
        <button type="button" className={`${ghost} !min-h-9 !px-3`} disabled={saving} onClick={() => persist({ hidden: [...new Set([...hidden, item.key])].slice(-200) })}>Ẩn</button>
      </li>)}</ul></section>}
  </Modal>;
}
