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
  return <form className="mt-4 grid gap-2 rounded-xl border border-[#e1ebe4] p-3 dark:border-slate-700" onSubmit={(event) => { event.preventDefault(); apply(1); }}>
    <label className="grid gap-1.5 text-sm font-bold">Ghi tiền để dành
      <input className={`${input} font-normal tabular-nums`} inputMode="decimal" maxLength={24} placeholder="500" value={text} disabled={busy}
        onChange={(event) => { setText(event.target.value); setError(""); }} /></label>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-xs text-emerald-700 dark:text-emerald-400" aria-live="polite">{amount === null ? "500 = 500.000 đ" : Number.isFinite(amount) ? `= ${formatMoney(amount)}` : "Số tiền chưa hợp lệ"}</span>
      <span className="flex gap-2">
        {saved > 0 && <button type="button" className={button} disabled={busy} onClick={() => apply(-1)}>Rút ra</button>}
        <button type="submit" className={primary} disabled={busy}>+ Để dành</button>
      </span>
    </div>
    {error && <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">{error}</p>}
  </form>;
}
