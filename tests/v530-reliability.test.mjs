import test from "node:test";
import assert from "node:assert/strict";
import { commitWrite, needsNetwork } from "../src/firebase/writes.js";
import { reviseRecurringRule, recurringStart } from "../src/utils/recurringRevision.js";
import { recurringForMonth, validateRecurringRule } from "../src/utils/recurringExpenses.js";
import { automaticRecurringExpenses } from "../src/utils/automaticLedger.js";
import { recurringIncomeNotifications } from "../src/utils/notifications.js";
import { aggregatePeople } from "../src/utils/social.js";
import { defaultCategoryConfig, resolveCategoryConfig } from "../src/utils/categoryConfig.js";

const rule = { id: "r", type: "expense", title: "Tiền nhà", category: "family", amount: 1000, day: 5, note: "", active: true, startMonth: "2026-08", endMonth: "" };
const NOW = "2026-12";
const amountIn = (item, month) => recurringForMonth([item], month, [])[0]?.amount ?? 0;
const months = (item) => ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12", "2027-01"].map((m) => amountIn(item, m));

test("Ghi xong báo synced; chờ quá lâu thì trả queued thay vì treo form", async () => {
  assert.equal(await commitWrite(Promise.resolve(), 50), "synced");
  assert.equal(await commitWrite(new Promise(() => {}), 10), "queued");
});
test("Lỗi ghi đến sớm vẫn ném ra để form hiển thị", async () => {
  await assert.rejects(commitWrite(Promise.reject(new Error("denied")), 50), /denied/);
});
test("Thao tác cần máy chủ báo lỗi dễ hiểu khi mất kết nối", async () => {
  await assert.rejects(needsNetwork(async () => { throw Object.assign(new Error("offline"), { code: "unavailable" }); }), /cần kết nối mạng/);
  assert.equal(await needsNetwork(async () => 7), 7);
});

test("Đổi số tiền chỉ áp dụng từ tháng hiện tại", () => {
  const next = reviseRecurringRule(rule, { amount: 2000, startMonth: "2026-08", endMonth: "" }, NOW);
  assert.deepEqual(months(next), [0, 0, 1000, 1000, 1000, 1000, 2000, 2000]);
  assert.equal(recurringStart(next), "2026-08");
});
test("Đặt tháng dừng trong quá khứ được tôn trọng và lịch vẫn sửa tiếp được", () => {
  const next = reviseRecurringRule(rule, { endMonth: "2026-09", startMonth: "2026-08" }, NOW);
  assert.deepEqual(months(next), [0, 0, 1000, 1000, 0, 0, 0, 0]);
  assert.doesNotThrow(() => validateRecurringRule(next, defaultCategoryConfig()));
  const again = reviseRecurringRule(next, { endMonth: "", startMonth: "2026-08" }, NOW);
  assert.equal(amountIn(again, "2026-12"), 1000);
  assert.equal(amountIn(again, "2026-10"), 0);
});
test("Lùi hoặc dời tháng bắt đầu có hiệu lực", () => {
  assert.deepEqual(months(reviseRecurringRule(rule, { startMonth: "2026-07" }, NOW)), [0, 1000, 1000, 1000, 1000, 1000, 1000, 1000]);
  assert.deepEqual(months(reviseRecurringRule(rule, { startMonth: "2026-10" }, NOW)), [0, 0, 0, 0, 1000, 1000, 1000, 1000]);
  assert.deepEqual(months(reviseRecurringRule(rule, { startMonth: "2027-01" }, NOW)), [0, 0, 0, 0, 0, 0, 0, 1000]);
});
test("Tạm dừng rồi tiếp tục không làm mất tháng cũ", () => {
  const paused = reviseRecurringRule(rule, { active: false }, "2026-10");
  const resumed = reviseRecurringRule(paused, { active: true }, "2026-12");
  assert.deepEqual(months(resumed), [0, 0, 1000, 1000, 0, 0, 1000, 1000]);
});
test("Sổ chi định kỳ bỏ qua kỳ đã ghi nhận", () => {
  const rows = automaticRecurringExpenses([rule], [{ id: "recurring_r_2026-09" }], "2026-12-24");
  assert.deepEqual(rows.map((row) => row.recurringMonth), ["2026-08", "2026-10", "2026-11", "2026-12"]);
});
test("Chuông chỉ nhắc khoản thu định kỳ đã đến hạn", () => {
  const rows = recurringForMonth([{ ...rule, id: "a", type: "income", day: 10 }, { ...rule, id: "b", type: "income", day: 28 }, rule], NOW, []);
  assert.deepEqual(recurringIncomeNotifications(rows, "2026-12-24").map((item) => item.id), ["recurring:recurring_a_2026-12"]);
});
test("Một bản ghi Sổ mừng hỏng không làm sập trang", () => {
  assert.equal(aggregatePeople([{ amount: 1 }, { personName: "A", group: "B", amount: 5, date: "2026-01-02", direction: "given", occasion: "wedding" }]).length, 1);
});
test("Danh mục đã lưu bị lỗi được đánh dấu để không bị ghi đè", () => {
  assert.equal(resolveCategoryConfig({ groups: null }).recovered, true);
  assert.equal(resolveCategoryConfig(null).recovered, undefined);
});
