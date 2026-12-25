import { useState } from "react";
import { formatMoney } from "../../utils/money";
import { parseLooseMoney } from "../../utils/looseMoney";
import { button, input, primary } from "../finance/ui";

/** Money set aside for a plan that has no costed tasks. Costed plans count ticked tasks instead. */
export default function PlanSavings({ plan, busy, onChange }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const saved = Number(plan.savedAmount) || 0;
  const amount = text.trim() ? parseLooseMoney(text) : null;
  async function apply(sign) {
    if (busy) return;
    if (amount === null || !Number.isFinite(amount)) { setError("Nhập số tiền hợp lệ. VD: 500, 500k, 1tr5."); return; }
    if (sign < 0 && amount > saved) { setError(`Chỉ rút được tối đa ${formatMoney(saved)}.`); return; }
    setError("");
    if (await onChange(plan, sign * amount)) setText("");
  }
  return <form className="grid gap-1.5 border-t border-slate-200 pt-5 dark:border-slate-800" onSubmit={(event) => { event.preventDefault(); apply(1); }}>
    <label htmlFor="plan-savings" className="text-base font-bold">Tiền để dành</label>
    <div className="flex flex-wrap gap-2">
      <input id="plan-savings" className={`${input} !w-auto flex-[1_1_8rem] tabular-nums`} inputMode="decimal" maxLength={24} placeholder="500" value={text} disabled={busy}
        onChange={(event) => { setText(event.target.value); setError(""); }} />
      {saved > 0 && <button type="button" className={button} disabled={busy} onClick={() => apply(-1)}>Rút ra</button>}
      <button type="submit" className={primary} disabled={busy}>Để dành</button>
    </div>
    {error ? <p role="alert" className="text-xs font-semibold leading-5 text-rose-600 dark:text-rose-400">{error}</p>
      : <p aria-live="polite" className={`text-xs leading-5 ${amount === null ? "text-slate-500 dark:text-slate-400" : Number.isFinite(amount) ? "font-semibold text-emerald-700 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>{amount === null ? "Nhập 500 là 500.000 đ" : Number.isFinite(amount) ? `= ${formatMoney(amount)}` : "Số tiền chưa hợp lệ"}</p>}
  </form>;
}
