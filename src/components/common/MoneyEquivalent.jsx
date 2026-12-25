import { formatMoney } from "../../utils/money";
import { parseThousandsToVnd } from "../../utils/moneyInput";

/** Common live VND equivalent for fields whose input unit is thousands of đồng.
 * Keep conversion in one place: never multiply the displayed value on save.
 */
export default function MoneyEquivalent({ value, allowZero = true, className = "" }) {
  const raw = String(value ?? "").trim();
  const amount = raw ? parseThousandsToVnd(raw, { allowZero }) : null;
  const valid = amount === null || Number.isSafeInteger(amount);
  const tone = !valid ? "text-rose-600 dark:text-rose-400" : amount === null ? "text-slate-500 dark:text-slate-400" : "text-emerald-700 dark:text-emerald-400";
  return <span aria-live="polite" aria-atomic="true" className={`block min-h-5 text-xs font-normal leading-5 ${tone} ${className}`}>
    {!valid ? "Số tiền chưa hợp lệ" : amount === null ? "Nhập 50 là 50.000 đ" : <>= <strong className="font-bold tabular-nums">{formatMoney(amount)}</strong></>}
  </span>;
}
