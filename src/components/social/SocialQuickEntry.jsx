import { useMemo, useRef, useState } from "react";
import DatePicker from "../common/DatePicker";
import SuggestInput from "../common/SuggestInput";
import { useConfirm } from "../common/ConfirmProvider";
import { localDate, normalize } from "../../utils/finance";
import { formatMoney } from "../../utils/money";
import { formatVndAsThousands } from "../../utils/moneyInput";
import { parseListLine, parseLooseMoney } from "../../utils/looseMoney";
import { DIRECTIONS, OCCASIONS, socialName, validateSocialEntry } from "../../utils/social";
import Modal from "../common/Modal";
import Segmented from "../common/Segmented";
import { Field } from "../common/Field";
import NavIcon from "../finance/NavIcon";
import { chip, chipOn, ghost, iconButton, input, muted, primary, well } from "../finance/ui";

const REMEMBER = "zwhis-social-quick";
function remembered() {
  try { return JSON.parse(window.localStorage.getItem(REMEMBER)) || {}; } catch { return {}; }
}
const vnDate = (date) => date.split("-").reverse().join("/");

/** Occasion, date and direction are chosen once; each person is then name → Enter → amount → Enter. */
export default function SocialQuickEntry({ rows, people, groups, onSave, onDelete, onDetail, onClose }) {
  const confirm = useConfirm();
  const [setup, setSetup] = useState(() => {
    const last = remembered();
    return { date: localDate(), group: typeof last.group === "string" ? last.group : "",
      direction: DIRECTIONS.some((item) => item.id === last.direction) ? last.direction : "received",
      occasion: OCCASIONS.some((item) => item.id === last.occasion) ? last.occasion : "wedding" };
  });
  const [setupOpen, setSetupOpen] = useState(true);
  const [mode, setMode] = useState("one");
  const [name, setName] = useState("");
  const [amountText, setAmountText] = useState("");
  const [list, setList] = useState("");
  const [editing, setEditing] = useState(null);
  const [added, setAdded] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const nameRef = useRef(null);
  const amountRef = useRef(null);

  const amount = amountText.trim() ? parseLooseMoney(amountText) : null;
  const parsed = useMemo(() => list.split(/\r?\n/).map(parseListLine).filter(Boolean), [list]);
  const valid = parsed.filter((item) => !item.error);
  const done = useMemo(() => {
    const byId = new Map(rows.map((row) => [row.id, row]));
    return added.map((id) => byId.get(id)).filter(Boolean);
  }, [rows, added]);
  const total = done.reduce((sum, row) => sum + row.amount, 0);
  const twin = name.trim() && !editing ? rows.find((row) => row.date === setup.date && row.occasion === setup.occasion
    && row.direction === setup.direction && normalize(row.personName) === normalize(name.trim())) : null;

  function choose(patch) {
    const next = { ...setup, ...patch };
    setSetup(next); setError("");
    try { window.localStorage.setItem(REMEMBER, JSON.stringify({ direction: next.direction, occasion: next.occasion, group: next.group })); } catch { /* storage may be blocked */ }
  }
  /** Without a chosen group, a known name joins its existing person instead of creating a second one. */
  function entryFor(personName, value) {
    const known = people.filter((person) => normalize(person.name) === normalize(personName.trim()));
    return validateSocialEntry({ ...setup, group: setup.group.trim() || (known.length === 1 ? known[0].group : ""), personName, amount: value, note: "" });
  }
  function submitOne(event) {
    event.preventDefault();
    if (!name.trim()) { nameRef.current?.focus(); setError("Hãy nhập tên."); return; }
    if (amount === null || !Number.isFinite(amount)) { amountRef.current?.focus(); setError(amount === null ? "Hãy nhập số tiền." : "Số tiền chưa hợp lệ. VD: 500, 500k, 1tr5."); return; }
    let entry;
    try {
      entry = editing ? validateSocialEntry({ ...editing, personName: name, amount }) : entryFor(name, amount);
    } catch (reason) { setError(reason.message); return; }
    const id = editing?.id || crypto.randomUUID();
    const typed = { name: name.trim(), amount };
    // The device cache shows the row at once; the next person must not wait for the network.
    onSave(entry, id, !editing).catch((reason) => setError(`Chưa lưu được ${typed.name} (${formatMoney(typed.amount)}): ${reason.message || "lỗi kết nối"}`));
    if (!editing) setAdded((ids) => [id, ...ids]);
    setEditing(null); setName(""); setAmountText(""); setError(""); setSetupOpen(false);
    nameRef.current?.focus();
  }
  async function submitList(event) {
    event.preventDefault();
    if (!valid.length || saving) return;
    setSaving(true); setError("");
    const items = valid.map((item) => ({ ...item, id: crypto.randomUUID() }));
    const results = await Promise.allSettled(items.map(async (item) => onSave(entryFor(item.name, item.amount), item.id, true)));
    const failed = items.filter((_, index) => results[index].status === "rejected");
    setAdded((ids) => [...items.filter((item) => !failed.includes(item)).map((item) => item.id).reverse(), ...ids]);
    // Only lines that still need attention stay in the box.
    const rest = [...parsed.filter((item) => item.error), ...failed];
    setList(rest.map((item) => item.text).join("\n"));
    if (failed.length) setError(`${failed.length} dòng chưa lưu được, đã giữ lại bên dưới.`);
    else if (!rest.length) setMode("one");
    setSaving(false); setSetupOpen(false);
  }
  async function remove(row) {
    if (!await confirm({ title: "Xóa khoản này?", message: `${row.personName} · ${formatMoney(row.amount)}`, confirmLabel: "Xóa", destructive: true })) return;
    try { await onDelete(row.id); if (editing?.id === row.id) { setEditing(null); setName(""); setAmountText(""); } }
    catch (reason) { setError(reason.message || "Chưa xóa được."); }
  }
  function edit(row) {
    setMode("one"); setEditing(row); setName(row.personName); setAmountText(formatVndAsThousands(row.amount)); setError("");
    amountRef.current?.focus();
  }
  const directionLabel = DIRECTIONS.find((item) => item.id === setup.direction).label;

  return <Modal title="Nhập nhanh" onClose={onClose} busy={saving} error={error} size="lg"
    headerAction={<button type="button" className={`${ghost} !min-h-10 !px-3`} disabled={saving} onClick={() => onDetail({ ...setup, personName: name })}>Nhập đầy đủ</button>}>
    {setupOpen ? <div className="grid gap-3">
      <Segmented label="Chiều gửi" value={setup.direction} onChange={(direction) => choose({ direction })} options={[...DIRECTIONS].reverse().map((item) => ({ value: item.id, label: item.label }))} />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Dịp">
        {OCCASIONS.map((item) => <button key={item.id} type="button" aria-pressed={setup.occasion === item.id} className={`${chip} ${setup.occasion === item.id ? chipOn : ""}`} onClick={() => choose({ occasion: item.id })}>{item.label}</button>)}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <DatePicker label="Ngày ghi nhận" value={setup.date} onChange={(date) => choose({ date })} />
        <SuggestInput label="Nhóm quan hệ" value={setup.group} options={groups} maxLength={80} placeholder="Nhóm (tùy chọn)" onChange={(group) => choose({ group })} />
      </div>
      <p className="text-[13px] text-slate-600 dark:text-slate-300">{setup.direction === "received" ? "Tiền họ gửi chỉ để ghi nhớ, không tính vào thu nhập." : "Tiền mình gửi được tính vào chi tiêu."}</p>
    </div> : <button type="button" className={`${well} flex min-h-12 w-full items-center justify-between gap-3 px-3.5 text-left text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800`} onClick={() => setSetupOpen(true)}>
      <span className="min-w-0 truncate">{directionLabel}, {socialName(setup.occasion).toLowerCase()}, {vnDate(setup.date)}{setup.group ? `, ${setup.group}` : ""}</span>
      <span className="shrink-0 text-emerald-700 dark:text-emerald-400">Đổi</span>
    </button>}

    <div className="mt-4 grid gap-4 border-t border-slate-200 pt-4 dark:border-slate-800">
      <Segmented small label="Cách nhập" value={mode} disabled={saving} onChange={(id) => { setMode(id); setEditing(null); }} options={[{ value: "one", label: "Từng người" }, { value: "list", label: "Dán cả danh sách" }]} />
      {mode === "one" ? <form onSubmit={submitOne} noValidate className="grid gap-2">
        <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-3">
          <Field label="Tên">
            <input ref={nameRef} data-autofocus className={input} maxLength={100} autoComplete="off" autoCapitalize="words" enterKeyHint="next" placeholder="VD: Cô Lan" value={name}
              onChange={(event) => { setName(event.target.value); setError(""); }}
              onKeyDown={(event) => { if (event.key === "Enter" && !event.nativeEvent.isComposing && name.trim() && !amountText.trim()) { event.preventDefault(); amountRef.current?.focus(); } }} /></Field>
          <Field label="Số tiền">
            <input ref={amountRef} className={`${input} tabular-nums`} inputMode="decimal" enterKeyHint="done" maxLength={24} autoComplete="off" placeholder="500" value={amountText}
              onChange={(event) => { setAmountText(event.target.value); setError(""); }} /></Field>
        </div>
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 text-[13px] text-slate-600 dark:text-slate-300" aria-live="polite">
            {amount === null ? "Nhập 500 là 500.000 đ" : Number.isFinite(amount) ? <strong className="text-emerald-700 dark:text-emerald-400">= {formatMoney(amount)}</strong> : <span className="text-rose-600 dark:text-rose-400">Số tiền chưa hợp lệ</span>}
            {twin && <span className="block text-amber-700 dark:text-amber-300">Đã có {twin.personName}, {formatMoney(twin.amount)} cùng ngày</span>}
          </p>
          <div className="flex shrink-0 gap-2">
            {editing && <button type="button" className={ghost} onClick={() => { setEditing(null); setName(""); setAmountText(""); }}>Hủy sửa</button>}
            <button type="submit" className={`${primary} min-w-24`}>{editing ? "Lưu sửa" : "Lưu"}</button>
          </div>
        </div>
      </form> : <form onSubmit={submitList} className="grid gap-3">
        <Field label="Mỗi người một dòng: tên rồi số tiền">
          <textarea className={`${input} leading-6`} rows={6} disabled={saving} placeholder={"Cô Lan 500\nChú Hùng 1tr\nGia đình anh Nam 300k"} value={list} onChange={(event) => { setList(event.target.value); setError(""); }} /></Field>
        {parsed.length > 0 && <ul className={`${well} max-h-44 divide-y divide-slate-200/70 overflow-y-auto px-3.5 text-sm dark:divide-slate-800`}>
          {parsed.map((item, index) => <li key={index} className="flex justify-between gap-3 py-2">
            {item.error ? <span className="min-w-0 break-words text-rose-600 dark:text-rose-400">Chưa đọc được: {item.text}</span>
              : <><span className="min-w-0 truncate">{item.name}</span><strong className="shrink-0 tabular-nums">{formatMoney(item.amount)}</strong></>}
          </li>)}
        </ul>}
        <button type="submit" className={`${primary} w-full`} disabled={!valid.length || saving}>{saving ? "Đang lưu…" : valid.length ? `Lưu ${valid.length} khoản, ${formatMoney(valid.reduce((sum, item) => sum + item.amount, 0))}` : "Lưu danh sách"}</button>
      </form>}
    </div>

    {done.length > 0 && <section className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
      <p className="flex justify-between gap-3 text-base font-bold" role="status"><span>Vừa nhập {done.length} khoản</span><span className="tabular-nums">{formatMoney(total)}</span></p>
      <p className={`text-xs ${muted}`}>Đã tự lưu. Bấm vào một dòng để sửa.</p>
      <ul className="mt-1 divide-y divide-slate-100 dark:divide-slate-800">
        {done.map((row) => <li key={row.id} className="flex items-center gap-1 text-sm">
          <button type="button" className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-3 rounded-lg text-left hover:text-emerald-700 dark:hover:text-emerald-400" aria-label={`Sửa ${row.personName}`} onClick={() => edit(row)}>
            <span className={`min-w-0 truncate ${editing?.id === row.id ? "font-bold text-emerald-700 dark:text-emerald-400" : ""}`}>{row.personName}</span><strong className="shrink-0 tabular-nums">{formatMoney(row.amount)}</strong></button>
          <button type="button" className={`${iconButton} -mr-2 hover:!text-rose-600`} aria-label={`Xóa ${row.personName}`} onClick={() => remove(row)}><NavIcon name="trash" size={18} /></button>
        </li>)}
      </ul>
    </section>}
  </Modal>;
}
