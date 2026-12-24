import { validDate, localDate, normalize } from "./finance.js";
import { planHorizon } from "./planHorizon.js";
import { sharePercent } from "./percent.js";

export const PLAN_CATEGORIES = [
  { value: "home", label: "Nhà cửa", icon: "⌂" },
  { value: "wedding", label: "Cưới hỏi", icon: "♡" },
  { value: "shopping", label: "Mua sắm", icon: "◈" },
  { value: "travel", label: "Du lịch", icon: "✈" },
  { value: "learning", label: "Học tập", icon: "✎" },
  { value: "other", label: "Khác", icon: "◎" },
];

export const PLAN_TYPES = ["active", "completed"];

export function planCategory(category) {
  return PLAN_CATEGORIES.find((item) => item.value === category) || PLAN_CATEGORIES.at(-1);
}

const amount = (value) => Number.isSafeInteger(Number(value)) && Number(value) >= 0 ? Number(value) : 0;
/** Sum of the tasks' costs: when > 0 it IS the plan's target (the form no longer asks for it). */
export function planTasksTotal(tasks = []) {
  return (Array.isArray(tasks) ? tasks : []).reduce((sum, task) => sum + amount(task.estimatedAmount), 0);
}

/**
 * Ticking a task counts its cost as prepared. `preparedAmount` / `savedAmount` only
 * exist on older documents (the form no longer edits them) and are still honoured.
 */
export function planFunding(plan) {
  const tasks = Array.isArray(plan?.tasks) ? plan.tasks : [];
  const allocated = tasks.reduce((sum, task) => sum + (task.done
    ? Math.max(amount(task.estimatedAmount), amount(task.preparedAmount))
    : amount(task.preparedAmount)), 0);
  const estimated = tasks.reduce((sum, task) => sum + amount(task.estimatedAmount), 0);
  const unallocated = amount(plan?.savedAmount);
  return { allocated, unallocated, prepared: allocated + unallocated, estimated };
}

/** Plans without costed tasks track one running fund; the others count ticked tasks.
 * Mixing both would count the same money twice (saved first, then ticked). */
export function planUsesFund(plan) {
  return planTasksTotal(plan?.tasks) === 0;
}
export function planSavingsPatch(plan, delta) {
  const next = amount(plan?.savedAmount) + delta;
  if (!planUsesFund(plan)) throw new Error("Kế hoạch này tính theo đầu việc: hãy tick đầu việc đã xong.");
  if (!Number.isSafeInteger(next) || next < 0) throw new Error("Số tiền rút ra lớn hơn số đã để dành.");
  return { savedAmount: next };
}

export function validatePlan(input) {
  const title = String(input?.title || "").trim();
  const note = String(input?.note || "").trim();
  const targetAmount = Number(input?.targetAmount);
  const savedAmount = Number(input?.savedAmount ?? 0);
  const targetDate = String(input?.targetDate || "");
  const tasks = input?.tasks ?? [];
  if (!title || title.length > 120) throw new Error("Tên kế hoạch phải có từ 1 đến 120 ký tự.");
  if (!PLAN_CATEGORIES.some((item) => item.value === input?.category)) throw new Error("Vui lòng chọn nhóm kế hoạch hợp lệ.");
  if (!Number.isSafeInteger(targetAmount) || targetAmount <= 0) throw new Error("Số tiền mục tiêu phải lớn hơn 0.");
  if (!Number.isSafeInteger(savedAmount) || savedAmount < 0) throw new Error("Quỹ chung đã chuẩn bị không hợp lệ.");
  if (targetDate && !validDate(targetDate)) throw new Error("Ngày dự kiến không hợp lệ (2023–2091).");
  if (note.length > 1000) throw new Error("Ghi chú tối đa 1.000 ký tự.");
  if (!Array.isArray(tasks) || tasks.length > 40) throw new Error("Một kế hoạch chỉ có tối đa 40 đầu việc.");
  const cleanTasks = tasks.map((task) => ({
    id: String(task.id || ""),
    title: String(task.title || "").trim(),
    done: Boolean(task.done),
    estimatedAmount: Number(task.estimatedAmount ?? 0),
    preparedAmount: Number(task.preparedAmount ?? 0),
  }));
  const emptyIndex = cleanTasks.findIndex((task) => !task.title);
  if (emptyIndex >= 0) throw new Error(`Checklist: đầu việc thứ ${emptyIndex + 1} chưa có tên.`);
  if (cleanTasks.some((task) => !task.id || task.title.length > 150) || new Set(cleanTasks.map((task) => task.id)).size !== cleanTasks.length)
    throw new Error("Checklist có đầu việc không hợp lệ hoặc bị trùng mã.");
  if (cleanTasks.some((task) => !Number.isSafeInteger(task.estimatedAmount) || task.estimatedAmount < 0 || !Number.isSafeInteger(task.preparedAmount) || task.preparedAmount < 0))
    throw new Error("Chi phí đầu việc phải là số tiền không âm hợp lệ.");
  if (!Number.isSafeInteger(planFunding({ savedAmount, tasks: cleanTasks }).prepared))
    throw new Error("Tổng tiền đã chuẩn bị vượt giới hạn cho phép.");
  const status = input?.status === "completed" ? "completed" : "active";
  const horizon = input?.horizon == null || input.horizon === "" ? planHorizon(input) : input.horizon;
  if (!["short", "long"].includes(horizon)) throw new Error("Loại kế hoạch không hợp lệ.");
  return { title, category: input.category, horizon, targetAmount, savedAmount, targetDate, note, tasks: cleanTasks, status };
}

export function planProgress(plan) {
  const target = Number(plan?.targetAmount) || 0;
  const funded = planFunding(plan).prepared;
  // A plan marked completed is, by definition, fully prepared.
  const prepared = plan?.status === "completed" ? Math.max(funded, target) : funded;
  const percentage = sharePercent(prepared, target);
  return { percentage, width: Math.min(100, percentage), remaining: Math.max(0, target - prepared), prepared };
}

export function planTasksProgress(plan) {
  const tasks = Array.isArray(plan?.tasks) ? plan.tasks : [];
  return { done: tasks.filter((task) => task.done).length, total: tasks.length };
}

export function planDeadline(plan, today = localDate()) {
  if (plan?.status === "completed") return "completed";
  if (!plan?.targetDate) return "none";
  if (plan.targetDate < today) return "overdue";
  if (plan.targetDate === today) return "today";
  return "upcoming";
}

/** Legacy documents may lack `status`; anything not explicitly completed is active. */
export function planStatus(plan) {
  return plan?.status === "completed" ? "completed" : "active";
}

export function filteredPlans(plans, { filter = "active", query = "" } = {}) {
  const term = normalize(query.trim());
  return plans.filter((plan) => {
    if (filter !== "all" && planStatus(plan) !== filter) return false;
    const category = planCategory(plan.category).label;
    return !term || normalize(`${plan.title} ${plan.note || ""} ${category} ${(plan.tasks || []).map((task)=>task.title).join(" ")}`).includes(term);
  }).sort((a, b) => {
    const statusA = planStatus(a);
    const statusB = planStatus(b);
    if (statusA !== statusB) return statusA === "active" ? -1 : 1;
    if (statusA === "active") {
      const aDate = a.targetDate || "9999-12-31";
      const bDate = b.targetDate || "9999-12-31";
      if (aDate !== bDate) return aDate.localeCompare(bDate);
    }
    return Number(b.completedAt || b.updatedAt || 0) - Number(a.completedAt || a.updatedAt || 0);
  });
}

/**
 * The single way a plan document is written to Firestore. Every write (form save,
 * ticking a task, completing, moving horizon) goes through validation, so legacy
 * documents are normalised once and the stored schema never drifts.
 */
export function planDocument(input, original = null, now = Date.now()) {
  const merged = { ...(original || {}), ...input };
  const clean = validatePlan({
    ...merged,
    category: PLAN_CATEGORIES.some((item) => item.value === merged.category) ? merged.category : "other",
    // Freeze the inferred horizon of legacy plans, otherwise it drifts as time passes.
    horizon: merged.horizon || planHorizon(merged),
  });
  const wasCompleted = planStatus(original) === "completed";
  return {
    ...clean,
    createdAt: Number(original?.createdAt) || now,
    updatedAt: now,
    completedAt: clean.status === "completed" ? (wasCompleted && original?.completedAt ? original.completedAt : now) : null,
  };
}

const DAY = 86_400_000;
const dayNumber = (iso) => { const [y, m, d] = iso.split("-").map(Number); return Date.UTC(y, m - 1, d) / DAY; };

/** Time left and the monthly amount still needed to reach the target on time. */
export function planSchedule(plan, today = localDate()) {
  const state = planDeadline(plan, today);
  const { remaining } = planProgress(plan);
  if (state === "completed" || state === "none") return { state, daysLeft: null, monthlyNeeded: null, remaining };
  const daysLeft = dayNumber(plan.targetDate) - dayNumber(today);
  const monthsLeft = Math.max(1, Math.ceil(daysLeft / 30.44));
  const soon = state === "upcoming" && daysLeft <= 30;
  return {
    state: soon ? "soon" : state,
    daysLeft,
    monthlyNeeded: remaining > 0 && daysLeft > 0 ? Math.ceil(remaining / monthsLeft / 1000) * 1000 : null,
    remaining,
  };
}

/** Totals over active plans only: completed plans no longer need money. */
export function planSummary(plans) {
  const active = plans.filter((plan) => planStatus(plan) === "active");
  return active.reduce((sum, plan) => {
    const progress = planProgress(plan);
    sum.target += Number(plan.targetAmount) || 0;
    sum.prepared += progress.prepared;
    sum.remaining += progress.remaining;
    if (progress.remaining === 0) sum.ready += 1;
    return sum;
  }, { activeCount: active.length, completedCount: plans.length - active.length, target: 0, prepared: 0, remaining: 0, ready: 0 });
}
