export function getMood(spent, allowance) {
  if (!spent || allowance <= 0) return 'NONE';
  const r = spent / allowance;
  return r <= 0.5
    ? 'SAVING'
    : r <= 1
      ? 'SAFE'
      : r <= 1.3
        ? 'WARN'
        : r <= 1.8
          ? 'CRITICAL'
          : 'BROKE';
}
export function getScore(spent, budget, elapsedDays, periodDays) {
  if (!budget || !elapsedDays) return null;
  const pace = spent / budget / (elapsedDays / periodDays);
  const value = Math.round(Math.max(0, Math.min(10, 10 * (1 - Math.max(0, pace - 0.7) / 0.9))));
  return {
    value,
    label: value >= 8 ? 'Hebat' : value >= 5 ? 'Lumayan' : value >= 3 ? 'Hati-hati' : 'Darurat',
  };
}
