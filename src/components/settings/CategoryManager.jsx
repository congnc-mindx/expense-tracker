import useIncrementalList from "../common/useIncrementalList";
import LoadMoreButton from "../common/LoadMoreButton";
import { useEffect, useMemo, useState } from "react";
import MobileFilters from "../common/MobileFilters";
import SmartSelect from "../common/SmartSelect";
import CategoryEditorDialog from "./CategoryEditorDialog";
import GroupManagerDialog from "./GroupManagerDialog";
import SearchInput from "../common/SearchInput";
import Segmented from "../common/Segmented";
import NavIcon from "../finance/NavIcon";
import { button, ghost, heading, iconButton, muted, panel, primary } from "../finance/ui";
import { validateCategoryConfig } from "../../utils/categoryConfig";
import { normalize } from "../../utils/finance";
import { useConfirm } from "../common/ConfirmProvider";

const makeId = (type) => `${type}_custom_${crypto.randomUUID().replace(/-/g, "").slice(0, 18)}`;

export default function CategoryManager({ initial, onSave, usedCategoryIds = [] }) {
  const confirm = useConfirm();
  const [config, setConfig] = useState(() => structuredClone(initial));
  const [type, setType] = useState("expense");
  const [query, setQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState("all");
  const [showHidden, setShowHidden] = useState(false);
  const [editor, setEditor] = useState(null);
  const [groupsOpen, setGroupsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Listen to Firebase snapshots without resetting filters, search, or the active tab.
  useEffect(() => { setConfig(structuredClone(initial)); }, [initial]);

  const items = useMemo(() => (config[type] || []).filter((cat) => {
    if (type === "income" && cat.locked) return false; // unused since gifts received stopped counting as income
    if (!showHidden && cat.hidden) return false;
    if (type === "expense" && groupFilter !== "all" && cat.groupId !== groupFilter) return false;
    const groupName = config.groups.find((group) => group.id === cat.groupId)?.name || "";
    return normalize(`${cat.name} ${groupName}`).includes(normalize(query));
  }), [config, type, query, groupFilter, showHidden]);
  const paging = useIncrementalList(items, [type, query, groupFilter, showHidden], 10);
  const orderedGroups = type === "expense"
    ? config.groups.filter((group) => paging.visible.some((cat) => cat.groupId === group.id))
    : [{ id: "income", name: "Nguồn thu" }];
  const countActive = config[type].filter((cat) => !cat.hidden && !(type === "income" && cat.locked)).length;
  const countHidden = config[type].filter((cat) => cat.hidden).length;

  async function persist(next, success = "Đã lưu thay đổi danh mục.") {
    if (saving) return;
    const clean = validateCategoryConfig(next);
    setSaving(true); setError(""); setMessage("");
    try {
      await onSave(clean);
      setConfig(clean);
      setMessage(success);
    } catch (reason) {
      setError(reason?.message || "Không thể cập nhật danh mục.");
      throw reason;
    } finally { setSaving(false); }
  }

  async function saveCategory(fields) {
    const next = structuredClone(config);
    const existing = editor?.id ? next[type].find((cat) => cat.id === editor.id) : null;
    if (editor?.id && !existing) throw new Error("Không tìm thấy danh mục để sửa.");
    const duplicate = next[type].some((cat) => cat.id !== editor?.id && cat.groupId === (type === "income" ? "income" : fields.groupId)
      && normalize(cat.name) === normalize(fields.name));
    if (duplicate) throw new Error("Tên danh mục đã có trong nhóm này.");
    if (existing) Object.assign(existing, fields);
    else next[type].push({ id: makeId(type), type, name: fields.name, icon: fields.icon,
      groupId: type === "income" ? "income" : fields.groupId, hidden: false });
    await persist(next, existing ? "Đã cập nhật danh mục." : "Đã tạo danh mục mới.");
  }

  async function toggleCategory(cat) {
    if (saving || cat.locked) return;
    const next = structuredClone(config);
    const item = next[type].find((x) => x.id === cat.id);
    if (!item) return;
    item.hidden = !item.hidden;
    try { await persist(next, item.hidden ? "Đã ẩn danh mục khỏi form giao dịch mới." : "Đã hiện danh mục."); }
    catch { /* persist already displays the error */ }
  }

  async function removeCategory(cat) {
    if (saving || cat.locked) return;
    const id = cat.id;
    if (usedCategoryIds.includes(id)) {
      setError(`Danh mục “${cat.name}” đã được sử dụng trong giao dịch hoặc ngân sách. Hãy Ẩn để bảo vệ dữ liệu cũ.`);
      return;
    }
    if (!await confirm({ title: "Xóa danh mục?", message: `Xóa danh mục “${cat.name}”? Không thể hoàn tác.`, confirmLabel: "Xóa danh mục", destructive: true })) return;
    const next = structuredClone(config);
    next[type] = next[type].filter((item) => item.id !== id);
    try { await persist(next, "Đã xóa danh mục chưa sử dụng."); }
    catch { /* persist already displays the error */ }
  }

  async function saveGroups(groups) {
    const next = { ...structuredClone(config), groups };
    // validateCategoryConfig also prevents deleting a group used by a category.
    await persist(next, "Đã cập nhật các nhóm chi tiêu.");
  }

  function CategoryRow({ cat }) {
    return <div className={`flex min-w-0 items-center gap-2.5 rounded-xl px-2 py-2.5 sm:flex-wrap sm:gap-3 sm:px-3 sm:py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 ${cat.hidden ? "opacity-65" : ""}`}>
      <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-slate-50 text-lg dark:bg-slate-800">{cat.icon || "•"}</span>
      <div className="min-w-0 flex-1 sm:flex-[1_1_130px]">
        <p className="truncate text-sm font-bold" title={cat.name}>{cat.name}</p>
        <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">{cat.locked ? "Hệ thống tự ghi" : cat.hidden ? "Đang ẩn" : usedCategoryIds.includes(cat.id) ? "Đang dùng" : "Chưa dùng"}</p>
      </div>
      <div className="-mr-1 ml-auto flex shrink-0 items-center">
        {cat.locked ? <span className="pr-2 text-xs text-slate-500 dark:text-slate-400">Được bảo vệ</span> : <>
          <button type="button" className={iconButton} disabled={saving} title="Sửa" aria-label={`Sửa ${cat.name}`} onClick={() => setEditor({ id: cat.id })}><NavIcon name="edit" size={18} /></button>
          <button type="button" className={`${ghost} !min-h-10 !px-3`} disabled={saving} onClick={() => toggleCategory(cat)}>{cat.hidden ? "Hiện" : "Ẩn"}</button>
          {!usedCategoryIds.includes(cat.id) && <button type="button" className={`${iconButton} hover:!text-rose-600`} disabled={saving} title="Xóa danh mục chưa dùng" aria-label={`Xóa ${cat.name}`} onClick={() => removeCategory(cat)}><NavIcon name="trash" size={18} /></button>}
        </>}
      </div>
    </div>;
  }

  return <section className={panel} aria-busy={saving}>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className={heading}>Danh mục</h2>
        <p className={muted}>Mỗi thay đổi được lưu ngay.</p></div>
      <div className="flex flex-wrap gap-2">
        {type === "expense" && <button type="button" className={button} disabled={saving} onClick={() => setGroupsOpen(true)}>Quản lý nhóm</button>}
        <button type="button" className={primary} disabled={saving} onClick={() => setEditor({ id: null })}>Thêm danh mục</button>
      </div>
    </div>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <Segmented small label="Loại danh mục" value={type} onChange={(id) => { setType(id); setGroupFilter("all"); }} className="w-60" options={[{ value: "expense", label: "Chi tiêu" }, { value: "income", label: "Thu nhập" }]} />
      <span className="text-[13px] text-slate-600 dark:text-slate-300">{countActive} đang hiện{countHidden > 0 ? `, ${countHidden} đã ẩn` : ""}</span>
    </div>
    <div className="mt-4 grid gap-2 sm:gap-3 sm:grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_220px_auto] lg:items-end">
      <SearchInput aria-label="Tìm danh mục" value={query} onChange={setQuery} placeholder="Tìm danh mục" />
      <MobileFilters active={(groupFilter !== "all") + Boolean(showHidden)} onReset={() => { setGroupFilter("all"); setShowHidden(false); }}>
      {type === "expense" && <div className="min-w-0">
        <SmartSelect label="Lọc theo nhóm chi tiêu" value={groupFilter} onChange={setGroupFilter}
          options={[{ value: "all", label: "Tất cả nhóm" }, ...config.groups.map((g) => ({ value: g.id, label: g.name }))]} />
      </div>}
      <label className="flex min-h-11 cursor-pointer items-center gap-2 whitespace-nowrap text-sm font-semibold text-slate-600 dark:text-slate-300">
        <input type="checkbox" checked={showHidden} onChange={(event) => setShowHidden(event.target.checked)}/> Hiện danh mục ẩn
      </label>
      </MobileFilters>
    </div>
    {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950 dark:text-rose-300">{error}</p>}
    {message && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">{message}</p>}
    <div className="mt-5 grid gap-4">
      {orderedGroups.length ? orderedGroups.map((group) => <div key={group.id} className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between bg-slate-50 px-4 py-3 dark:bg-slate-950/40">
          <h3 className="text-sm font-bold">{group.name}</h3><span className="text-xs text-slate-500 dark:text-slate-400">{items.filter((cat) => cat.groupId === group.id).length} danh mục</span>
        </div>
        <div className="divide-y divide-slate-100 px-1 dark:divide-slate-800">
          {paging.visible.filter((cat) => cat.groupId === group.id).map((cat) => <CategoryRow key={cat.id} cat={cat}/>)}
        </div>
      </div>) : <div className="rounded-2xl border border-dashed border-slate-300 px-5 py-10 text-center dark:border-slate-700">
        <p className="font-semibold">Không có danh mục phù hợp</p><p className={`mt-2 ${muted}`}>Thử tìm tên khác, đổi bộ lọc hoặc bật hiển thị danh mục ẩn.</p>
      </div>}
    </div>
    <LoadMoreButton remaining={paging.remaining} batch={10} onClick={paging.loadMore} noun="danh mục" />
    <p className="mt-5 text-xs leading-5 text-slate-500 dark:text-slate-400">Danh mục đang dùng thì chỉ ẩn được, không xóa được, để giữ lịch sử giao dịch.</p>

    {editor && <CategoryEditorDialog key={`${type}:${editor.id || "new"}`} item={editor.id ? config[type].find((cat) => cat.id === editor.id) : null}
      type={type} groups={config.groups} onSave={saveCategory} onClose={() => setEditor(null)}/>} 
    {groupsOpen && <GroupManagerDialog groups={config.groups} expense={config.expense} onSave={saveGroups} onClose={() => setGroupsOpen(false)} />}
  </section>;
}
