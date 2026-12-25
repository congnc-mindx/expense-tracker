import { MINDX_SYNC_START_PERIOD, inMindxSync, salaryBreakdown, validSalaryPeriod } from "./periods.js";
import { localDate } from "../../utils/finance.js";

/** Salary is attributed to its WORK month, regardless of the bank transfer date.
 * The amount is take-home pay; a tax refund is entered by hand when it arrives.
 * These are read-only projections; no duplicate transaction is written to Firestore.
 */
export function mindxSalaryTransactions(rows = [], accountUid, _existing = [], category = "mindx", today = localDate()) {
  if (!accountUid) return [];
  return rows.filter(validSalaryPeriod).filter(inMindxSync)
    .filter((row) => row.expectedIncome > 0)
    .map((row) => ({ ...row, pay: salaryBreakdown(row) }))
    .map((row) => ({
      id: `mindx-projection-${accountUid}-${row.period}`,
      type: "income", origin: "mindx", virtual: true, mindxPeriod: row.period,
      category, amount: row.pay.net, grossAmount: row.pay.gross, taxAmount: row.pay.tax, date: `${row.period}-01`,
      payrollReceived: row.payrollReceived === true,
      // An estimate is only for reference; it becomes income once the real payroll is entered.
      status: row.payrollReceived === true && row.period <= today.slice(0, 7) ? "actual" : "planned",
      note: `Lương mindX tháng ${Number(row.period.slice(5))}/${row.period.slice(0, 4)}`,
      source: "mindX Salary Tracker", updatedAt: row.updatedAt || 0,
    }));
}

/** Old "Ghi đã nhận" records remain in Firestore but are not counted a
 * second time when their earning-period source row is now linked.
 */
export function legacyMindxReceiptsExcluded(transactions = [], salaryRows = [], accountUid) {
  if (!accountUid) return transactions;
  const periods = new Set(salaryRows.filter(validSalaryPeriod).filter(inMindxSync).map((row) => row.period));
  const replaced = new Set(replacedMindxEntries(transactions, salaryRows, accountUid).map((tx) => tx.id));
  return transactions.filter((tx) => !replaced.has(tx.id) && !(tx.mindxPeriod && periods.has(tx.mindxPeriod)
    && (tx.mindxSourceUid === accountUid || tx.id === `mindx-${accountUid}-${tx.mindxPeriod}`)));
}

/** Salary typed by hand in an older month that now has a payroll. The payroll counts instead;
 * the typed rows stay in Firestore and are still listed, so nothing disappears silently. */
export function replacedMindxEntries(transactions = [], salaryRows = [], accountUid) {
  if (!accountUid) return [];
  const months = new Set(salaryRows.filter(validSalaryPeriod)
    .filter((row) => row.payrollReceived === true && row.expectedIncome > 0 && row.period < MINDX_SYNC_START_PERIOD).map((row) => row.period));
  return transactions.filter((tx) => tx.type === "income" && tx.category === "mindx" && !tx.mindxPeriod && months.has(tx.date?.slice(0, 7)));
}
