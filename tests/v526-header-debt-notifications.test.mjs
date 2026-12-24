import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { buildNotifications, debtNotifications, budgetNotifications } from "../src/utils/notifications.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (file) => readFileSync(join(root, file), "utf8");

test("Sổ nợ: form lưu bằng saveDebt(data, id), không dùng save(id, data) chung của collection", () => {
  const page = read("src/pages/DebtsPage.jsx");
  assert.match(page, /await store\.saveDebt\(data, id\)/);
  assert.doesNotMatch(page, /onSave=\{store\.save\}/);
  assert.match(read("src/hooks/useDebts.js"), /async function saveDebt\(data, id = null\)/);
  assert.match(read("src/components/debts/DebtFormDialog.jsx"), /onSave\(clean, debt\?\.id\)/);
});

test("Sổ nợ dùng một nguồn dữ liệu duy nhất từ App (không mở listener thứ hai)", () => {
  assert.doesNotMatch(read("src/pages/DebtsPage.jsx"), /useDebts\(/);
  assert.match(read("src/App.jsx"), /const debtsStore = useDebts\(user\.uid\)/);
  assert.match(read("src/App.jsx"), /<DebtsPage store=\{debtsStore\}/);
});

test("Tổng kết theo tháng không còn khối Chi tiết theo danh mục", () => {
  const page = read("src/pages/SummaryPage.jsx");
  assert.doesNotMatch(page, /Chi tiết theo danh mục/);
  assert.match(page, /CategoryVisual/);
});

test("Sổ mừng không còn dòng mô tả dưới tiêu đề", () => {
  assert.doesNotMatch(read("src/pages/SocialLedgerPage.jsx"), /Theo dõi các khoản gửi và nhận/);
});

test("Header: không còn email/nút Đăng xuất dạng chữ; có chuông, giao diện, đăng xuất dạng icon", () => {
  const layout = read("src/components/finance/FinanceLayout.jsx");
  assert.doesNotMatch(layout, />\s*Đăng xuất\s*</);
  assert.doesNotMatch(layout, />\s*\{user\?\.email\}\s*</);
  assert.match(layout, /email=\{user\?\.email\}/);
  assert.match(layout, /<HeaderActions/);
  const actions = read("src/components/finance/HeaderActions.jsx");
  for (const label of ["Thông báo", "Bật giao diện", "Đăng xuất"]) assert.match(actions, new RegExp(label));
  assert.match(actions, /title=\{email \? `Đăng xuất \(\$\{email\}\)`/);
});

const TODAY = "2026-11-14";
const debt = (over) => ({ id: "d1", direction: "payable", person: "Gia đình", amount: 30_000_000, date: "2026-10-01", dueDate: "", note: "", payments: [], ...over });

test("Thông báo nợ: chỉ quá hạn và sắp đến hạn (7 ngày), nợ đã trả hoặc không hẹn thì bỏ qua", () => {
  const list = debtNotifications([
    debt({ id: "a", dueDate: "2026-11-10" }),
    debt({ id: "b", dueDate: "2026-11-21", direction: "receivable", person: "Minh" }),
    debt({ id: "c", dueDate: "2026-11-22" }),
    debt({ id: "d" }),
    debt({ id: "e", dueDate: "2026-11-01", payments: [{ id: "p", amount: 30_000_000, date: "2026-11-02", note: "" }] }),
  ], TODAY);
  assert.deepEqual(list.map((n) => [n.id, n.tone]), [["debt:a", "danger"], ["debt:b", "warning"]]);
  assert.match(list[0].detail, /Bạn nợ Gia đình · còn 30\.000\.000/);
  assert.match(list[1].detail, /Minh nợ bạn/);
  assert.match(list[0].detail, /hạn 10\/11\/2026/);
});

test("Thông báo nợ: số còn lại tính sau khi trả từng phần", () => {
  const [n] = debtNotifications([debt({ dueDate: "2026-11-10", payments: [{ id: "p", amount: 10_000_000, date: "2026-11-01", note: "" }] })], TODAY);
  assert.match(n.detail, /còn 20\.000\.000/);
});

const expense = (category, amount, date = "2026-11-05") => ({ type: "expense", category, amount, date, status: "done" });

test("Thông báo ngân sách: chỉ khi trên 80%, vượt 100% là mức nguy hiểm, đúng ngưỡng 80% thì chưa báo", () => {
  const budget = { total: 10_000_000, categories: { food: 1_000_000, car: 1_000_000, fun: 1_000_000, none: 0 } };
  const list = budgetNotifications({
    budget, month: "2026-11", today: TODAY, categoryName: (id) => ({ food: "Ăn uống", car: "Xe cộ", fun: "Giải trí" })[id] || id,
    transactions: [expense("food", 1_200_000), expense("car", 900_000), expense("fun", 800_000), expense("none", 5_000_000)],
  });
  assert.deepEqual(list.map((n) => [n.title, n.tone]), [["Ăn uống vượt hạn mức", "danger"], ["Xe cộ sắp hết hạn mức", "warning"]]);
  assert.ok(list.every((n) => n.page === "budget" && n.month === "2026-11"));
});

test("Thông báo ngân sách: bỏ qua chi dự kiến tháng sau, tháng khác, và khoản thu", () => {
  const budget = { total: 1_000_000, categories: { food: 1_000_000 } };
  const list = budgetNotifications({
    budget, month: "2026-11", today: TODAY,
    transactions: [expense("food", 5_000_000, "2026-12-01"), expense("food", 5_000_000, "2026-10-30"), { type: "income", category: "salary", amount: 9_000_000, date: "2026-11-02", status: "done" }],
  });
  assert.deepEqual(list, []);
});

test("Thông báo ngân sách: có tổng ngân sách thì báo tổng; không có hạn mức thì không báo", () => {
  const over = budgetNotifications({ budget: { total: 1_000_000, categories: {} }, month: "2026-11", today: TODAY, transactions: [expense("food", 1_100_000)] });
  assert.deepEqual(over.map((n) => n.title), ["Ngân sách tháng vượt hạn mức"]);
  assert.deepEqual(budgetNotifications({ budget: { total: 0, categories: {} }, month: "2026-11", today: TODAY, transactions: [expense("food", 9_000_000)] }), []);
  assert.deepEqual(budgetNotifications({ budget: null, month: "2026-11", today: TODAY, transactions: [] }), []);
});

test("buildNotifications: sắp xếp khẩn cấp trước, loại bỏ trường nội bộ, rỗng khi không có gì", () => {
  const list = buildNotifications({
    today: TODAY,
    debts: [debt({ id: "soon", dueDate: "2026-11-20" }), debt({ id: "late", dueDate: "2026-11-01" })],
    budget: { total: 0, categories: { food: 1_000_000 } },
    transactions: [expense("food", 1_500_000)],
    categoryName: () => "Ăn uống",
  });
  assert.deepEqual(list.map((n) => n.id), ["debt:late", "budget:2026-11:food", "debt:soon"]);
  assert.ok(list.every((n) => !("rank" in n) && !("sort" in n)));
  assert.deepEqual(buildNotifications({ today: TODAY, debts: [], budget: null, transactions: [] }), []);
});
