import test from "node:test";
import assert from "node:assert/strict";
import { salaryBreakdown } from "../src/integrations/mindx/periods.js";
import { totals } from "../src/utils/finance.js";
import { legacyMindxReceiptsExcluded, mindxSalaryTransactions, replacedMindxEntries } from "../src/integrations/mindx/projection.js";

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

test("Tháng cũ có bảng lương: lương thật thay khoản ghi tay MindX, không cộng trùng, không đụng khoản khác", () => {
  const typed = [
    { id: "a", type: "income", category: "mindx", amount: 12_900_000, date: "2026-09-01" },
    { id: "b", type: "income", category: "other_income", amount: 2_510_000, date: "2026-09-01" },
    { id: "c", type: "income", category: "mindx", amount: 9_000_000, date: "2026-08-01" },
    { id: "d", type: "expense", category: "mindx", amount: 10_000, date: "2026-09-02" },
    { id: "e", type: "income", category: "mindx", amount: 500_000, date: "2026-11-09" },
  ];
  const salary = [row("2026-08", 9_100_000), row("2026-09", 12_880_000, { payrollReceived: true }), row("2026-11", 14_370_000, { payrollReceived: true })];
  assert.deepEqual(replacedMindxEntries(typed, salary, "uid").map((tx) => tx.id), ["a"]);
  assert.deepEqual(legacyMindxReceiptsExcluded(typed, salary, "uid").map((tx) => tx.id), ["b", "c", "d", "e"]);
  assert.deepEqual(replacedMindxEntries(typed, salary, ""), []);
  const september = [...legacyMindxReceiptsExcluded(typed, salary, "uid"), ...mindxSalaryTransactions(salary, "uid", [], "mindx", "2026-12-25")]
    .filter((tx) => tx.date.startsWith("2026-09"));
  assert.equal(totals(september).income, 2_510_000 + 11_592_000);
});
