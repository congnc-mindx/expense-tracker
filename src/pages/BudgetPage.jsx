import { useMemo, useState } from "react";
import { useCategories } from "../context/CategoryContext";
import BudgetLimitDialog from "../components/budget/BudgetLimitDialog";
import BudgetProgressBar from "../components/budget/BudgetProgressBar";
import NavIcon from "../components/finance/NavIcon";
import { button, heading, iconButton, muted, panel, primary, well } from "../components/finance/ui";
import { isActual } from "../utils/finance";
import { formatMoney } from "../utils/money";
import { budgetWithLimit } from "../utils/budgetEdits";
import { useConfirm } from "../components/common/ConfirmProvider";

export default function BudgetPage({ budget, rows, onSave, inherited = false, sourceMonth = null }) {
  const { expense, getCategoryById } = useCategories();
  const confirm = useConfirm();
  const [editor, setEditor] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [showUnconfigured, setShowUnconfigured] = useState(false);

  const limits = budget?.categories || {};
  const total = Number(budget?.total) || 0;
  const actual = useMemo(() => rows.filter((tx) => tx.type === "expense" && isActual(tx)), [rows]);
  const spent = actual.reduce((sum, tx) => sum + tx.amount, 0);
  const expensesByCategory = useMemo(() => {
    const result = {};
    actual.forEach((tx) => { result[tx.category] = (result[tx.category] || 0) + tx.amount; });
    return result;
  }, [actual]);

  // Keep limits for hidden categories visible, so old data can always be edited/cleared.
  const configured = Object.entries(limits)
    .filter(([, amount]) => Number(amount) > 0)
    .map(([id, amount]) => ({ ...getCategoryById(id), id, amount: Number(amount), spent: expensesByCategory[id] || 0 }))
    .sort((a, b) => (b.spent / b.amount) - (a.spent / a.amount) || a.name.localeCompare(b.name, "vi"));
  const canConfigure = expense.filter((cat) => !cat.hidden && !cat.locked);
  const notConfigured = canConfigure.filter((cat) => !(Number(limits[cat.id]) > 0))
    .sort((a, b) => (expensesByCategory[b.id] || 0) - (expensesByCategory[a.id] || 0));
  const limitsTotal = configured.reduce((sum, cat) => sum + cat.amount, 0);
  const left = total - spent;
  const overBudget = total > 0 && spent > total;

  async function commit({ categoryId, amount }) {
    // Validate at the UI boundary. Cloud budgets are still integer VND.
    const next = budgetWithLimit(budget, { categoryId, amount });
    setBusy(true); setError(""); setMessage("");
    try { await onSave(next); setMessage("Đã lưu hạn mức từ tháng này."); }
    finally { setBusy(false); }
  }

  async function clear(categoryId) {
    if (!await confirm({ title: "Xóa hạn mức danh mục?", message: `Xóa hạn mức “${getCategoryById(categoryId).name}” từ tháng này? Các tháng trước vẫn giữ nguyên.`, confirmLabel: "Xóa hạn mức", destructive: true })) return;
    try { await commit({ categoryId, amount: 0 }); }
    catch (reason) { setError(reason?.message || "Không thể xóa hạn mức."); }
  }

  async function clearAll() {
    if (!await confirm({ title: "Đặt ngân sách về 0?", message: "Đặt tất cả hạn mức về 0 từ tháng này? Các tháng trước và giao dịch không đổi.", confirmLabel: "Xóa hạn mức", destructive: true })) return;
    setBusy(true); setError(""); setMessage("");
    try { await onSave({ total: 0, categories: {} }); setMessage("Đã xóa toàn bộ hạn mức tháng này."); }
    catch (reason) { setError(reason?.message || "Không thể xóa ngân sách."); }
    finally { setBusy(false); }
  }

  return <div className="grid min-w-0 gap-5 sm:gap-6" aria-busy={busy}>
    <section className={panel}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-slate-600 dark:text-slate-300">{total > 0 ? overBudget ? "Đã vượt ngân sách" : "Còn có thể chi" : "Ngân sách tháng"}</p>
          <p className={`mt-1 break-words text-[2rem] font-extrabold leading-tight tracking-tight tabular-nums sm:text-[2.75rem] ${overBudget ? "text-rose-600 dark:text-rose-400" : ""}`}>{total > 0 ? formatMoney(Math.abs(left)) : "Chưa đặt"}</p>
        </div>
        <button type="button" className={total > 0 ? button : primary} disabled={busy} onClick={() => setEditor({ mode: "total" })}><NavIcon name={total > 0 ? "edit" : "plus"} size={18} />{total > 0 ? "Sửa ngân sách" : "Đặt ngân sách"}</button>
      </div>
      {total > 0 && <div className="mt-5"><BudgetProgressBar spent={spent} limit={total} title="Tiến độ ngân sách chung" />
        <p className="mt-2 flex flex-wrap justify-between gap-x-4 text-sm tabular-nums text-slate-600 dark:text-slate-300"><span>Đã chi <strong className="text-slate-900 dark:text-white">{formatMoney(spent)}</strong></span><span>Ngân sách <strong className="text-slate-900 dark:text-white">{formatMoney(total)}</strong></span></p></div>}
      <p className={`mt-4 ${muted}`}>{inherited && sourceMonth ? `Đang dùng mức đặt từ tháng ${Number(sourceMonth.slice(5))}/${sourceMonth.slice(0, 4)}. Sửa ở đây sẽ áp dụng từ tháng này về sau.` : "Sửa ngân sách không ảnh hưởng các tháng trước."}</p>
    </section>

    {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300">{error}</p>}
    {message && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300">{message}</p>}

    <section className={panel}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div><h2 className={heading}>Hạn mức theo danh mục</h2>
          <p className={`mt-1 ${muted}`}>Nằm trong ngân sách chung, không cộng thêm.</p></div>
        <button type="button" className={button} disabled={busy || !notConfigured.length} onClick={() => setEditor({ mode: "category" })}><NavIcon name="plus" size={18} />Thêm hạn mức</button>
      </div>
      {total > 0 && limitsTotal > total && <p role="status" className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">Các hạn mức riêng cộng lại {formatMoney(limitsTotal)}, cao hơn ngân sách chung {formatMoney(limitsTotal - total)}.</p>}
      {configured.length ? <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {configured.map((cat) => <article key={cat.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2.5 py-3.5 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,1fr)_minmax(180px,1.2fr)_auto] md:gap-5 md:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-lg dark:bg-slate-800">{cat.icon || "•"}</span>
            <div className="min-w-0"><h3 className="truncate text-sm font-bold" title={cat.name}>{cat.name}</h3>
              <p className="mt-1 text-xs tabular-nums text-slate-500 dark:text-slate-400">{formatMoney(cat.spent)} / {formatMoney(cat.amount)}{cat.hidden ? " (đã ẩn)" : ""}</p></div>
          </div>
          <div className="col-span-2 min-w-0 max-md:order-last md:col-span-1"><BudgetProgressBar spent={cat.spent} limit={cat.amount} title={`Tiến độ ${cat.name}`} /></div>
          <div className="-mr-2 flex shrink-0">
            <button type="button" className={iconButton} disabled={busy} title="Sửa hạn mức" aria-label={`Sửa hạn mức ${cat.name}`} onClick={() => setEditor({ mode: "category", categoryId: cat.id })}><NavIcon name="edit" size={18} /></button>
            <button type="button" className={`${iconButton} hover:!text-rose-600 dark:hover:!text-rose-400`} disabled={busy} title="Xóa hạn mức" onClick={() => clear(cat.id)} aria-label={`Xóa hạn mức ${cat.name}`}><NavIcon name="trash" size={18} /></button></div>
        </article>)}
      </div> : <div className={`${well} px-5 py-8 text-center`}>
        <p className="font-semibold">Chưa có hạn mức riêng cho danh mục</p><p className={`mt-2 ${muted}`}>Bạn có thể chỉ đặt ngân sách chung, hoặc bổ sung hạn mức cho những khoản chi cần kiểm soát.</p>
        <button type="button" className={`${button} mt-4`} disabled={busy || !notConfigured.length} onClick={() => setEditor({ mode: "category" })}>Đặt hạn mức đầu tiên</button>
      </div>}
    </section>

    {!!notConfigured.length && <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className={heading}>Chưa đặt hạn mức</h2></div>
        <button type="button" className={button} aria-expanded={showUnconfigured} onClick={() => setShowUnconfigured((value) => !value)}>{showUnconfigured ? "Thu gọn" : `Xem ${notConfigured.length} danh mục`}</button>
      </div>
      {showUnconfigured && <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {notConfigured.map((cat) => <div key={cat.id} className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-800">
          <span className="min-w-0 truncate text-sm font-semibold" title={cat.name}>{cat.icon || "•"} {cat.name}<span className="ml-2 text-xs font-normal text-slate-500 dark:text-slate-400">{formatMoney(expensesByCategory[cat.id] || 0)}</span></span>
          <button type="button" disabled={busy} className="shrink-0 text-xs font-bold text-emerald-700 hover:underline dark:text-emerald-400" onClick={() => setEditor({ mode: "category", categoryId: cat.id })}>Đặt hạn mức</button>
        </div>)}
      </div>}
    </section>}

    {(total > 0 || configured.length > 0) && <div className="flex justify-end"><button type="button" disabled={busy} className="text-sm font-semibold text-rose-600 underline-offset-4 hover:underline dark:text-rose-400" onClick={clearAll}>Xóa toàn bộ hạn mức tháng này</button></div>}

    {editor && <BudgetLimitDialog
      key={`${editor.mode}:${editor.categoryId || "new"}`}
      mode={editor.mode}
      categoryId={editor.categoryId}
      categories={editor.mode === "total" ? [] : editor.categoryId ? [getCategoryById(editor.categoryId)] : notConfigured}
      budget={budget} onSave={commit} onClose={() => setEditor(null)} />}
  </div>;
}
