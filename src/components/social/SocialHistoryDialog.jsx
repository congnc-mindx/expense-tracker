import useIncrementalList from "../common/useIncrementalList";
import LoadMoreButton from "../common/LoadMoreButton";
import { useState } from "react";
import { socialName } from "../../utils/social";
import { formatMoney } from "../../utils/money";
import Modal from "../common/Modal";
import { useConfirm } from "../common/ConfirmProvider";
import NavIcon from "../finance/NavIcon";
import { iconButton, primary, well } from "../finance/ui";

/** One place for inspecting, editing and deleting recorded events of a person. */
export default function SocialHistoryDialog({ person, onClose, onAdd, onEdit, onDelete }) {
  const confirm = useConfirm();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const entries = [...person.entries].sort((a, b) =>
    b.date.localeCompare(a.date) || Number(b.createdAt || 0) - Number(a.createdAt || 0),
  );

  const paging = useIncrementalList(entries, [person.key], 10);
  async function confirmDelete(entry) {
    if (deleting || !await confirm({ title: "Xóa khoản này?", message: `${socialName(entry.occasion)}, ${formatMoney(entry.amount)}. ${entry.direction === "given" ? "Khoản này cũng rời khỏi tổng chi." : "Khoản này chỉ bị xóa khỏi sổ."}`, confirmLabel: "Xóa khoản", destructive: true })) return;
    setDeleting(true);
    setError("");
    try {
      await onDelete(entry.id);
    } catch (reason) {
      setError(reason.message || "Chưa xóa được khoản ghi nhận.");
    } finally {
      setDeleting(false);
    }
  }

  return <Modal title={person.name} description={`${person.group}, ${entries.length} lần ghi nhận`} onClose={onClose} busy={deleting} error={error} size="lg"
    footer={<button type="button" className={primary} disabled={deleting} onClick={onAdd}><NavIcon name="plus" size={18} />Thêm lần mới</button>}>
    <div className={`${well} grid grid-cols-2 divide-x divide-slate-200 dark:divide-slate-800`}>
      {[["Mình gửi", person.given, "text-amber-700 dark:text-amber-400"], ["Họ gửi", person.received, "text-emerald-700 dark:text-emerald-400"]].map(([label, value, tone]) => <div key={label} className="min-w-0 px-4 py-3">
        <p className="text-[13px] text-slate-600 dark:text-slate-300">{label}</p>
        <p className={`mt-0.5 break-words text-lg font-bold tabular-nums ${tone}`}>{formatMoney(value)}</p></div>)}
    </div>
    <div className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
      {paging.visible.map((entry) => <article key={entry.id} className="flex items-center gap-1 py-2">
        <button type="button" className="-mx-2 flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-emerald-600 dark:hover:bg-slate-800/60" disabled={deleting} onClick={() => onEdit(entry)}
          aria-label={`Sửa ${socialName(entry.occasion)} ${formatMoney(entry.amount)}`}>
          <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{socialName(entry.occasion)}</span>
            <span className="block break-words text-xs text-slate-500 dark:text-slate-400">{entry.date.split("-").reverse().join("/")}{entry.note ? `, ${entry.note}` : ""}</span></span>
          <span className="shrink-0 text-right"><span className="block text-sm font-bold tabular-nums">{formatMoney(entry.amount)}</span>
            <span className={`block text-xs font-semibold ${entry.direction === "given" ? "text-amber-700 dark:text-amber-400" : "text-emerald-700 dark:text-emerald-400"}`}>{entry.direction === "given" ? "Mình gửi" : "Họ gửi"}</span></span>
        </button>
        <button type="button" className={`${iconButton} ml-1 hover:!text-rose-600 dark:hover:!text-rose-400`} title="Xóa" aria-label={`Xóa ${socialName(entry.occasion)} ${formatMoney(entry.amount)}`} disabled={deleting} onClick={() => confirmDelete(entry)}><NavIcon name="trash" size={18} /></button>
      </article>)}
    </div>
    <LoadMoreButton remaining={paging.remaining} batch={10} onClick={paging.loadMore} noun="khoản" />
  </Modal>;
}
