/**
 * Amounts as people type or paste them: "500", "500k", "1tr5", "1,5 triệu", "500.000".
 * A bare number means thousands of đồng like every other form, but from 50.000 up it can
 * only be a full đồng amount (500000 = 500.000 đ, not 500 triệu).
 */
const UNITS = { k: 1e3, n: 1e3, ng: 1e3, nghìn: 1e3, ngàn: 1e3, nghin: 1e3, ngan: 1e3, tr: 1e6, triệu: 1e6, trieu: 1e6, đ: 1, d: 1, đồng: 1, dong: 1, vnd: 1, vnđ: 1 };
const FULL_DONG_FROM = 50_000;
export function parseLooseMoney(value) {
  const match = /^(\d[\d.,]*)\s*(\p{L}+)?\s*(\d{1,3})?$/u.exec(String(value ?? "").trim().toLowerCase().normalize("NFC"));
  if (!match) return NaN;
  const [, digits, unitName, tail] = match;
  const unit = unitName ? UNITS[unitName] : null;
  if (unitName && !unit) return NaN;
  if (tail && unit !== 1e6) return NaN;
  const grouped = /^\d{1,3}([.,]\d{3})+$/.test(digits);
  if (!grouped && !/^\d+([.,]\d{1,3})?$/.test(digits)) return NaN;
  const number = Number(grouped ? digits.replace(/[.,]/g, "") : digits.replace(",", "."));
  const scale = unit ?? (number >= FULL_DONG_FROM ? 1 : 1000);
  // "1tr5" and "1tr500" both mean one and a half million.
  const amount = Math.round(number * scale + (tail ? Number(`0.${tail}`) * 1e6 : 0));
  return Number.isSafeInteger(amount) && amount > 0 ? amount : NaN;
}

/** "3. Cô Lan - 500" → { name: "Cô Lan", amount: 500000 }. Returns null for a blank line. */
export function parseListLine(line) {
  const text = String(line ?? "").replace(/^\s*(?:\d{1,3}[.)]\s+|[-•*+]\s*)/, "").trim();
  if (!text) return null;
  const match = /^(.*?)[\s,;:|=–-]+(\d[\d.,]*(?:\s*\p{L}{1,5}(?:\s?\d{1,3})?)?)$/u.exec(text);
  const name = match?.[1].trim();
  const amount = match ? parseLooseMoney(match[2]) : NaN;
  return name && Number.isFinite(amount) ? { text, name, amount } : { text, error: true };
}
