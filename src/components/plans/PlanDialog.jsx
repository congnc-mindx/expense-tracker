import { useState } from "react";
import useModalDialog from "../common/useModalDialog";
import DatePicker from "../common/DatePicker";
import SmartSelect from "../common/SmartSelect";
import MoneyEquivalent from "../common/MoneyEquivalent";
import PlanTaskEditor from "./PlanTaskEditor";
import { input, button, primary, muted } from "../finance/ui";
import { PLAN_CATEGORIES, planFunding, planWarnings, validatePlan } from "../../utils/plans";
import { PLAN_HORIZONS, planHorizon } from "../../utils/planHorizon";
import { parseThousandsToVnd, formatVndAsThousands, sanitizeThousandsInput } from "../../utils/moneyInput";
import { formatMoney } from "../../utils/money";

const newId = () => crypto.randomUUID();
const vndText = (amount) => amount ? formatVndAsThousands(amount) : "";
const amountOf = (text) => text.trim() ? parseThousandsToVnd(text, { allowZero: true }) : 0;
const rowFrom = (task) => ({
  ...task,
  estimatedText: vndText(task.estimatedAmount),
  preparedText: vndText(task.preparedAmount),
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
  const [preparedText, setPreparedText] = useState(() => plan ? vndText(plan.savedAmount) : "");
  const [newTask, setNewTask] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const dialog = useModalDialog(onClose, saving);

  // All amounts remain strings in thousands while editing; convert only at save.
  const targetAmount = parseThousandsToVnd(targetText);
  const savedAmount = amountOf(preparedText);
  const rowAmounts = draft.tasks.map((task) => ({
    id: task.id, title: task.title, done: Boolean(task.done),
    estimatedAmount: amountOf(task.estimatedText), preparedAmount: amountOf(task.preparedText),
  }));
  const amountsValid = Number.isSafeInteger(savedAmount) && rowAmounts.every((task) => Number.isSafeInteger(task.estimatedAmount) && Number.isSafeInteger(task.preparedAmount));
  const funding = amountsValid ? planFunding({ savedAmount, tasks: rowAmounts }) : { prepared: NaN, estimated: NaN };

  const warnings = amountsValid ? planWarnings({ targetAmount, savedAmount, tasks: rowAmounts }) : [];
  const estimateWarning = warnings.find((item) => item.id === "estimate");

  const horizonLabel = PLAN_HORIZONS.find((item) => item.value === draft.horizon)?.label.toLowerCase() || "";
  const totalPrepared = Number.isSafeInteger(funding.prepared) ? formatMoney(funding.prepared) : "Chưa hợp lệ";

  function change(field, value) { setDraft((old) => ({ ...old, [field]: value })); setError(""); }
  function updateTask(id, patch) {
    const changes = { ...patch };
    for (const key of ["estimatedText", "preparedText"]) {
      if (key in changes) changes[key] = sanitizeThousandsInput(changes[key]);
    }
    setDraft((old) => ({ ...old, tasks: old.tasks.map((task) => task.id === id ? { ...task, ...changes } : task) }));
    setError("");
  }
  function addTask() {
    const title = newTask.trim();
    if (!title || draft.tasks.length >= 40) return;
    change("tasks", [...draft.tasks, { id: newId(), title, done: false, estimatedText: "", preparedText: "" }]);
    setNewTask("");
  }
  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    try {
      const tasks = newTask.trim() && rowAmounts.length < 40
        ? [...rowAmounts, { id: newId(), title: newTask.trim(), done: false, estimatedAmount: 0, preparedAmount: 0 }]
        : rowAmounts;
      const clean = validatePlan({ ...draft, tasks, targetAmount, savedAmount, status: plan?.status || "active" });
      setSaving(true);
      setError("");
      await onSave(clean, plan?.id);
      onClose();
    } catch (reason) {
      setError(reason?.message || "Chưa lưu được kế hoạch. Vui lòng thử lại.");
    } finally { setSaving(false); }
  }

  return <dialog ref={dialog.ref} onCancel={dialog.onCancel} aria-labelledby="plan-dialog-title"
    className="fixed inset-0 m-auto w-[calc(100%-1.5rem)] max-w-[640px] overflow-visible rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/65 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
    <form onSubmit={submit} className="flex max-h-[92dvh] flex-col overflow-hidden rounded-2xl">
      <header className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-6">
        <div className="min-w-0">
          <h2 id="plan-dialog-title" className="text-lg font-extrabold sm:text-xl">{plan ? "Sửa" : "Tạo"} kế hoạch {horizonLabel}</h2>
          <p className={`mt-0.5 ${muted}`}>Mục tiêu, thời hạn và số tiền cần chuẩn bị</p>
        </div>
        <button type="button" className={`${button} !size-9 !min-h-9 !p-0`} disabled={saving} onClick={onClose} aria-label="Đóng">×</button>
      </header>

      {/* A <div> owns the scrolling: a <fieldset> cannot reliably be a scroll container,
          which previously froze the popup and let the content run under the footer. */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <fieldset disabled={saving} className="grid min-w-0 gap-4 px-5 py-4 sm:px-6">
          <label className="grid min-w-0 gap-1.5 text-sm font-semibold">Tên kế hoạch
            <input className={input} required maxLength={120} autoFocus value={draft.title}
              onChange={(event) => change("title", event.target.value)} placeholder="VD: Chuẩn bị đám cưới" />
          </label>

          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            <div className="grid min-w-0 content-start gap-1.5">
              <span className="text-sm font-semibold">Nhóm kế hoạch</span>
              <SmartSelect label="Nhóm kế hoạch" value={draft.category} onChange={(value) => change("category", value)}
                options={PLAN_CATEGORIES.map((item) => ({ value: item.value, label: item.label }))} />
            </div>
            <div className="grid min-w-0 content-start gap-1.5">
              <span className="text-sm font-semibold">Ngày dự kiến <span className="text-xs font-normal text-slate-500 dark:text-slate-400">(tùy chọn)</span></span>
              <div className="flex min-w-0 items-center gap-2">
                <div className="min-w-0 flex-1"><DatePicker label="Ngày dự kiến hoàn thành" value={draft.targetDate} onChange={(value) => change("targetDate", value)} disabled={saving} /></div>
                {draft.targetDate && <button type="button" className={`${button} !px-3`} onClick={() => change("targetDate", "")} aria-label="Bỏ ngày dự kiến">×</button>}
              </div>
            </div>
          </div>

          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            <label className="grid min-w-0 content-start gap-1.5 text-sm font-semibold"><span>Số tiền mục tiêu <span className="font-normal text-slate-500 dark:text-slate-400">(nghìn đồng)</span></span>
              <input className={input} required inputMode="decimal" placeholder="0" value={targetText}
                onChange={(event) => setTargetText(sanitizeThousandsInput(event.target.value))} />
              <MoneyEquivalent value={targetText} allowZero={false} />
            </label>
            <label className="grid min-w-0 content-start gap-1.5 text-sm font-semibold"><span>Đã để dành chung <span className="font-normal text-slate-500 dark:text-slate-400">(nghìn đồng, chưa gán việc)</span></span>
              <input className={input} inputMode="decimal" placeholder="0" value={preparedText}
                onChange={(event) => setPreparedText(sanitizeThousandsInput(event.target.value))} />
              <MoneyEquivalent value={preparedText} />
            </label>
          </div>

          <PlanTaskEditor tasks={draft.tasks} newTask={newTask} onNewTaskChange={setNewTask}
            onAddTask={addTask} onChangeTask={updateTask}
            onRemoveTask={(id) => change("tasks", draft.tasks.filter((task) => task.id !== id))}
            funding={Number.isSafeInteger(funding.prepared - savedAmount) ? formatMoney(funding.prepared - savedAmount) : "Chưa hợp lệ"}
            total={totalPrepared} />

          {warnings.length > 0 && <div role="status" className="grid gap-1.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
            {warnings.map((item) => <p key={item.id}>⚠ {item.message}</p>)}
            {estimateWarning && <button type="button" className="justify-self-start font-bold underline underline-offset-2"
              onClick={() => setTargetText(formatVndAsThousands(estimateWarning.estimated))}>Dùng tổng dự kiến {formatMoney(estimateWarning.estimated)} làm mục tiêu</button>}
          </div>}

          <label className="grid min-w-0 gap-1.5 text-sm font-semibold"><span>Ghi chú <span className="font-normal text-slate-500 dark:text-slate-400">(tùy chọn)</span></span>
            <textarea className={`${input} min-h-11 resize-y`} rows={1} maxLength={1000} value={draft.note}
              onChange={(event) => change("note", event.target.value)} placeholder="Thông tin cần nhớ…" />
          </label>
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
