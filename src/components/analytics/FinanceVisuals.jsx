import { useEffect, useId, useState } from "react";
import { panel, muted } from "../finance/ui";
import { formatMoney } from "../../utils/money";

const palettes = ["#10a572", "#eaa52e", "#7387da", "#e47877", "#23a6b4", "#b387ce", "#9aab5d", "#718096"];
export function IncomeExpenseBars({ title, subtitle, rows, compact = false }) {
  const max = Math.max(1, ...rows.flatMap((r) => [r.income, r.expense]));
  return <section className={panel} aria-label={title}>
    <div className="flex flex-wrap items-start justify-between gap-2"><div>
      <h2 className="text-base font-extrabold sm:text-lg">{title}</h2>
      {subtitle && <p className={`mt-1 ${muted}`}>{subtitle}</p>}
    </div>
      <div className="flex gap-3 text-xs font-semibold"><span className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-emerald-500" />Thu</span><span className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-rose-500" />Chi</span></div>
    </div>
    <div className={`mt-5 grid min-w-0 items-end ${compact ? "h-44" : "h-52"} gap-1 border-b border-slate-200 dark:border-slate-700`} style={{ gridTemplateColumns: `repeat(${rows.length},minmax(0,1fr))` }}>
      {rows.map((r) => <div key={r.label} className="group flex h-full min-w-0 items-end justify-center gap-0.5 rounded-t-md px-0.5 hover:bg-emerald-500/5 sm:gap-1" title={`${r.label} · Thu ${formatMoney(r.income)} · Chi ${formatMoney(r.expense)}`}>
        <div className="min-w-[2px] max-w-7 flex-1 rounded-t-sm bg-emerald-500" style={{ height: `${r.income ? Math.max(2, 100 * r.income / max) : 0}%` }}/>
        <div className="min-w-[2px] max-w-7 flex-1 rounded-t-sm bg-rose-500" style={{ height: `${r.expense ? Math.max(2, 100 * r.expense / max) : 0}%` }}/>
      </div>)}
    </div>
    <div className="mt-2 grid gap-1" style={{ gridTemplateColumns: `repeat(${rows.length},minmax(0,1fr))` }}>
      {rows.map((r) => <span key={r.label} className="truncate text-center text-[10px] font-semibold text-slate-500 dark:text-slate-400 sm:text-xs">{r.label}</span>)}
    </div>
    <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Cao nhất trên biểu đồ: {formatMoney(max)} · Di chuột vào cột để xem số tiền chính xác.</p>
  </section>;
}

/** Interactive running balance chart. All amounts are original VND; labels alone are abbreviated. */
function compactDong(value) {
  const magnitude = Math.abs(value);
  const sign = value < 0 ? "−" : value > 0 ? "+" : "";
  if (magnitude === 0) return "0";
  const format = (n) => Number(n.toFixed(1)).toLocaleString("vi-VN");
  if (magnitude >= 1e9) return `${sign}${format(magnitude / 1e9)} tỷ`;
  if (magnitude >= 1e6) return `${sign}${format(magnitude / 1e6)} tr`;
  if (magnitude >= 1e3) return `${sign}${format(magnitude / 1e3)} nghìn`;
  return `${sign}${magnitude.toLocaleString("vi-VN")}`;
}

export function CumulativeChart({ title, rows = [] }) {
  const gradientId = useId().replace(/:/g, "");
  const fillId = `balance-area-${gradientId}`;
  const strokeId = `balance-line-${gradientId}`;
  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);
  useEffect(() => { setSelected(null); setHovered(null); }, [rows]);

  const points = [{ balance: 0, label: "Bắt đầu" }, ...rows.map((row, i) => ({
    balance: Number(row.balance) || 0,
    label: row.label || (row.day ? `Ngày ${row.day}` : row.month ? `Tháng ${row.month}` : `Kỳ ${i + 1}`),
  }))];
  const values = points.map((point) => point.balance);
  const low = Math.min(0, ...values);
  const high = Math.max(0, ...values);
  const span = Math.max(1, high - low);
  const min = low - span * 0.12;
  const max = high + span * 0.12;

  const left = 118, right = 798, top = 28, bottom = 240;
  const x = (i) => left + i / Math.max(1, points.length - 1) * (right - left);
  const y = (value) => bottom - (value - min) / (max - min) * (bottom - top);
  const zeroY = y(0);
  const line = points.map((point, i) => `${i ? "L" : "M"}${x(i).toFixed(2)},${y(point.balance).toFixed(2)}`).join(" ");
  const area = `${line} L${right},${zeroY.toFixed(2)} L${left},${zeroY.toFixed(2)} Z`;
  const zeroRatio = Math.max(0, Math.min(100, (zeroY - top) / (bottom - top) * 100));
  const activeIndex = Math.max(0, Math.min(points.length - 1, hovered ?? selected ?? points.length - 1));
  const active = points[activeIndex];
  const delta = activeIndex ? active.balance - points[activeIndex - 1].balance : 0;
  const deltaText = `${delta > 0 ? "+" : ""}${formatMoney(delta)}`;
  const hasValues = values.some((v) => v !== 0);

  function locate(clientX, svgElement) {
    const bounds = svgElement.getBoundingClientRect();
    if (!bounds.width) return;
    const scaledX = (clientX - bounds.left) * (840 / bounds.width);
    const index = Math.round((scaledX - left) / (right - left) * Math.max(1, points.length - 1));
    return Math.max(0, Math.min(points.length - 1, index));
  }

  return <section className={`${panel} overflow-hidden`} aria-label={title}>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-base font-extrabold sm:text-lg">{title}</h2>
        <p className={`mt-1 ${muted}`}>Thu trừ chi cộng dồn theo thời gian.</p>
      </div>
      <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">Đường mốc 0 đ</span>
    </div>

    <div className="mt-4 flex flex-wrap items-end justify-between gap-3 rounded-xl bg-[#f6f9f7] px-4 py-3 dark:bg-slate-950/50">
      <div>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{active.label} · Chênh lệch lũy kế</p>
        <p className={`mt-1 text-xl font-extrabold tabular-nums sm:text-2xl ${active.balance >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>{formatMoney(active.balance)}</p>
      </div>
      <div className="text-left sm:text-right">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Biến động trong kỳ</p>
        <p className={`mt-1 text-base font-bold tabular-nums ${delta >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>{deltaText}</p>
      </div>
    </div>

    {!hasValues ? <div className={`mt-5 rounded-xl border border-dashed border-slate-200 px-4 py-12 text-center dark:border-slate-700 ${muted}`}>Chưa có thu hoặc chi để hiển thị xu hướng lũy kế.</div> : <>
      <svg role="img" aria-label={`${title}. Chọn một điểm trên đường biểu đồ để xem số liệu chính xác.`}
        viewBox="0 0 840 294" preserveAspectRatio="xMidYMid meet" className="mt-4 block w-full cursor-crosshair touch-pan-y select-none"
        onPointerMove={(event) => { if (event.pointerType !== "touch") setHovered(locate(event.clientX, event.currentTarget)); }}
        onPointerLeave={() => setHovered(null)}
        onClick={(event) => setSelected(locate(event.clientX, event.currentTarget))}
      >
        <defs>
          <linearGradient id={strokeId} x1="0" y1={top} x2="0" y2={bottom} gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#119b71"/>
            <stop offset={`${zeroRatio}%`} stopColor="#119b71"/>
            <stop offset={`${Math.min(100,zeroRatio + 0.01)}%`} stopColor="#f06478"/>
            <stop offset="100%" stopColor="#f06478"/>
          </linearGradient>
          <linearGradient id={fillId} x1="0" y1={top} x2="0" y2={bottom} gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#10a572" stopOpacity=".16"/>
            <stop offset={`${zeroRatio}%`} stopColor="#10a572" stopOpacity=".07"/>
            <stop offset={`${Math.min(100,zeroRatio + 0.01)}%`} stopColor="#fb7185" stopOpacity=".07"/>
            <stop offset="100%" stopColor="#fb7185" stopOpacity=".17"/>
          </linearGradient>
        </defs>
        {Array.from({length: 5}, (_, i) => max - (max - min) * i / 4).map((tick, i) => <g key={i}>
          <line x1={left} x2={right} y1={y(tick)} y2={y(tick)} stroke="currentColor" opacity=".10" strokeDasharray="3 6"/>
          <text x={left - 12} y={y(tick) + 4} textAnchor="end" fontSize="12" fill="currentColor" opacity=".55">{compactDong(tick)}</text>
        </g>)}
        <line x1={left} x2={right} y1={zeroY} y2={zeroY} stroke="currentColor" strokeWidth="1.3" strokeDasharray="6 6" opacity=".35"/>
        <path d={area} fill={`url(#${fillId})`}/>
        <path d={line} fill="none" stroke={`url(#${strokeId})`} strokeWidth="3.7" strokeLinecap="round" strokeLinejoin="round"/>
        <line x1={x(activeIndex)} y1={top} x2={x(activeIndex)} y2={bottom} stroke="currentColor" opacity=".25" strokeDasharray="4 5"/>
        <circle cx={x(activeIndex)} cy={y(active.balance)} r="7.5" fill={active.balance >= 0 ? "#10a572" : "#f06478"} stroke="white" strokeWidth="3"/>
        {[0, Math.round((points.length - 1)/2), points.length - 1].filter((n, i, a) => a.indexOf(n)===i).map((index) => <text key={index} x={x(index)} y="277" textAnchor={index===0 ? "start" : index===points.length-1 ? "end" : "middle"} fontSize="12" fill="currentColor" opacity=".62">{points[index].label}</text>)}
      </svg>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        <p className="text-xs text-slate-500 dark:text-slate-400">Di chuột hoặc chạm để xem giá trị từng kỳ.</p>
        <div className="flex items-center gap-2" aria-label="Điều hướng kỳ trên biểu đồ">
          <button type="button" onClick={() => { setHovered(null); setSelected(Math.max(0,activeIndex-1)); }} disabled={activeIndex===0}
            aria-label="Xem kỳ trước" className="grid size-9 place-items-center rounded-lg border border-slate-200 bg-white text-lg font-semibold transition hover:border-emerald-500 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-800">‹</button>
          <span className="min-w-[88px] text-center text-xs font-bold text-slate-700 dark:text-slate-200">{active.label}</span>
          <button type="button" onClick={() => { setHovered(null); setSelected(Math.min(points.length-1,activeIndex+1)); }} disabled={activeIndex===points.length-1}
            aria-label="Xem kỳ tiếp theo" className="grid size-9 place-items-center rounded-lg border border-slate-200 bg-white text-lg font-semibold transition hover:border-emerald-500 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-800">›</button>
        </div>
      </div>
    </>}
  </section>;
}

export function CategoryVisual({ title = "Cơ cấu chi tiêu", categories, getCategoryById, maxShown = 6 }) {
  const total = categories.reduce((sum, cat) => sum + cat.amount, 0);
  const leading = categories.slice(0, maxShown);
  const remaining = categories.slice(maxShown).reduce((sum, cat) => sum + cat.amount, 0);
  const items = [...leading, ...(remaining > 0 ? [{ id: "__rest", amount: remaining, count: 0 }] : [])];
  let cursor = 0;
  const stops = items.map((cat, i) => {
    const end = cursor + cat.amount / (total || 1) * 100;
    const out = `${palettes[i % palettes.length]} ${cursor.toFixed(2)}% ${end.toFixed(2)}%`;
    cursor = end;
    return out;
  });
  return <section className={panel}>
    <h2 className="text-base font-extrabold sm:text-lg">{title}</h2>
    {total <= 0 ? <p className={`mt-5 ${muted}`}>Chưa có chi tiêu thực tế để phân tích.</p> : <div className="mt-5 grid items-center gap-5 sm:grid-cols-[144px_minmax(0,1fr)]">
      <div role="img" aria-label={`Biểu đồ tỷ trọng chi tiêu tổng ${formatMoney(total)}`} className="relative mx-auto grid size-36 place-items-center rounded-full p-4" style={{ background: `conic-gradient(${stops.join(",")})` }}>
        <div className="grid size-full content-center rounded-full bg-white text-center dark:bg-slate-900"><span className="text-xs text-slate-500">Tổng chi</span><span className="mt-1 break-words px-1 text-[10px] font-extrabold leading-4 tabular-nums" title={formatMoney(total)}>{formatMoney(total)}</span></div>
      </div>
      <div className="grid min-w-0 gap-3">{items.map((cat, i) => {
        const percent = Math.round(cat.amount / total * 100);
        const source = cat.id === "__rest" ? null : getCategoryById(cat.id);
        return <div key={cat.id} className="min-w-0">
          <div className="mb-1 flex min-w-0 justify-between gap-3 text-sm"><span className="min-w-0 truncate font-semibold"><span aria-hidden="true" className="mr-1.5" style={{ color: palettes[i % palettes.length] }}>●</span>{source ? `${source.icon || "•"} ${source.name}` : "Nhóm khác"}</span><span className="shrink-0 tabular-nums">{percent}%</span></div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full" style={{ width: `${100 * cat.amount / total}%`, background: palettes[i % palettes.length] }}/></div>
          <p className="mt-0.5 text-right text-xs tabular-nums text-slate-500 dark:text-slate-400">{formatMoney(cat.amount)}</p>
        </div>;
      })}</div>
    </div>}
  </section>;
}

export function InsightStrip({ items }) {
  return <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label="Điểm đáng chú ý">
    {items.map((item) => <div key={item.label} className="rounded-2xl border border-[#dce9df] bg-[#f5faf7] px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{item.label}</p>
      <p className="mt-1 break-words text-base font-extrabold tabular-nums">{item.value}</p>
      {item.note && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{item.note}</p>}
    </div>)}
  </section>;
}
