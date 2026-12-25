import { useState } from "react";
import { useConfirm } from "../common/ConfirmProvider";
import Modal from "../common/Modal";
import NavIcon from "../finance/NavIcon";
import { button, ghost, iconButton, input, primary } from "../finance/ui";

const makeId = () => `group_custom_${crypto.randomUUID().replace(/-/g, "").slice(0, 18)}`;
export default function GroupManagerDialog({ groups, expense, onSave, onClose }) {
  const confirm = useConfirm();
  const [draft, setDraft] = useState(() => groups.map((g) => ({ ...g })));
  const [newName, setNewName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  function addGroup() {
    const name = newName.trim();
    if (!name) return;
    setDraft((prev) => [...prev, { id: makeId(), name }]);
    setNewName(""); setError("");
  }
  async function removeGroup(id) {
    const children = expense.filter((item) => item.groupId === id);
    if (children.length) { setError(`Nhóm này có ${children.length} danh mục. Hãy chuyển hoặc xóa danh mục trước.`); return; }
    if (!await confirm({ title: "Xóa nhóm chi tiêu?", message: "Xóa nhóm trống này?", confirmLabel: "Xóa nhóm", destructive: true })) return;
    setDraft((prev) => prev.filter((item) => item.id !== id)); setError("");
  }
  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError("");
    try { await onSave(draft); onClose(); }
    catch (reason) { setError(reason?.message || "Không lưu được nhóm."); }
    finally { setBusy(false); }
  }
  return <Modal title="Nhóm chi tiêu" description="Nhóm đang có danh mục thì không xóa được." onClose={onClose} busy={busy} onSubmit={submit} error={error}
    footer={<><button type="button" className={ghost} disabled={busy} onClick={onClose}>Hủy</button>
      <button type="submit" className={primary} disabled={busy}>{busy ? "Đang lưu…" : "Lưu nhóm"}</button></>}>
    <fieldset disabled={busy} className="grid min-w-0 gap-2">
      {draft.map((group) => <div key={group.id} className="flex items-center gap-1">
        <input aria-label={`Tên nhóm ${group.name}`} maxLength={80} value={group.name} className={input}
          onChange={(event) => setDraft((old) => old.map((x) => x.id === group.id ? { ...x, name: event.target.value } : x))} />
        <button type="button" className={`${iconButton} !size-11 hover:!text-rose-600`} aria-label={`Xóa nhóm ${group.name}`} onClick={() => removeGroup(group.id)}><NavIcon name="trash" size={18} /></button>
      </div>)}
      <div className="mt-2 flex gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
        <input aria-label="Tên nhóm mới" maxLength={80} placeholder="Tên nhóm mới" value={newName} className={input} onChange={(event) => setNewName(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addGroup(); } }} />
        <button type="button" onClick={addGroup} disabled={!newName.trim()} className={`${button} shrink-0`}>Thêm nhóm</button>
      </div>
    </fieldset>
  </Modal>;
}
