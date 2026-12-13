import test from "node:test";
import assert from "node:assert/strict";
import { filteredPlans, planDocument, planFunding, planProgress, planSchedule, planStatus, planSummary, planTasksTotal } from "../src/utils/plans.js";

const base = { title: "Mua xe", category: "shopping", targetAmount: 12_000_000, savedAmount: 3_000_000, targetDate: "2027-06-13", tasks: [] };

test("Kế hoạch cũ thiếu status vẫn được tính là đang thực hiện ở cả danh sách và thống kê", () => {
  const legacy = { ...base, id: "old" };
  assert.equal(planStatus(legacy), "active");
  assert.deepEqual(filteredPlans([legacy], { filter: "active" }).map((p) => p.id), ["old"]);
  assert.equal(planSummary([legacy]).activeCount, 1);
});

test("Mọi lần ghi đều qua xác thực, giữ createdAt và quản lý completedAt đúng", () => {
  const created = planDocument(base, null, 100);
  assert.equal(created.createdAt, 100);
  assert.equal(created.completedAt, null);
  assert.equal(created.horizon, "short");
  const done = planDocument({ status: "completed" }, { ...created, id: "x" }, 200);
  assert.equal(done.completedAt, 200);
  assert.equal(done.createdAt, 100);
  assert.equal(planDocument({ title: "Đổi tên" }, done, 300).completedAt, 200, "Sửa kế hoạch đã xong không đổi ngày hoàn thành");
  assert.equal(planDocument({ status: "active" }, done, 400).completedAt, null);
  assert.equal(planDocument({}, { ...created, category: "khong-ton-tai" }, 1).category, "other");
});

test("Lịch trình tính số ngày còn lại và số tiền cần để dành mỗi tháng", () => {
  const s = planSchedule(base, "2026-12-13");
  assert.equal(s.daysLeft, 182);
  assert.equal(s.monthlyNeeded, 1_500_000);
  assert.equal(planSchedule(base, "2027-06-01").state, "soon");
  assert.equal(planSchedule(base, "2027-06-20").state, "overdue");
  assert.equal(planSchedule({ ...base, savedAmount: 12_000_000 }, "2026-12-13").monthlyNeeded, null);
});

test("Thống kê chỉ cộng kế hoạch đang thực hiện", () => {
  const s = planSummary([base, { ...base, status: "completed" }]);
  assert.deepEqual([s.activeCount, s.completedCount, s.target, s.prepared, s.remaining], [1, 1, 12_000_000, 3_000_000, 9_000_000]);
});

test("Mục tiêu = tổng chi phí đầu việc; tick đầu việc nào thì cộng vào đã chuẩn bị", () => {
  const tasks = [{ id: "a", title: "Nhẫn", done: true, estimatedAmount: 15_000_000 }, { id: "b", title: "Váy", done: false, estimatedAmount: 5_000_000 }];
  assert.equal(planTasksTotal(tasks), 20_000_000);
  assert.equal(planFunding({ tasks }).prepared, 15_000_000);
  assert.equal(planProgress({ targetAmount: 20_000_000, tasks }).percentage, 75);
  assert.equal(planProgress({ targetAmount: 20_000_000, tasks, status: "completed" }).prepared, 20_000_000);
});
