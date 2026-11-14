import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { PLAN_HORIZONS, filterPlansByHorizon, planHorizon } from "../src/utils/planHorizon.js";
import { validatePlan } from "../src/utils/plans.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (file) => readFileSync(join(root, file), "utf8");

test("Nút Tổng kết → Mục tiêu đổi tên thành '+ Lập mục tiêu'", () => {
  const app = read("src/App.jsx");
  assert.match(app, /"\+ Lập mục tiêu"/);
  assert.doesNotMatch(app, /"\+ Thiết lập mục tiêu"/);
});

test("Kế hoạch tách hai tab Ngắn hạn / Dài hạn, mặc định Ngắn hạn, bộ lọc không còn ô loại", () => {
  const page = read("src/pages/PlansPage.jsx");
  assert.deepEqual(PLAN_HORIZONS.map((item) => item.label), ["Ngắn hạn", "Dài hạn"]);
  assert.match(page, /useState\("short"\)/);
  assert.match(page, /role="tablist" aria-label="Loại kế hoạch"/);
  assert.match(page, /role="tab" aria-selected=\{selected\}/);
  assert.match(page, /role="tabpanel"/);
  assert.doesNotMatch(page, /groupPlansByHorizon/);
  assert.doesNotMatch(read("src/components/plans/PlanFilters.jsx"), /horizon|Loại kế hoạch/);
  assert.match(page, /<PlanDialog plan=\{editing\} horizon=\{horizon\}/);
});

test("Popup kế hoạch: vùng cuộn là div (không phải fieldset), không còn chọn loại, loại lấy từ tab", () => {
  const dialog = read("src/components/plans/PlanDialog.jsx");
  assert.match(dialog, /<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">\s*<fieldset disabled=\{saving\} className="grid min-w-0 gap-4/);
  assert.doesNotMatch(dialog, /<fieldset[^>]*overflow-y-auto/);
  assert.doesNotMatch(dialog, /Chọn loại kế hoạch|PLAN_HORIZONS\.map/);
  assert.match(dialog, /horizon: plan \? planHorizon\(plan\) : defaultHorizon/);
  assert.match(dialog, /kế hoạch \{horizonLabel\}/);
  assert.match(dialog, /<footer className="flex shrink-0/);
  assert.match(dialog, /Ngày dự kiến/);
  assert.doesNotMatch(dialog, /Tổng đã chuẩn bị/, "Tổng nằm trong khối đầu việc, không lặp ở form chính");
  assert.match(read("src/components/plans/PlanTaskEditor.jsx"), /Tổng đã chuẩn bị \(gồm quỹ chung\)/);
});

test("Loại kế hoạch vẫn được lưu trong dữ liệu và giữ nguyên khi sửa", () => {
  assert.equal(validatePlan({ title: "A", category: "home", horizon: "long", targetAmount: 1000, tasks: [] }).horizon, "long");
  const legacy = { title: "B", category: "home", targetAmount: 1000, targetDate: "2026-12-01", tasks: [] };
  assert.equal(planHorizon(legacy, new Date("2026-11-14T12:00:00")), "short");
  const plans = [legacy, { ...legacy, id: "l", horizon: "long" }];
  assert.equal(filterPlansByHorizon(plans, "long").length, 1);
});

test("Icon header có màu riêng: chuông xanh trời, mặt trời hổ phách, mặt trăng chàm, đăng xuất hồng", () => {
  const actions = read("src/components/finance/HeaderActions.jsx");
  for (const color of ["text-sky-500", "text-amber-500", "text-indigo-500", "text-rose-500"]) assert.match(actions, new RegExp(color));
  assert.match(actions, /\$\{dark \? tone\.sun : tone\.moon\}/);
  assert.match(actions, /fillOpacity: 0\.18/);
});
