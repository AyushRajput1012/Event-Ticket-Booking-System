/** Display formatting helpers (Indian locale, rupees). */

const currency = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

export function formatCurrency(amount: number): string {
  return currency.format(amount);
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

/** Parts for the big date block on event cards. */
export function dateParts(iso: string): { day: string; month: string; weekday: string } {
  const date = new Date(iso);
  return {
    day: String(date.getDate()),
    month: date.toLocaleString('en-IN', { month: 'short' }).toUpperCase(),
    weekday: date.toLocaleString('en-IN', { weekday: 'short' }),
  };
}

const pad = (value: number) => String(value).padStart(2, '0');

/** ISO string -> value for <input type="datetime-local"> (in the user's local time). */
export function toDateTimeLocal(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Value from <input type="datetime-local"> (local time) -> ISO string (UTC). */
export function fromDateTimeLocal(value: string): string {
  return new Date(value).toISOString();
}
