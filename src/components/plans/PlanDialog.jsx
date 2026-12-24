import { useState } from "react";
import useModalDialog from "../common/useModalDialog";
import DatePicker from "../common/DatePicker";
import SmartSelect from "../common/SmartSelect";
import MoneyEquivalent from "../common/MoneyEquivalent";
import PlanTaskEditor from "./PlanTaskEditor";
import { input, button, primary, muted } from "../finance/ui";
import { PLAN_CATEGORIES, planFunding, planTasksTotal, validatePlan } from "../../utils/plans";
import { PLAN_HORIZONS, planHorizon } from "../../utils/planHorizon";
import { parseThousandsToVnd, formatVndAsThousands, sanitizeThousandsInput } from "../../utils/moneyInput";
import { formatMoney } from "../../utils/money";

const newId = () => crypto.randomUUID();
const vndText = (amount) => amount ? formatVndAsThousands(amount) : "";
const amountOf = (text) => text.trim() ? parseThousandsToVnd(text, { allowZero: true }) : 0;
const rowFrom = (task) => ({
  id: task.id, title: task.title, done: Boolean(task.done),
  estimatedText: vndText(task.estimatedAmount),
});

export default function PlanDialog({ plan, horizon: defaultHorizon = "short", onSave, onClose }) {
  const [draft, setDraft] = useState(() => ({
    title: plan?.title || "",
    category: plan?.category || "shopping",
    horizon: plan ? planHorizon(plan) : defaultHorizon,
    targetDate: plan?.targetDate || "",
    note: plan?.note || "",
    tasks: (plan?.tasks || []).map(rowFrom),
  }));
  const [targetText, setTargetText] = useState(() => plan ? formatVndAsThousands(plan.targetAmount) : "");
  const [newTask, setNewTask] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const dialog = useModalDialog(onClose, saving);

  // Amounts stay strings in thousands while editing; convert only at save.
  const rowAmounts = draft.tasks.map((task) => ({
    id: task.id, title: task.title, done: Boolean(task.done),
    estimatedAmount: amountOf(task.estimatedText), preparedAmount: 0,
  }));
  const amountsValid = rowAmounts.every((task) => Number.isSafeInteger(task.estimatedAmount));
  const tasksTotal = amountsValid ? planTasksTotal(rowAmounts) : NaN;
  // With costed tasks the target is their sum; otherwise the user types it.
  // Long-term plans are a checklist whose costs add up to the target. Short-term plans
  // are just a name, a group and the amount needed (older short plans keep their tasks).
  const usesTasks = draft.horizon === "long" || draft.tasks.length > 0;
  const typedTarget = parseThousandsToVnd(targetText);
  const targetAmount = usesTasks ? tasksTotal : typedTarget;
  const savedAmount = 0;
  const funding = amountsValid ? planFunding({ savedAmount, tasks: rowAmounts }) : { prepared: NaN };

  const horizonLabel = PLAN_HORIZONS.find((item) => item.value === draft.horizon)?.label.toLowerCase() || "";
  const legacySaved = Number(plan?.savedAmount) > 0 || (plan?.tasks || []).some((task) => Number(task.preparedAmount) > 0);

  function change(field, value) { setDraft((old) => ({ ...old, [field]: value })); setError(""); }
  function updateTask(id, patch) {
    const changes = { ...patch };
    if ("estimatedText" in changes) changes.estimatedText = sanitizeThousandsInput(changes.estimatedText);
    setDraft((old) => ({ ...old, tasks: old.tasks.map((task) => task.id === id ? { ...task, ...changes } : task) }));
    setError("");
  }
  /** Tidy "8000" into "8.000" once the user leaves the field. */
  function formatTask(id) {
    setDraft((old) => ({ ...old, tasks: old.tasks.map((task) => {
      if (task.id !== id) return task;
      const parsed = amountOf(task.estimatedText);
      return Number.isSafeInteger(parsed) ? { ...task, estimatedText: vndText(parsed) } : task;
    }) }));
  }
  function addTask() {
    const title = newTask.trim();
    if (!title || draft.tasks.length >= 40) return;
    const parsed = amountOf(newAmount);
    change("tasks", [...draft.tasks, { id: newId(), title, done: false, estimatedText: Number.isSafeInteger(parsed) ? vndText(parsed) : newAmount }]);
    setNewTask(""); setNewAmount("");
  }
  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    try {
      // A typed-but-not-added row is saved too, so nothing the user wrote is lost.
      const pendingAmount = amountOf(newAmount);
      const tasks = newTask.trim() && rowAmounts.length < 40
        ? [...rowAmounts, { id: newId(), title: newTask.trim(), done: false, estimatedAmount: pendingAmount, preparedAmount: 0 }]
        : rowAmounts;
      const total = planTasksTotal(tasks);
      if (usesTasks && !(Number.isSafeInteger(total) && total > 0))
        throw new Error("Thêm ít nhất một đầu việc có chi phí. Số tiền mục tiêu được cộng từ các đầu việc.");
      const clean = validatePlan({ ...draft, tasks, targetAmount: usesTasks ? total : targetAmount, savedAmount, status: plan?.status || "active" });
      setSaving(true);
      setError("");
      await onSave(clean, plan?.id);
      onClose();
    } catch (reason) {
      setError(reason?.message || "Chưa lưu được kế hoạch. Vui lòng thử lại.");
    } finally { setSaving(false); }
  }

  const titleField = (
          <label className="grid min-w-0 content-start gap-1.5 text-sm font-semibold">Tên kế hoạch
            <input className={input} required maxLength={120} data-autofocus={!plan || undefined} value={draft.title}
              onChange={(event) => change("title", event.target.value)} placeholder={usesTasks ? "VD: Chuẩn bị đám cưới" : "VD: Quà Tết"} />
          </label>
  );
  const groupField = (
            <div className="grid min-w-0 content-start gap-1.5">
              <span className="text-sm font-semibold">Nhóm</span>
              <SmartSelect label="Nhóm kế hoạch" value={draft.category} onChange={(value) => change("category", value)}
                options={PLAN_CATEGORIES.map((item) => ({ value: item.value, label: `${item.icon} ${item.label}` }))} />
            </div>
  );
  const dateField = (
            <div className="grid min-w-0 content-start gap-1.5">
              <span className="text-sm font-semibold">Ngày dự kiến <span className="text-xs font-normal text-slate-500 dark:text-slate-400">(tùy chọn)</span></span>
              <div className="flex min-w-0 items-center gap-1.5">
                <div className="min-w-0 flex-1"><DatePicker label="Ngày dự kiến hoàn thành" value={draft.targetDate} onChange={(value) => change("targetDate", value)} disabled={saving} /></div>
                {draft.targetDate && <button type="button" className={`${button} !size-11 !px-0`} onClick={() => change("targetDate", "")} aria-label="Bỏ ngày dự kiến">×</button>}
              </div>
            </div>
  );

  return <dialog ref={dialog.ref} onCancel={dialog.onCancel} aria-labelledby="plan-dialog-title"
    className="fixed inset-0 m-auto w-[calc(100%-1.5rem)] max-w-[640px] overflow-visible rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/65 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
    <form onSubmit={submit} className="flex max-h-[92dvh] flex-col overflow-hidden rounded-2xl">
      <header className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-6">
        <div className="min-w-0">
          <h2 id="plan-dialog-title" className="text-lg font-extrabold sm:text-xl">{plan ? "Sửa" : "Tạo"} kế hoạch {horizonLabel}</h2>
          <p className={`mt-0.5 ${muted}`}>{usesTasks ? "Liệt kê đầu việc, chi phí sẽ tự cộng thành mục tiêu" : "Tên, nhóm và số tiền cần chuẩn bị"}</p>
        </div>
        <button type="button" className={`${button} !size-9 !min-h-9 !p-0`} disabled={saving} onClick={onClose} aria-label="Đóng">×</button>
      </header>

      {/* A <div> owns the scrolling: a <fieldset> cannot reliably be a scroll container,
          which previously froze the popup and let the content run under the footer. */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <fieldset disabled={saving} className="grid min-w-0 gap-4 px-5 py-4 sm:px-6">

          {usesTasks ? <>
          {titleField}
          <div className="grid min-w-0 grid-cols-2 gap-3 sm:gap-4">{groupField}{dateField}</div>
          <PlanTaskEditor tasks={draft.tasks} newTask={newTask} onNewTaskChange={setNewTask}
            newAmount={newAmount} onNewAmountChange={(value) => setNewAmount(sanitizeThousandsInput(value))}
            onAddTask={addTask} onChangeTask={updateTask} onFormatTask={formatTask}
            onRemoveTask={(id) => change("tasks", draft.tasks.filter((task) => task.id !== id))}
            total={Number.isSafeInteger(tasksTotal) ? formatMoney(tasksTotal) : "Chưa hợp lệ"}
            preparedTotal={Number.isSafeInteger(funding.prepared) ? formatMoney(funding.prepared) : "Chưa hợp lệ"} />
          </> : <>
          {/* Short-term: two rows only — name | group, amount | date. */}
          <div className="grid min-w-0 grid-cols-2 gap-3 sm:gap-4">{titleField}{groupField}</div>
          <div className="grid min-w-0 grid-cols-2 gap-3 sm:gap-4">
            <label className="grid min-w-0 content-start gap-1.5 text-sm font-semibold"><span>Số tiền cần <span className="font-normal text-slate-500 dark:text-slate-400">(nghìn đồng)</span></span>
              <input className={input} required inputMode="decimal" placeholder="0" value={targetText}
                onChange={(event) => setTargetText(sanitizeThousandsInput(event.target.value))} />
              <MoneyEquivalent value={targetText} allowZero={false} />
            </label>
            {dateField}
          </div>
          </>}

          {plan && legacySaved && <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
            Kế hoạch này có số “đã chuẩn bị” nhập tay từ phiên bản cũ. Khi lưu, số đó được bỏ và “đã chuẩn bị” sẽ tính theo các đầu việc đã tick.</p>}

          {(usesTasks || draft.note) && <label className="grid min-w-0 gap-1.5 text-sm font-semibold"><span>Ghi chú <span className="font-normal text-slate-500 dark:text-slate-400">(tùy chọn)</span></span>
            <textarea className={`${input} min-h-11 resize-y`} rows={1} maxLength={1000} value={draft.note}
              onChange={(event) => change("note", event.target.value)} placeholder="Thông tin cần nhớ…" />
          </label>}
        </fieldset>
      </div>

      {error && <p role="alert" className="mx-5 mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/30 dark:text-rose-300 sm:mx-6">{error}</p>}
      <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-slate-100 px-5 py-3.5 dark:border-slate-800 sm:px-6">
        <button type="button" disabled={saving} className={button} onClick={onClose}>Hủy</button>
        <button type="submit" disabled={saving} className={primary}>{saving ? "Đang lưu…" : plan ? "Lưu thay đổi" : "Tạo kế hoạch"}</button>
      </footer>
    </form>
  </dialog>;
}
