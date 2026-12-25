import { useEffect, useMemo, useRef, useState } from "react";
import SmartSelect from "../components/common/SmartSelect";
import MobileFilters from "../components/common/MobileFilters";
import { aggregatePeople, OCCASIONS } from "../utils/social";
import { filterSocialPeople } from "../utils/socialView";
import { formatMoney } from "../utils/money";
import FinanceCards from "../components/finance/FinanceCards";
import SearchInput from "../components/common/SearchInput";
import { panel, muted } from "../components/finance/ui";
import SocialEntryModal from "../components/social/SocialEntryModal";
import SocialQuickEntry from "../components/social/SocialQuickEntry";
import SocialHistoryDialog from "../components/social/SocialHistoryDialog";
import SocialPeopleTable from "../components/social/SocialPeopleTable";
import useIncrementalList from "../components/common/useIncrementalList";
import LoadMoreButton from "../components/common/LoadMoreButton";

const sum = (rows, direction) => rows.filter((row) => row.direction === direction).reduce((total, row) => total + row.amount, 0);

export default function SocialLedgerPage({ store, addSignal = 0 }) {
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [occasionFilter, setOccasionFilter] = useState("");
  const [entryModal, setEntryModal] = useState(null);
  const [quickEntry, setQuickEntry] = useState(false);
  const [selected, setSelected] = useState(null);
  const previousAddSignal = useRef(addSignal);
  useEffect(() => {
    if (addSignal !== previousAddSignal.current) setQuickEntry(true);
    previousAddSignal.current = addSignal;
  }, [addSignal]);

  const people = useMemo(() => aggregatePeople(store.rows), [store.rows]);
  const groups = useMemo(() => [...new Set(store.rows.map((entry) => entry.group || "Chưa phân nhóm"))].sort((a, b) => a.localeCompare(b, "vi")), [store.rows]);
  const filtered = useMemo(
    () => filterSocialPeople(people, { search, group: groupFilter, occasion: occasionFilter }),
    [people, search, groupFilter, occasionFilter],
  );
  const paging = useIncrementalList(filtered, [search,groupFilter,occasionFilter], 10, 5);
  const visibleEntries = filtered.flatMap((person) => person.entries.filter((entry) => !occasionFilter || entry.occasion === occasionFilter));
  const activePerson = people.find((person) => person.key === selected);

  async function saveEntry(data, id, isNew = false) {
    if (store.loading || store.error) throw new Error(store.error || "Dữ liệu chưa tải xong.");
    const original = id && !isNew ? store.rows.find((row) => row.id === id) : null;
    if (id && !isNew && !original) throw new Error("Khoản ghi đã bị xóa.");
    await store.save(id || crypto.randomUUID(), { ...data, createdAt: original?.createdAt || Date.now(), updatedAt: Date.now() });
  }

  async function removeEntry(id) {
    if (store.loading || store.error) throw new Error(store.error || "Dữ liệu chưa tải xong.");
    await store.remove(id);
  }

  return (
    <div className="grid min-w-0 max-w-full gap-3 sm:gap-6">
      {store.error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950 dark:text-rose-300">{store.error}</p>}
      <FinanceCards columns={3} items={[
        { label: "Mình đã gửi", value: sum(store.rows, "given"), color: "amber", hint: "Đã tính vào chi" },
        { label: "Họ đã gửi", value: sum(store.rows, "received"), color: "green", hint: "Không tính vào thu nhập" },
        { label: "Số người", value: `${people.length} người`, wide: true },
      ]} />
      <section className={panel}>
        <div className="mb-3 grid min-w-0 gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_12rem_12rem]">
          <SearchInput aria-label="Tìm người" value={search} onChange={setSearch} placeholder="Tìm tên người" className="sm:col-span-2 lg:col-span-1" />
          <MobileFilters active={Boolean(groupFilter) + Boolean(occasionFilter)} onReset={() => { setGroupFilter(""); setOccasionFilter(""); }}>
            <SmartSelect label="Nhóm quan hệ" value={groupFilter} onChange={setGroupFilter} options={[{ value: "", label: "Tất cả nhóm" }, ...groups.map((group) => ({ value: group, label: group }))]} />
            <SmartSelect label="Dịp" value={occasionFilter} onChange={setOccasionFilter} options={[{ value: "", label: "Tất cả dịp" }, ...OCCASIONS.map((occasion) => ({ value: occasion.id, label: occasion.label }))]} />
          </MobileFilters>
        </div>
        <p className={`mb-3 ${muted}`}>{filtered.length} người, {visibleEntries.length} khoản{search || groupFilter || occasionFilter ? `. Họ gửi ${formatMoney(sum(visibleEntries, "received"))}, mình gửi ${formatMoney(sum(visibleEntries, "given"))}` : ""}</p>
        {store.loading ? <p className={muted}>Đang tải sổ mừng…</p> :
          <>
            <SocialPeopleTable people={paging.visible} occasion={occasionFilter} onSelect={setSelected} />
            <LoadMoreButton remaining={paging.remaining} batch={10} onClick={paging.loadMore} noun="người" />
          </>}
      </section>

      {activePerson && !entryModal && (
        <SocialHistoryDialog
          person={activePerson}
          onClose={() => setSelected(null)}
          onAdd={() => { setEntryModal({ seed: { personName: activePerson.name, group: activePerson.group } }); setSelected(null); }}
          onEdit={(entry) => { setEntryModal({ entry }); setSelected(null); }}
          onDelete={removeEntry}
        />
      )}
      {quickEntry && (
        <SocialQuickEntry rows={store.rows} people={people} groups={groups} onSave={saveEntry} onDelete={removeEntry}
          onDetail={(seed) => { setQuickEntry(false); setEntryModal({ seed }); }} onClose={() => setQuickEntry(false)} />
      )}
      {entryModal && (
        <SocialEntryModal
          entry={entryModal.entry}
          seed={entryModal.seed}
          groups={groups}
          people={people}
          onSave={saveEntry}
          onClose={() => setEntryModal(null)}
        />
      )}
    </div>
  );
}
