import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dayHeading } from "../src/utils/dayHeading.js";

const root = new URL("../src/", import.meta.url);
const files = readdirSync(root, { recursive: true }).map(String).filter((name) => /\.jsx$/.test(name));
const read = (name) => readFileSync(new URL(name, root), "utf8");
const luminance = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

test("Tiêu đề ngày: hôm nay, hôm qua, thứ; năm chỉ hiện khi khác năm nay", () => {
  assert.equal(dayHeading("2026-12-25", "2026-12-25"), "Hôm nay, 25/12");
  assert.equal(dayHeading("2026-12-31", "2027-01-01"), "Hôm qua, 31/12/2026");
  assert.equal(dayHeading("2026-12-26", "2026-12-25"), "Ngày mai, 26/12");
  assert.equal(dayHeading("2026-12-21", "2026-12-25"), "Thứ hai, 21/12");
  assert.equal(dayHeading("2026-12-20", "2026-12-25"), "Chủ nhật, 20/12");
  assert.equal(dayHeading("", "2026-12-25"), "Chưa có ngày");
});

test("Mọi popup dùng chung một khung", () => {
  const own = files.filter((name) => /<dialog\s/.test(read(name)));
  assert.deepEqual(own.map((name) => name.split(/[\\/]/).pop()).sort(), ["ConfirmProvider.jsx", "Modal.jsx"]);
});

test("Màu và icon lấy từ hệ thống chung, không viết lẻ trong từng màn", () => {
  for (const name of files) {
    assert.doesNotMatch(read(name), /(bg|text|border)-\[#[0-9a-f]{3,8}\]/i, `${name} có màu viết lẻ`);
    assert.doesNotMatch(read(name), />\s*[✕×▾‹›↗↙◈◎✦⇄]\s*</, `${name} dùng ký tự thay icon`);
  }
});

test("Chữ đủ tương phản WCAG AA ở cả hai giao diện", () => {
  const css = read("index.css");
  const color = (name) => css.match(new RegExp(`--color-${name}: (#[0-9a-f]{6})`))[1];
  for (const [text, surface] of [["slate-500", "slate-50"], ["slate-500", "slate-100"], ["emerald-700", "emerald-50"], ["rose-600", "rose-50"],
    ["slate-400", "slate-900"], ["slate-400", "slate-800"], ["emerald-400", "slate-900"], ["rose-400", "slate-900"], ["amber-400", "slate-900"], ["emerald-300", "emerald-950"], ["rose-400", "rose-950"]])
    assert.ok(contrast(color(text), color(surface)) >= 4.5, `${text} trên ${surface}: ${contrast(color(text), color(surface)).toFixed(2)}`);
  for (const fill of ["emerald-600", "emerald-700", "rose-600"]) assert.ok(contrast(color(fill), "#ffffff") >= 4.5, `chữ trắng trên ${fill}`);
});
