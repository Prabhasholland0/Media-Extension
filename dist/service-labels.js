// Date-scoped display names preserve service IDs, availability and assignments.
export function serviceLabel(id, name, date) {
 if (date >= '2026-12-11' && date <= '2026-12-21') {
  if (id === 'first') return 'Drama';
  if (id === 'second') return 'Worship';
 }
 return name;
}
