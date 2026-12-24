import { useState } from "react";
import SmartSelect from "../common/SmartSelect";
import useModalDialog from "../common/useModalDialog";
import { useCategories } from "../../context/CategoryContext";
import { MAX_TEMPLATES, templateKey, validateTemplate } from "../../utils/quickTemplates";
import { formatVndAsThousands } from "../../utils/moneyInput";
import { parseLooseMoney } from "../../utils/looseMoney";
import { formatMoney } from "../../utils/money";
import { button, input, muted, primary } from "./ui";

const small = `${button} !min-h-9 !px-3 !text-xs`;

export default function QuickTemplatesDialog({ items, saved, onSave, onClose }) {
  const config = useCategories();
  const first = (type) => config[type].find((cat) => !cat.locked && !cat.hidden)?.id || "";
  const blank = (type = "expense") => ({ id: "", type, title: "", category: first(type) });
  const [draft, setDraft] = useState(() => blank());
  const [amountText, setAmountText] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const modal = useModalDialog(onClose, saving);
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
    return <div className="min-w-0 flex-1"><p className="truncate text-sm font-bold">{cat.icon} {item.title}</p>
      <p className={`truncate text-xs ${muted}`}>{cat.name} · {formatMoney(item.amount)}</p></div>;
  };

  return <dialog ref={modal.ref} onCancel={modal.onCancel} aria-labelledby="quick-templates-title"
    className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-xl overflow-visible rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/65 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
    <div className="max-h-[92dvh] overflow-y-auto overscroll-contain rounded-2xl p-5 sm:p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div><h2 id="quick-templates-title" className="text-xl font-extrabold">Mẫu nhập nhanh</h2>
          <p className={`mt-1 ${muted}`}>Bấm vào mẫu là ghi ngay giao dịch, có thể hoàn tác.</p></div>
        <button type="button" className={`${button} !size-9 !min-h-9 shrink-0 !p-0`} aria-label="Đóng" disabled={saving} onClick={onClose}>×</button>
      </div>
      <form onSubmit={submit} className="grid gap-3 rounded-xl bg-[#f4f8f5] p-3 dark:bg-slate-950/50">
        <div className="grid grid-cols-2 gap-2">
          {[["expense", "Khoản chi"], ["income", "Khoản thu"]].map(([type, label]) => <button key={type} type="button" aria-pressed={draft.type === type}
            className={`${draft.type === type ? primary : button} !min-h-10`} onClick={() => draft.type !== type && setDraft((old) => ({ ...old, type, category: first(type) }))}>{label}</button>)}
        </div>
        <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2">
          <label className="grid gap-1 text-sm font-semibold">Tên
            <input data-autofocus className={input} maxLength={60} placeholder="VD: Ăn bún" value={draft.title} onChange={(event) => setDraft((old) => ({ ...old, title: event.target.value }))} /></label>
          <label className="grid gap-1 text-sm font-semibold">Số tiền
            <input className={`${input} tabular-nums`} inputMode="decimal" required maxLength={24} placeholder="40" value={amountText} onChange={(event) => { setAmountText(event.target.value); setError(""); }} /></label>
        </div>
        <p className="-mt-1 text-xs text-emerald-700 dark:text-emerald-400" aria-live="polite">{amount === null ? "Đơn vị nghìn đồng: 40 = 40.000 đ" : Number.isFinite(amount) ? `= ${formatMoney(amount)}` : "Số tiền chưa hợp lệ"}</p>
        <div className="grid gap-1 text-sm font-semibold"><span>Danh mục</span>
          <SmartSelect label="Danh mục của mẫu" value={draft.category} onChange={(category) => setDraft((old) => ({ ...old, category }))} options={options} accordionGroups={draft.type === "expense"} /></div>
        {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950 dark:text-rose-300">{error}</p>}
        <div className="flex justify-end gap-2">
          {draft.id && <button type="button" className={button} disabled={saving} onClick={() => { setDraft(blank()); setAmountText(""); }}>Hủy sửa</button>}
          <button type="submit" className={primary} disabled={saving}>{draft.id ? "Lưu mẫu" : "+ Thêm mẫu"}</button>
        </div>
      </form>
      {stored.length > 0 && <section className="mt-4"><h3 className="text-sm font-extrabold">Mẫu của bạn</h3>
        <ul className="mt-1 divide-y divide-slate-100 dark:divide-slate-800">{stored.map((item) => <li key={item.id} className="flex items-center gap-2 py-2.5">
          {describe(item)}
          <button type="button" className={small} disabled={saving} onClick={() => { setDraft(item); setAmountText(formatVndAsThousands(item.amount)); setError(""); }}>Sửa</button>
          <button type="button" className={small} disabled={saving} onClick={() => persist({ items: stored.filter((other) => other.id !== item.id), hidden: [...new Set([...hidden, templateKey(item)])].slice(-200) })}>Xóa</button>
        </li>)}</ul></section>}
      {suggestions.length > 0 && <section className="mt-4"><h3 className="text-sm font-extrabold">Gợi ý từ thói quen</h3>
        <p className={`text-xs ${muted}`}>Khoản giống nhau từ 3 lần trong 90 ngày qua.</p>
        <ul className="mt-1 divide-y divide-slate-100 dark:divide-slate-800">{suggestions.map((item) => <li key={item.id} className="flex items-center gap-2 py-2.5">
          {describe(item)}
          <button type="button" className={small} disabled={saving} onClick={() => pin(item)}>Ghim</button>
          <button type="button" className={small} disabled={saving} onClick={() => persist({ hidden: [...new Set([...hidden, item.key])].slice(-200) })}>Ẩn</button>
        </li>)}</ul></section>}
    </div>
  </dialog>;
}
