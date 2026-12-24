import { recurringSegments, recurringType } from "./recurringExpenses.js";

const monthBefore = (key) => {
  const [year, value] = key.split("-").map(Number);
  const date = new Date(year, value - 2, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};
export const recurringStart = (rule) => recurringSegments(rule).reduce((min, item) => item.startMonth < min ? item.startMonth : min, rule.startMonth);

/**
 * Amount, category, day and pause apply from `currentMonth` on: finished months are frozen
 * in `history` so later edits never rewrite past reports. The start and end month are the
 * exception, because changing them IS a request about past months.
 */
export function reviseRecurringRule(old, patch, currentMonth, now = Date.now()) {
  let history = [...(old.history || [])];
  const first = recurringStart(old);
  if (old.startMonth < currentMonth) {
    history.push({ type: recurringType(old), title: old.title, category: old.category,
      amount: old.amount, day: old.day, note: old.note, active: old.active, startMonth: old.startMonth,
      endMonth: !old.endMonth || old.endMonth >= currentMonth ? monthBefore(currentMonth) : old.endMonth });
  }
  const start = patch.startMonth && patch.startMonth !== first ? patch.startMonth : null;
  if (start && start < first && history.length)
    history = history.map((item) => item.startMonth === first ? { ...item, startMonth: start } : item);
  if (start && start > first)
    history = history.filter((item) => !item.endMonth || item.endMonth >= start)
      .map((item) => item.startMonth < start ? { ...item, startMonth: start } : item);

  const end = patch.endMonth || "";
  if (end && end < currentMonth)
    history = history.filter((item) => item.startMonth <= end)
      .map((item) => !item.endMonth || item.endMonth > end ? { ...item, endMonth: end } : item);

  let startMonth = old.startMonth < currentMonth ? currentMonth : old.startMonth;
  if (start && (start > currentMonth || !history.length)) startMonth = start;
  // A rule that already ended keeps a valid range; `history` above still wins for that month.
  if (end && end < startMonth) startMonth = end;
  return { ...old, ...patch, startMonth, history, updatedAt: now };
}
