const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

export const formatCurrency = (amount) =>
  amount === 0 ? 'Free' : currencyFormatter.format(amount);

export const formatDateTime = (iso) =>
  new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso));

export const formatDate = (iso) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(iso),
  );

/** Splits a date into the pieces shown on the calendar badge of an event card. */
export const dateBadge = (iso) => {
  const date = new Date(iso);
  return {
    day: date.getDate(),
    month: date.toLocaleString('en-IN', { month: 'short' }).toUpperCase(),
  };
};

/** ISO string -> value for <input type="datetime-local"> in the user's local time. */
export const toDateTimeLocal = (iso) => {
  if (!iso) return '';
  const date = new Date(iso);
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
};

/** Multiplies money values in paise to avoid floating-point drift (e.g. 0.1 * 3). */
export const multiplyMoney = (price, quantity) => Math.round(price * 100 * quantity) / 100;
