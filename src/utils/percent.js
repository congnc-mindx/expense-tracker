/** Rounded share that never claims "100%" while money is still missing, nor "0%" once started. */
export function sharePercent(part, total) {
  if (!(total > 0) || !(part > 0)) return 0;
  const rounded = Math.round((part / total) * 100);
  return part < total ? Math.min(99, Math.max(1, rounded)) : rounded;
}
