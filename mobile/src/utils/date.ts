// 2026-11-06 10:00 → "06/11/2026 - 10:00"
export function formaterDateHeure(date: Date | string) {
  const d = new Date(date);
  const heure = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  return `${d.toLocaleDateString("fr-FR")} - ${heure}`;
}
