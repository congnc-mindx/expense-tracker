import test from "node:test";
import assert from "node:assert/strict";
import { parseLooseMoney, parseListLine } from "../src/utils/looseMoney.js";
import { buildQuickItems, suggestTemplates, templateKey, validateTemplate } from "../src/utils/quickTemplates.js";
import { socialLedgerTransactions } from "../src/utils/socialAccounting.js";
import { buildAnnualSheets } from "../src/utils/annualExcel.js";
import { defaultCategoryConfig } from "../src/utils/categoryConfig.js";
import { totals } from "../src/utils/finance.js";

const gift = (id, direction, amount) => ({ id, direction, amount, personName: "Cô Lan", group: "Họ hàng", occasion: "funeral", date: "2025-06-01", note: "" });

test("Sổ mừng: chỉ tiền mình gửi tính vào chi, tiền họ gửi không là thu nhập", () => {
  const rows = [gift("a", "given", 300000), gift("b", "received", 5000000)];
  assert.deepEqual(totals(socialLedgerTransactions(rows)), { income: 0, expense: 300000 });
});
test("Excel năm: tiền họ gửi chỉ nằm ở sheet Sổ mừng", () => {
  const sheets = buildAnnualSheets({ collections: { socialEntries: [gift("a", "given", 300000), gift("b", "received", 5000000)] } }, 2025);
  const sheet = (name) => sheets.find((item) => item.name === name).rows;
  assert.equal(sheet("Giao dịch").length, 2);
  assert.equal(sheet("Sổ mừng").length, 3);
});
test("Đọc số tiền theo cách gõ quen thuộc", () => {
  for (const [text, amount] of [["500", 500000], ["40", 40000], ["500k", 500000], ["500 nghìn", 500000], ["1tr", 1e6], ["1tr5", 1.5e6], ["1tr250", 1.25e6],
    ["1,5tr", 1.5e6], ["2 triệu", 2e6], ["500.000", 500000], ["500000", 500000], ["2.000", 2e6], ["2000000đ", 2e6], ["355,5", 355500]])
    assert.equal(parseLooseMoney(text), amount, text);
  for (const text of ["", "abc", "0", "5 cái", "500k5", "1.2.3"]) assert.ok(Number.isNaN(parseLooseMoney(text)), text);
});
test("Đọc danh sách dán vào, báo dòng không hiểu thay vì đoán", () => {
  assert.equal(parseListLine("  "), null);
  for (const [line, name, amount] of [["Cô Lan 500", "Cô Lan", 500000], ["1. Chú Hùng - 1tr", "Chú Hùng", 1e6], ["- Anh Nam: 300k", "Anh Nam", 300000],
    ["Bác Tư\t200.000", "Bác Tư", 200000], ["Tổ dân phố 5 500", "Tổ dân phố 5", 500000], ["Gia đình Hà, 1tr5", "Gia đình Hà", 1.5e6]]) {
    const row = parseListLine(line);
    assert.deepEqual([row.name, row.amount], [name, amount], line);
  }
  assert.equal(parseListLine("Cô Lan").error, true);
  assert.equal(parseListLine("500").error, true);
});
const tx = (date, extra = {}) => ({ id: Math.random(), type: "expense", category: "food", amount: 40000, note: "Ăn bún", date, ...extra });
test("Gợi ý mẫu từ khoản lặp lại từ 3 lần, bỏ qua khoản cũ và khoản định kỳ", () => {
  const days = ["2026-12-01", "2026-12-05", "2026-12-09"];
  const [item] = suggestTemplates(days.map((d) => tx(d)), "2026-12-24");
  assert.deepEqual([item.title, item.amount, item.count], ["Ăn bún", 40000, 3]);
  assert.equal(suggestTemplates(days.slice(1).map((d) => tx(d)), "2026-12-24").length, 0);
  assert.equal(suggestTemplates(days.map((d) => tx(d.replace("2026-12", "2026-05"))), "2026-12-24").length, 0);
  assert.equal(suggestTemplates(days.map((d) => tx(d, { recurringId: "r" })), "2026-12-24").length, 0);
});
test("Mẫu đã ghim đứng trước, không lặp gợi ý; mẫu mất danh mục bị bỏ qua", () => {
  const config = defaultCategoryConfig();
  const pinned = validateTemplate({ type: "expense", category: "food", title: " Ăn  bún ", amount: 40000 }, config);
  assert.equal(pinned.title, "Ăn bún");
  const transactions = ["2026-12-01", "2026-12-05", "2026-12-09"].map((d) => tx(d));
  const build = (saved) => buildQuickItems({ saved, transactions, today: "2026-12-24", config });
  assert.deepEqual(build({ items: [pinned, { ...pinned, id: "x", category: "da-xoa" }] }).map((item) => item.id), [pinned.id]);
  assert.equal(build({ items: [], hidden: [templateKey(pinned)] }).length, 0);
  assert.equal(build(undefined).length, 1);
  assert.throws(() => validateTemplate({ type: "expense", category: "social_ledger_expense", amount: 1 }, config));
});
