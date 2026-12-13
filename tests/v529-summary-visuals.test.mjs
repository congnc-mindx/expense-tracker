import test from "node:test";
import assert from "node:assert/strict";
import { monthlyAnalytics, yearlyAnalytics, percentChange, largestExpenses, categoryByMonth } from "../src/utils/summaryAnalytics.js";
import { shortMoney } from "../src/utils/money.js";

const tx = (id, type, amount, date, category) => ({ id, type, amount, date, category, status: "actual" });
const rows = [
  tx("a", "expense", 500_000, "2026-11-03", "food"),
  tx("b", "expense", 2_000_000, "2026-12-01", "food"),
  tx("c", "expense", 300_000, "2026-12-15", "pet"),
  tx("d", "income", 10_000_000, "2026-12-05", "salary"),
];

test("Tổng kết tháng có so sánh kỳ trước, nguồn thu, khoản chi lớn và lịch theo thứ", () => {
  const a = monthlyAnalytics(rows, "2026-12");
  assert.equal(a.expense, 2_300_000);
  assert.equal(a.previousExpense, 500_000);
  assert.deepEqual(a.previousCategories.map((c) => [c.id, c.amount]), [["food", 500_000]]);
  assert.deepEqual(a.incomeSources.map((c) => c.id), ["salary"]);
  assert.deepEqual(a.topExpenses.map((t) => t.id), ["b", "c"]);
  assert.equal(a.firstWeekday, 1, "1/12/2026 là thứ Ba");
});

test("Tổng kết năm có ma trận danh mục × tháng và so với năm trước", () => {
  const y = yearlyAnalytics(rows, 2026);
  assert.equal(y.previousExpense, 0);
  const food = y.categoryMonths.find((r) => r.id === "food");
  assert.equal(food.months[10], 500_000);
  assert.equal(food.months[11], 2_000_000);
  assert.equal(categoryByMonth(rows, ["pet"])[0].total, 300_000);
  assert.equal(largestExpenses(rows, 1)[0].id, "b");
});

test("Phần trăm thay đổi và số rút gọn", () => {
  assert.equal(percentChange(150, 100), 50);
  assert.equal(percentChange(100, 0), null);
  assert.equal(shortMoney(24_700_000), "24,7 tr");
  assert.equal(shortMoney(350_000), "350k");
});
