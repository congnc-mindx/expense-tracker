import test from "node:test";
import assert from "node:assert/strict";
import { sharePercent } from "../src/utils/percent.js";
import { debtDaysLeft, debtOverview, debtPaidPercent, debtPeople, withDebtPayment } from "../src/utils/debts.js";
import { planDocument, planProgress, planSavingsPatch } from "../src/utils/plans.js";
import { planNotifications } from "../src/utils/notifications.js";
import { buildAnnualSheets } from "../src/utils/annualExcel.js";

const debt = (person, direction, amount, extra = {}) => ({ id: person + amount, person, direction, amount, date: "2025-01-01", dueDate: "", note: "", payments: [], ...extra });
const plan = (extra = {}) => ({ id: "p", title: "Quà Tết", category: "shopping", horizon: "short", targetAmount: 3_000_000, savedAmount: 0, targetDate: "2026-12-28", note: "", tasks: [], status: "active", ...extra });

test("Không hiện 100% khi vẫn còn thiếu tiền", () => {
  assert.deepEqual([sharePercent(9_960_000, 10_000_000), sharePercent(10, 10), sharePercent(1, 1_000_000), sharePercent(0, 5), sharePercent(12, 10)], [99, 100, 1, 0, 120]);
  assert.equal(debtPaidPercent(debt("A", "payable", 10_000_000, { payments: [{ amount: 9_960_000 }] })), 99);
});
test("Nợ theo người được bù trừ hai chiều, bỏ khoản đã xong", () => {
  const [a, b] = debtPeople([debt("Tuấn", "receivable", 5_000_000), debt("tuấn ", "payable", 2_000_000), debt("Lan", "payable", 100_000), debt("Tuấn", "payable", 50, { payments: [{ amount: 50 }] })]);
  assert.deepEqual([a.name, a.count, a.net], ["Tuấn", 2, 3_000_000]);
  assert.equal(b.net, -100_000);
});
test("Quá hạn tách phải trả và phải thu; đếm đúng số ngày", () => {
  const s = debtOverview([debt("A", "payable", 100, { dueDate: "2026-12-01" }), debt("B", "receivable", 300, { dueDate: "2026-12-02" })], "2026-12-24");
  assert.deepEqual([s.overduePayable, s.overdueReceivable], [100, 300]);
  assert.deepEqual(["2026-12-28", "2026-12-24", "2026-12-20", ""].map((dueDate) => debtDaysLeft({ dueDate }, "2026-12-24")), [4, 0, -4, null]);
});
test("Trả nợ ngày chưa tới báo đúng lý do", () => {
  assert.throws(() => withDebtPayment(debt("A", "payable", 100), { id: "x", amount: 10, date: "2090-01-01", note: "" }), /chưa tới/);
});
test("Kế hoạch không có chi phí đầu việc: để dành và rút ra", () => {
  const saved = planDocument(planSavingsPatch(plan(), 1_200_000), plan());
  assert.deepEqual([planProgress(saved).percentage, planProgress(saved).remaining], [40, 1_800_000]);
  assert.equal(planSavingsPatch(saved, -200_000).savedAmount, 1_000_000);
  assert.throws(() => planSavingsPatch(saved, -2_000_000), /lớn hơn/);
  assert.throws(() => planSavingsPatch(plan({ tasks: [{ id: "a", title: "A", estimatedAmount: 5 }] }), 1), /đầu việc/);
});
test("Chuông nhắc kế hoạch trong 7 ngày hoặc quá ngày, bỏ qua kế hoạch xa và đã xong", () => {
  const rows = planNotifications([plan(), plan({ id: "late", targetDate: "2026-12-01" }), plan({ id: "far", targetDate: "2027-05-01" }), plan({ id: "done", status: "completed" }), plan({ id: "none", targetDate: "" })], "2026-12-24");
  assert.deepEqual(rows.map((row) => row.openId), ["p", "late"]);
});
test("Excel ghi đúng tiền đã chuẩn bị từ đầu việc đã tick", () => {
  const sheets = buildAnnualSheets({ collections: { plans: [plan({ tasks: [{ id: "a", title: "A", done: true, estimatedAmount: 2_000_000, preparedAmount: 0 }, { id: "b", title: "B", done: false, estimatedAmount: 1_000_000, preparedAmount: 0 }] })] } }, 2026);
  const rows = (name) => sheets.find((sheet) => sheet.name === name).rows;
  assert.equal(rows("Kế hoạch")[1][6].value, 2_000_000);
  assert.equal(rows("Kế hoạch")[1][7], "Đang thực hiện");
  assert.deepEqual(rows("Đầu việc").slice(1).map((row) => row[3].value), [2_000_000, 0]);
});
