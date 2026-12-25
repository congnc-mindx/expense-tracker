const KEY = /^20\d\d-(0[1-9]|1[0-2])$/;
export const MINDX_SYNC_START_PERIOD = "2026-11";
/** From here on every month comes from Salary Tracker, estimates included. */
export function inMindxSyncWindow(period) {
  return typeof period === "string" && KEY.test(period) && period >= MINDX_SYNC_START_PERIOD;
}
/** Before Nov 2026 only months with a real payroll are imported; estimates never rewrite the past. */
export function inMindxSync(row) {
  return inMindxSyncWindow(row?.period) || (KEY.test(row?.period || "") && row.payrollReceived === true);
}
export function validSalaryPeriod(row) {
  return Boolean(row && KEY.test(row.period) &&
    [row.expectedIncome, row.confirmedWork, row.waitingWork].every((v) => Number.isSafeInteger(v) && v >= 0));
}
export function mindxPaymentId(uid, period) {
  if (!uid || !KEY.test(period)) throw new Error("Kỳ lương không hợp lệ.");
  return `mindx-${uid}-${period}`;
}
export function mindxIncomeRow(items, period) {
  return items.find((item) => item.period === period) || null;
}

/** Work pay, tax and take-home pay of a period. Exports made before Salary Tracker sent the tax
 * only hold the work pay, so the same 10% estimate is applied here. */
export function salaryBreakdown(row) {
  const whole = (value) => Number.isSafeInteger(value) && value >= 0;
  const gross = row.expectedIncome;
  if (whole(row.netIncome) && row.netIncome <= gross) return { gross, tax: gross - row.netIncome, net: row.netIncome };
  const tax = Math.round(gross * 0.1);
  return { gross, tax, net: gross - tax };
}
