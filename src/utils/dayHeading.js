const WEEKDAYS = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];
const shift = (iso, days) => { const [y, m, d] = iso.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10); };

/** "Hôm nay", "Hôm qua", else "Thứ hai, 21/12"; the year only appears when it is not this year. */
export function dayHeading(date, today) {
  if (!date) return "Chưa có ngày";
  const [y, m, d] = date.split("-");
  const short = `${d}/${m}${y === today.slice(0, 4) ? "" : `/${y}`}`;
  if (date === today) return `Hôm nay, ${short}`;
  if (date === shift(today, -1)) return `Hôm qua, ${short}`;
  if (date === shift(today, 1)) return `Ngày mai, ${short}`;
  return `${WEEKDAYS[new Date(Date.UTC(Number(y), Number(m) - 1, Number(d))).getUTCDay()]}, ${short}`;
}
