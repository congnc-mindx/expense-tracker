import test from "node:test";
import assert from "node:assert/strict";
import { salaryBreakdown } from "../src/integrations/mindx/periods.js";
import { totals } from "../src/utils/finance.js";
import { legacyMindxReceiptsExcluded, mindxSalaryTransactions } from "../src/integrations/mindx/projection.js";

const row = (period, expectedIncome, more = {}) => ({ period, expectedIncome, confirmedWork: 0, waitingWork: 0, ...more });

test("Khoản thu mindX là lương thực nhận, khớp Salary Tracker tháng 11 và 12/2026", () => {
  const rows = mindxSalaryTransactions([
    row("2026-11", 14_370_000, { taxIncome: 1_437_000, netIncome: 12_933_000 }),
    row("2026-12", 13_180_000, { taxIncome: 1_318_000, netIncome: 11_862_000 }),
  ], "uid", [], "mindx", "2026-12-25");
  assert.deepEqual(rows.map((tx) => [tx.amount, tx.grossAmount, tx.taxAmount]), [[12_933_000, 14_370_000, 1_437_000], [11_862_000, 13_180_000, 1_318_000]]);
});

test("Thuế thật từ bảng lương được giữ; bản xuất cũ hoặc số lỗi thì ước tính 10%", () => {
  assert.deepEqual(salaryBreakdown(row("2026-11", 500_000, { netIncome: 480_000 })), { gross: 500_000, tax: 20_000, net: 480_000 });
  assert.deepEqual(salaryBreakdown(row("2026-11", 13_180_000)), { gross: 13_180_000, tax: 1_318_000, net: 11_862_000 });
  for (const netIncome of [null, -1, 600_000, "480000", NaN]) assert.equal(salaryBreakdown(row("2026-11", 500_000, { netIncome })).net, 450_000);
});

test("Lương dự kiến không cộng vào thu; nhập bảng lương thì số thật thay vào", () => {
  const today = "2026-12-25";
  const estimate = mindxSalaryTransactions([row("2026-11", 14_730_000)], "uid", [], "mindx", today);
  assert.equal(estimate[0].status, "planned");
  assert.equal(totals(estimate).income, 0);
  const real = mindxSalaryTransactions([row("2026-11", 14_370_000, { netIncome: 12_900_000, payrollReceived: true })], "uid", [], "mindx", today);
  assert.equal(real[0].id, estimate[0].id);
  assert.equal(real[0].status, "actual");
  assert.equal(real[0].amount, 12_900_000);
});

test("Đồng bộ chỉ thêm lương của tháng có bảng; khoản tự nhập giữ nguyên và vẫn cộng", () => {
  const typed = [
    { id: "gift", type: "income", category: "mindx", amount: 3_731_000, date: "2026-05-01", note: "Quà sinh nhật" },
    { id: "music", type: "income", category: "mindx", amount: 6_500_000, date: "2026-05-01", note: "Colorful Music Vietnam" },
    { id: "typed", type: "income", category: "mindx", amount: 13_290_000, date: "2026-05-01" },
  ];
  const salary = [row("2026-04", 9_000_000), row("2026-05", 13_382_500, { payrollReceived: true })];
  assert.deepEqual(legacyMindxReceiptsExcluded(typed, salary, "uid"), typed);
  const synced = mindxSalaryTransactions(salary, "uid", [], "mindx", "2026-12-25");
  assert.deepEqual(synced.map((tx) => [tx.mindxPeriod, tx.amount]), [["2026-05", 12_044_250]]);
  assert.equal(totals([...typed, ...synced]).income, 3_731_000 + 6_500_000 + 13_290_000 + 12_044_250);
});
