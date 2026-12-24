import { debtStatus, outstandingDebtAmount } from "./debts.js";
import { getBudgetProgress } from "./budgetProgress.js";
import { isActual, monthRows } from "./finance.js";
import { formatMoney } from "./money.js";

/**
 * Derived, read-only alerts for the header bell. Nothing is stored: an alert
 * disappears as soon as its cause is resolved (debt paid, budget raised, new month).
 * Thresholds reuse the existing rules: debts use debtStatus() (7-day "due soon"
 * window); budgets use getBudgetProgress() (above 80% is red, above 100% is exceeded).
 */
const vnDate = (iso) => String(iso).split("-").reverse().join("/");

export function debtNotifications(debts = [], today) {
  return debts.flatMap((debt) => {
    const status = debtStatus(debt, today);
    if (status !== "overdue" && status !== "dueSoon") return [];
    const remaining = formatMoney(outstandingDebtAmount(debt));
    const who = debt.direction === "payable" ? `Bạn nợ ${debt.person}` : `${debt.person} nợ bạn`;
    return [{
      id: `debt:${debt.id}`, kind: "debt", page: "debts",
      tone: status === "overdue" ? "danger" : "warning",
      title: status === "overdue" ? "Khoản nợ quá hạn" : "Khoản nợ sắp đến hạn",
      detail: `${who} · còn ${remaining} · hạn ${vnDate(debt.dueDate)}`,
      rank: status === "overdue" ? 0 : 1, sort: debt.dueDate,
    }];
  });
}

export function budgetNotifications({ budget, transactions = [], month, today, categoryName = (id) => id }) {
  const limits = budget?.categories || {};
  const spentRows = monthRows(transactions, month).filter((tx) => tx.type === "expense" && isActual(tx, today));
  const byCategory = {};
  let spentTotal = 0;
  for (const tx of spentRows) {
    byCategory[tx.category] = (byCategory[tx.category] || 0) + tx.amount;
    spentTotal += tx.amount;
  }
  const items = [];
  const push = (id, label, spent, limit) => {
    const progress = getBudgetProgress(spent, limit);
    if (progress.tone !== "red") return;
    items.push({
      id: `budget:${month}:${id}`, kind: "budget", page: "budget", month,
      tone: progress.exceeded ? "danger" : "warning",
      title: progress.exceeded ? `${label} vượt hạn mức` : `${label} sắp hết hạn mức`,
      detail: `Đã chi ${formatMoney(spent)} / ${formatMoney(limit)} (${progress.percentage}%)`,
      rank: progress.exceeded ? 0 : 1, sort: id,
    });
  };
  const total = Number(budget?.total) || 0;
  if (total > 0) push("total", "Ngân sách tháng", spentTotal, total);
  for (const [id, limit] of Object.entries(limits)) {
    if (Number(limit) > 0) push(id, categoryName(id), byCategory[id] || 0, Number(limit));
  }
  return items;
}

/** Recurring income is never booked by itself; without a reminder a due payment is simply forgotten. */
export function recurringIncomeNotifications(rows = [], today) {
  return rows.filter((row) => row.type === "income" && row.date <= today).map((row) => ({
    id: `recurring:${row.id}`, kind: "recurring", page: "income", month: row.recurringMonth, tone: "warning",
    title: "Khoản thu định kỳ chưa ghi nhận",
    detail: `${row.title} · ${formatMoney(row.amount)} · hẹn ${vnDate(row.date)}`,
    rank: 1, sort: row.date,
  }));
}

/** Most urgent first (overdue/exceeded before due soon/near limit), stable otherwise. */
export function buildNotifications({ debts, budget, transactions, today, categoryName, recurring = [] }) {
  const month = String(today).slice(0, 7);
  return [
    ...debtNotifications(debts, today),
    ...budgetNotifications({ budget, transactions, month, today, categoryName }),
    ...recurringIncomeNotifications(recurring, today),
  ].sort((a, b) => a.rank - b.rank || String(a.sort).localeCompare(String(b.sort)))
    .map(({ rank: _rank, sort: _sort, ...item }) => item);
}
