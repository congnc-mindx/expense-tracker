import { useState } from "react";
import SmartSelect from "../common/SmartSelect";
import Modal from "../common/Modal";
import Segmented from "../common/Segmented";
import { Field, MoneyField } from "../common/Field";
import { ghost, primary } from "./ui";
import { formatVndAsThousands, parseThousandsToVnd } from "../../utils/moneyInput";

const months = Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: `Tháng ${i + 1}` }));
const toText = (n) => n == null ? "" : formatVndAsThousands(n);
const parseGoal = (s) => s.trim() === "" ? null : parseThousandsToVnd(s, { allowZero: true });

export default function YearGoalsDialog({ year, rows, initialMonth, onSave, onClose }) {
  const [scope, setScope] = useState("month");
  const [month, setMonth] = useState(initialMonth);
  const chosen = rows[month - 1];
  const [income, setIncome] = useState(toText(chosen.target));
  const [savingsTarget, setSavingsTarget] = useState(toText(chosen.savingsTarget));
  const [saved, setSaved] = useState(toText(chosen.savings));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Runs on user choice only: a background sync must not overwrite what is being typed.
  function load(nextScope, nextMonth) {
    setScope(nextScope);
    setMonth(nextMonth);
    setError("");
    if (nextScope !== "month") return;
    const row = rows[nextMonth - 1];
    setIncome(toText(row.target));
    setSavingsTarget(toText(row.savingsTarget));
    setSaved(toText(row.savings));
  }

  async function submit(e) {
    e.preventDefault();
    const target = parseGoal(income);
    const savingGoal = parseGoal(savingsTarget);
    const actual = scope === "month" ? (parseGoal(saved) ?? 0) : null;
    const valid = (n) => n === null || (Number.isSafeInteger(n) && n >= 0);
    if (![target, savingGoal, actual].every(valid)) {
      setError("Vui lòng nhập số tiền hợp lệ theo nghìn đồng.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onSave({ scope, month, target, savingsTarget: savingGoal, recordedSavings: actual });
      onClose();
    } catch (reason) {
      setError(reason?.message || "Không thể lưu mục tiêu.");
    } finally { setBusy(false); }
  }

  return <Modal title={`Mục tiêu ${year}`} description="Mục tiêu không tự cộng vào thu chi." onClose={onClose} busy={busy} onSubmit={submit} error={error}
    footer={<><button type="button" className={ghost} disabled={busy} onClick={onClose}>Hủy</button>
      <button type="submit" className={primary} disabled={busy}>{busy ? "Đang lưu…" : scope === "all" ? "Lưu cho 12 tháng" : `Lưu tháng ${month}`}</button></>}>
    <fieldset disabled={busy} className="grid min-w-0 gap-4">
      <Segmented label="Phạm vi áp dụng" value={scope} onChange={(value) => load(value, month)} options={[{ value: "month", label: "Một tháng" }, { value: "all", label: "Cả 12 tháng" }]} />
      {scope === "month" ? <Field group label="Tháng">
        <SmartSelect label="Tháng áp dụng" value={String(month)} options={months} onChange={(value) => load("month", Number(value))} />
      </Field> : <p className="rounded-xl bg-amber-50 px-3.5 py-3 text-[13px] leading-5 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">Đặt cùng mục tiêu cho cả 12 tháng năm {year}. Số đã tiết kiệm của từng tháng được giữ nguyên.</p>}
      <MoneyField label="Mục tiêu thu nhập" allowZero value={income} onChange={setIncome} />
      <MoneyField label="Mục tiêu tiết kiệm" allowZero value={savingsTarget} onChange={setSavingsTarget} />
      {scope === "month" && <MoneyField label="Đã tiết kiệm thực tế" allowZero value={saved} onChange={setSaved} />}
    </fieldset>
  </Modal>;
}
