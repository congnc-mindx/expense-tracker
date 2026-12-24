const vnd = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });
export function formatMoney(value) {
  const amount = Number(value);
  return `${vnd.format(Number.isFinite(amount) ? amount : 0)} đ`;
}
export function parseMoneyInput(value) {
  if (typeof value === "number") return value;
  const digits = String(value ?? "").replace(/[^0-9]/g, "");
  return digits ? Number(digits) : 0;
}

/** Short axis/label form: 1,2 tr · 350k · 2 tỷ. Exact amounts still use formatMoney. */
export function shortMoney(value) {
  const n = Math.abs(Number(value) || 0);
  const sign = value < 0 ? "−" : "";
  const f = (x) => Number(x.toFixed(x >= 100 ? 0 : 1)).toLocaleString("vi-VN");
  if (n >= 1e9) return `${sign}${f(n / 1e9)} tỷ`;
  if (n >= 1e6) return `${sign}${f(n / 1e6)} tr`;
  if (n >= 1e3) return `${sign}${f(n / 1e3)}k`;
  return `${sign}${n.toLocaleString("vi-VN")}`;
}
