import { useState } from "react";
import SmartSelect from "../common/SmartSelect";
import Modal from "../common/Modal";
import { Field } from "../common/Field";
import { ghost, input, primary } from "../finance/ui";

export default function CategoryEditorDialog({ item, type, groups, onSave, onClose }) {
  const [name, setName] = useState(item?.name || "");
  const [icon, setIcon] = useState(item?.icon || (type === "income" ? "💵" : "•"));
  const [groupId, setGroupId] = useState(item?.groupId || (type === "income" ? "income" : groups[0]?.id || ""));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (!name.trim() || !groupId) { setError("Hãy nhập tên và chọn nhóm."); return; }
    setBusy(true); setError("");
    try { await onSave({ name: name.trim(), icon: icon.trim() || "•", groupId }); onClose(); }
    catch (reason) { setError(reason?.message || "Không lưu được danh mục."); }
    finally { setBusy(false); }
  }
  return <Modal title={item ? "Sửa danh mục" : `Thêm danh mục ${type === "income" ? "thu" : "chi"}`} onClose={onClose} busy={busy} onSubmit={submit} error={error} size="sm"
    footer={<><button type="button" className={ghost} disabled={busy} onClick={onClose}>Hủy</button>
      <button type="submit" disabled={busy || !name.trim() || !groupId} className={primary}>{busy ? "Đang lưu…" : "Lưu danh mục"}</button></>}>
    <fieldset disabled={busy} className="grid min-w-0 gap-4">
      <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3">
        <Field label="Biểu tượng"><input aria-label="Biểu tượng danh mục" maxLength={8} value={icon} onChange={(event) => setIcon(event.target.value)} className={`${input} text-center !text-xl`} /></Field>
        <Field label="Tên danh mục"><input data-autofocus required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="VD: Ăn uống" className={input} /></Field>
      </div>
      {type === "expense" && <Field group label="Nhóm chi tiêu"><SmartSelect label="Nhóm chi tiêu của danh mục" value={groupId} onChange={setGroupId}
        options={groups.map((group) => ({ value: group.id, label: group.name }))} /></Field>}
    </fieldset>
  </Modal>;
}
