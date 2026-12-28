/** Optional visit dates preserve the accuracy people actually remember. */
export function validPartialDate(value: string): boolean {
  if (!value) return true;
  if (!/^\d{4}(?:-(?:0[1-9]|1[0-2])(?:-\d{2})?)?$/.test(value)) return false;
  const year = Number(value.slice(0, 4));
  if (year < 1900 || year > new Date().getFullYear() + 1) return false;
  if (value.length === 10) {
    const month = Number(value.slice(5, 7));
    const day = Number(value.slice(8, 10));
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() + 1 !== month || date.getDate() !== day) return false;
  }
  return true;
}

function span(value: string): [string, string] {
  if (value.length === 4) return [`${value}-01-01`, `${value}-12-31`];
  if (value.length === 7) {
    const [year, month] = value.split('-').map(Number);
    const lastDay = new Date(year, month, 0).getDate();
    return [`${value}-01`, `${value}-${String(lastDay).padStart(2, '0')}`];
  }
  return [value, value];
}

/** Reject only provably impossible date orderings; partial dates can overlap. */
export function visitDatesConflict(first?: string, last?: string): boolean {
  if (!first || !last) return false;
  if (!validPartialDate(first) || !validPartialDate(last)) return true;
  return span(first)[0] > span(last)[1];
}
