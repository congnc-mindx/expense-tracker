/** Shape of the page while data loads: nothing jumps when the numbers arrive. */
export default function PageSkeleton({ label = "Đang tải dữ liệu…" }) {
  const block = "zw-skeleton rounded-2xl bg-slate-200/70 dark:bg-slate-900";
  return <div role="status" className="grid gap-3 sm:gap-5"><span className="sr-only">{label}</span>
    <div className={`${block} h-36`} /><div className={`${block} h-72`} /><div className={`${block} h-40`} /></div>;
}
