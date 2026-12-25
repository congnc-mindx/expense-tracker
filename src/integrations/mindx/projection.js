import { inMindxSync, inMindxSyncWindow, salaryBreakdown, validSalaryPeriod } from "./periods.js";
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
 * Everything the user typed by hand always counts: only the user decides what to delete.
 */
export function legacyMindxReceiptsExcluded(transactions = [], salaryRows = [], accountUid) {
  if (!accountUid) return transactions;
  const periods = new Set(salaryRows.filter(validSalaryPeriod).filter((row) => inMindxSyncWindow(row.period)).map((row) => row.period));
  return transactions.filter((tx) => !(tx.mindxPeriod && periods.has(tx.mindxPeriod)
    && (tx.mindxSourceUid === accountUid || tx.id === `mindx-${accountUid}-${tx.mindxPeriod}`)));
}
