import { useState } from "react";
import SmartSelect from "../common/SmartSelect";
import DatePicker from "../common/DatePicker";
import SuggestInput from "../common/SuggestInput";
import { localDate } from "../../utils/finance";
import { parseSocialThousands, toSocialThousands } from "../../utils/socialMoney";
import { OCCASIONS, DIRECTIONS, validateSocialEntry } from "../../utils/social";
import Modal from "../common/Modal";
import Segmented from "../common/Segmented";
import { Field, MoneyField } from "../common/Field";
import { ghost, input, primary } from "../finance/ui";

export default function SocialEntryModal({ entry, seed, groups, people, onSave, onClose }) {
  const [draft, setDraft] = useState(() => ({ personName: "", group: "", direction: "given", occasion: "wedding", amount: "", date: localDate(), note: "", ...seed, ...entry }));
  const [amountText, setAmountText] = useState(() => entry ? toSocialThousands(entry.amount) : "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const amount = parseSocialThousands(amountText);
  function change(key, value) { setDraft((old)=>({ ...old, [key]: value })); setError(""); }
  async function submit(event) {
    event.preventDefault(); if (saving) return;
    setSaving(true); setError("");
    try {
      if (!Number.isSafeInteger(amount)) throw new Error("Hãy nhập số tiền theo nghìn đồng. VD: 2000 = 2.000.000 đ.");
      await onSave(validateSocialEntry({ ...draft, amount }), entry?.id);
      onClose();
    } catch (e) { setError(e.message || "Không lưu được khoản thăm hỏi."); }
    finally { setSaving(false); }
  }
  const personNames = [...new Set(people.map((p) => p.name))];
  return <Modal title={entry ? "Sửa khoản ghi nhận" : "Ghi nhận mừng, thăm hỏi"} onClose={onClose} busy={saving} onSubmit={submit} error={error} size="lg"
    footer={<><button type="button" disabled={saving} onClick={onClose} className={ghost}>Hủy</button><button type="submit" disabled={saving} className={primary}>{saving ? "Đang lưu…" : "Lưu khoản ghi nhận"}</button></>}>
    <fieldset disabled={saving} className="grid min-w-0 gap-4">
      <Segmented label="Chiều gửi" value={draft.direction} onChange={(value) => change("direction", value)} options={DIRECTIONS.map((item) => ({ value: item.id, label: item.label }))} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tên người, gia đình">
          <SuggestInput label="Tên người" value={draft.personName} placeholder="VD: Chí Công" maxLength={100} options={personNames}
            onChange={(name) => change("personName", name)} onChoose={(name) => { const person = people.find((p) => p.name === name); setDraft((p) => ({ ...p, personName: name, group: person?.group || p.group })); }} />
        </Field>
        <Field label="Nhóm quan hệ">
          <SuggestInput label="Nhóm quan hệ" maxLength={80} value={draft.group} onChange={(g) => change("group", g)} options={groups} placeholder="VD: Cấp 2, Đồng nghiệp" />
        </Field>
      </div>
      <MoneyField label="Số tiền" required large value={amountText} onChange={(value) => { setAmountText(value); setError(""); }} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field group label="Dịp"><SmartSelect label="Dịp / loại khoản" value={draft.occasion} onChange={(v) => change("occasion", v)} options={OCCASIONS.map((o) => ({ value: o.id, label: o.label }))} /></Field>
        <Field group label="Ngày"><DatePicker label="Ngày ghi nhận" value={draft.date} onChange={(v) => change("date", v)} disabled={saving} /></Field>
      </div>
      <Field label="Ghi chú" note="(tùy chọn)">
        <textarea className={input} rows={2} maxLength={500} value={draft.note} onChange={(e) => change("note", e.target.value)} placeholder="Địa điểm, tên vợ hoặc chồng" />
      </Field>
    </fieldset>
  </Modal>;
}
