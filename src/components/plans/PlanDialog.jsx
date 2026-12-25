import { useState } from "react";
import { useConfirm } from "../common/ConfirmProvider";
import DatePicker from "../common/DatePicker";
import SmartSelect from "../common/SmartSelect";
import PlanTaskEditor from "./PlanTaskEditor";
import Modal from "../common/Modal";
import { Field, MoneyField } from "../common/Field";
import NavIcon from "../finance/NavIcon";
import { ghost, iconButton, input, primary } from "../finance/ui";
import { PLAN_CATEGORIES, planFunding, planTasksTotal, planUsesFund, validatePlan } from "../../utils/plans";
import { PLAN_HORIZONS, planHorizon } from "../../utils/planHorizon";
import { parseThousandsToVnd, formatVndAsThousands, sanitizeThousandsInput } from "../../utils/moneyInput";
import { formatMoney } from "../../utils/money";

const newId = () => crypto.randomUUID();
const vndText = (amount) => amount ? formatVndAsThousands(amount) : "";
const amountOf = (text) => text.trim() ? parseThousandsToVnd(text, { allowZero: true }) : 0;
const rowFrom = (task) => ({
  id: task.id, title: task.title, done: Boolean(task.done),
  estimatedText: vndText(task.estimatedAmount), preparedAmount: Number(task.preparedAmount) || 0,
});

export default function PlanDialog({ plan, horizon: defaultHorizon = "short", onSave, onClose }) {
  const confirm = useConfirm();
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

  // Amounts stay strings in thousands while editing; convert only at save.
  const rowAmounts = draft.tasks.map((task) => ({
    id: task.id, title: task.title, done: Boolean(task.done),
    estimatedAmount: amountOf(task.estimatedText), preparedAmount: task.preparedAmount || 0,
  }));
  const amountsValid = rowAmounts.every((task) => Number.isSafeInteger(task.estimatedAmount));
  const tasksTotal = amountsValid ? planTasksTotal(rowAmounts) : NaN;
  // Costed tasks ARE the target (their sum). Without them the user types the target, also
  // for long-term plans: "Mua nhà, 500 triệu" must not need an invented task.
  const usesTasks = !amountsValid || tasksTotal > 0;
  const showsTasks = draft.horizon === "long" || draft.tasks.length > 0;
  const typedTarget = parseThousandsToVnd(targetText);
  const targetAmount = usesTasks ? tasksTotal : typedTarget;
  // The running fund belongs to plans without costed tasks (see planUsesFund).
  const savedAmount = usesTasks ? 0 : Number(plan?.savedAmount) || 0;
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
      const costed = total > 0;
      if (!costed && !Number.isSafeInteger(typedTarget))
        throw new Error(showsTasks ? "Nhập số tiền cần, hoặc thêm đầu việc có chi phí để tự cộng." : "Nhập số tiền cần theo nghìn đồng. VD: 3000 = 3.000.000 đ.");
      const clean = validatePlan({ ...draft, targetAmount: costed ? total : targetAmount, status: plan?.status || "active",
        savedAmount: costed ? 0 : savedAmount, tasks: costed ? tasks.map((task) => ({ ...task, preparedAmount: 0 })) : tasks });
      // Adding the first costed task replaces a target the user typed: never shrink it silently.
      if (plan && costed && planUsesFund(plan) && total < plan.targetAmount && !await confirm({ title: "Giảm số tiền mục tiêu?",
        message: `Khi đầu việc có chi phí, mục tiêu là tổng các đầu việc: ${formatMoney(total)} thay cho ${formatMoney(plan.targetAmount)}. Muốn giữ mục tiêu cũ, hãy thêm đủ đầu việc hoặc bỏ trống chi phí.`,
        confirmLabel: "Đổi mục tiêu" })) return;
      setSaving(true);
      setError("");
      await onSave(clean, plan?.id);
      onClose();
    } catch (reason) {
      setError(reason?.message || "Chưa lưu được kế hoạch. Vui lòng thử lại.");
    } finally { setSaving(false); }
  }

  const titleField = <Field label="Tên kế hoạch">
    <input className={input} required maxLength={120} data-autofocus={!plan || undefined} value={draft.title}
      onChange={(event) => change("title", event.target.value)} placeholder={showsTasks ? "VD: Chuẩn bị đám cưới" : "VD: Quà Tết"} />
  </Field>;
  const groupField = <Field group label="Nhóm">
    <SmartSelect label="Nhóm kế hoạch" value={draft.category} onChange={(value) => change("category", value)}
      options={PLAN_CATEGORIES.map((item) => ({ value: item.value, label: item.label }))} />
  </Field>;
  const targetField = (required) => <MoneyField label="Số tiền cần" required={required} value={targetText}
    onChange={(value) => { setTargetText(value); setError(""); }} />;
  const dateField = <Field group label="Ngày dự kiến" note="(tùy chọn)">
    <div className="flex min-w-0 items-center gap-1">
      <div className="min-w-0 flex-1"><DatePicker label="Ngày dự kiến hoàn thành" value={draft.targetDate} onChange={(value) => change("targetDate", value)} disabled={saving} /></div>
      {draft.targetDate && <button type="button" className={`${iconButton} !size-11`} onClick={() => change("targetDate", "")} aria-label="Bỏ ngày dự kiến"><NavIcon name="close" size={18} /></button>}
    </div>
  </Field>;

  return <Modal title={`${plan ? "Sửa" : "Tạo"} kế hoạch ${horizonLabel}`} onClose={onClose} busy={saving} onSubmit={submit} error={error} size={showsTasks ? "xl" : "lg"}
    footer={<><button type="button" disabled={saving} className={ghost} onClick={onClose}>Hủy</button>
      <button type="submit" disabled={saving} className={primary}>{saving ? "Đang lưu…" : plan ? "Lưu thay đổi" : "Tạo kế hoạch"}</button></>}>
    <fieldset disabled={saving} className="grid min-w-0 gap-4">
      {titleField}
      {showsTasks ? <>
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">{groupField}{dateField}</div>
        {!usesTasks && targetField(false)}
        <PlanTaskEditor tasks={draft.tasks} newTask={newTask} onNewTaskChange={setNewTask}
          newAmount={newAmount} onNewAmountChange={(value) => setNewAmount(sanitizeThousandsInput(value))}
          onAddTask={addTask} onChangeTask={updateTask} onFormatTask={formatTask}
          onRemoveTask={(id) => change("tasks", draft.tasks.filter((task) => task.id !== id))}
          total={!usesTasks ? null : Number.isSafeInteger(tasksTotal) ? formatMoney(tasksTotal) : "Chưa hợp lệ"}
          preparedTotal={Number.isSafeInteger(funding.prepared) ? formatMoney(funding.prepared) : "Chưa hợp lệ"} />
      </> : <>
        {targetField(true)}
        <div className="grid min-w-0 gap-4 sm:grid-cols-2">{groupField}{dateField}</div>
      </>}
      {plan && legacySaved && usesTasks && <p className="rounded-xl bg-amber-50 px-3.5 py-3 text-[13px] leading-5 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
        Kế hoạch này đang có {formatMoney(planFunding(plan).prepared)} “đã chuẩn bị”. Khi đầu việc có chi phí, số này được tính lại theo các đầu việc đã tick.</p>}
      {(showsTasks || draft.note) && <Field label="Ghi chú" note="(tùy chọn)">
        <textarea className={`${input} resize-y`} rows={2} maxLength={1000} value={draft.note} onChange={(event) => change("note", event.target.value)} />
      </Field>}
    </fieldset>
  </Modal>;
}
