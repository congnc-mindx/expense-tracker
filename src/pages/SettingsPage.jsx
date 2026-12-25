import { useState } from "react";
import { localDate } from "../utils/finance";
import Segmented from "../components/common/Segmented";
import CategoryManager from "../components/settings/CategoryManager";
import MindxIncomePanel from "../components/settings/MindxIncomePanel";
import DataBackupPanel from "../components/settings/DataBackupPanel";

const sections = [
  { id: "categories", label: "Danh mục" },
  { id: "backup", label: "Sao lưu" },
  { id: "integrations", label: "Kết nối mindX" },
];

export default function SettingsPage({ user, categoryConfig, onSaveCategories, usedCategoryIds = [], mindx, transactions = [] }) {
  const [section, setSection] = useState("categories");
  const active = sections.find((item) => item.id === section);
  return (
    <div className="grid min-w-0 gap-5">
      <Segmented tabs label="Các mục cài đặt" value={section} onChange={setSection} className="w-full sm:w-[34rem]"
        options={sections.filter((item) => item.id !== "integrations" || mindx).map((item) => ({ value: item.id, label: item.label }))} />
      <div role="region" aria-label={active?.label} className="min-w-0">
        {section === "categories" && <CategoryManager key={user.uid} initial={categoryConfig} onSave={onSaveCategories} usedCategoryIds={usedCategoryIds} />}
        {section === "backup" && <DataBackupPanel user={user} mindx={mindx} />}
        {section === "integrations" && mindx && <MindxIncomePanel connectionOnly mindx={mindx} uid={user.uid} period={localDate().slice(0, 7)} transactions={transactions} />}
      </div>
    </div>
  );
}
