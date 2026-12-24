import { normalize } from "./finance.js";

/** One-tap entries. Pinned ones are stored in preferences/quickTemplates; the rest are
 * derived from transactions the user keeps repeating, so the feature works before any setup. */
export const MAX_TEMPLATES = 30;
const MIN_REPEATS = 3;
const WINDOW_DAYS = 90;

export const templateKey = (item) => [item.type, item.category, normalize(item.title), item.amount].join("|");

const usable = (config, item) => (item.type === "income" ? config.income : config.expense)
  .find((cat) => cat.id === item.category && !cat.locked);

export function validateTemplate(data, config) {
  const type = data.type === "income" ? "income" : "expense";
  const category = usable(config, { type, category: data.category });
  const amount = Number(data.amount);
  if (!category) throw new Error("Hãy chọn danh mục cho mẫu.");
  if (!Number.isSafeInteger(amount) || amount <= 0) throw new Error("Số tiền của mẫu chưa hợp lệ.");
  const title = String(data.title || "").trim().replace(/\s+/g, " ").slice(0, 60) || category.name;
  return { id: data.id || crypto.randomUUID(), type, category: data.category, title, amount };
}

export function suggestTemplates(transactions, today, exclude = new Set(), limit = 8) {
  const from = new Date(`${today}T12:00:00Z`);
  from.setUTCDate(from.getUTCDate() - WINDOW_DAYS);
  const since = from.toISOString().slice(0, 10);
  const counts = new Map();
  for (const tx of transactions) {
    // Monthly schedules and synced salary already record themselves.
    if (tx.recurringId || tx.mindxPeriod || !tx.date || tx.date < since || tx.date > today) continue;
    const item = { type: tx.type, category: tx.category, title: String(tx.note || "").trim().slice(0, 60), amount: tx.amount };
    const key = templateKey(item);
    if (exclude.has(key)) continue;
    const found = counts.get(key) || { ...item, id: `auto:${key}`, suggested: true, count: 0, last: "" };
    found.count += 1;
    if (tx.date > found.last) found.last = tx.date;
    counts.set(key, found);
  }
  return [...counts.values()].filter((item) => item.count >= MIN_REPEATS)
    .sort((a, b) => b.count - a.count || b.last.localeCompare(a.last)).slice(0, limit);
}

/** Pinned first, then suggestions. Entries whose category was removed are left out. */
export function buildQuickItems({ saved, transactions, today, config }) {
  const pinned = Array.isArray(saved?.items) ? saved.items : [];
  const exclude = new Set([...pinned.map(templateKey), ...(Array.isArray(saved?.hidden) ? saved.hidden : [])]);
  return [...pinned, ...suggestTemplates(transactions, today, exclude)].flatMap((item) => {
    const category = usable(config, item);
    return category ? [{ ...item, title: item.title || category.name, icon: category.icon, key: templateKey(item) }] : [];
  });
}
