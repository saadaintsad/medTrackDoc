// Dates are kept as text like "2026-12-25", the same as in the database.
// Written this way, a later date is also a "bigger" text, so < and > work.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Today in Bangladesh. The server's own clock can be in another time zone.
export function todayInDhaka() {
  // en-CA writes dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date());
}

// "2026-12-25" becomes "25 Dec 2026".
export function formatDate(date: string) {
  const [year, month, day] = date.split("-");
  return `${Number(day)} ${MONTHS[Number(month) - 1]} ${year}`;
}

// True for a real date. "2026-02-30" is false: that day does not exist.
export function isRealDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date);
}

export function nextDay(date: string) {
  const parsed = new Date(`${date}T00:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() + 1);
  return parsed.toISOString().slice(0, 10);
}

export function twoYearsAfter(date: string) {
  return `${Number(date.slice(0, 4)) + 2}${date.slice(4)}`;
}
