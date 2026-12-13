// Prices are rupees with at most two decimals (paise).
// Totals are rounded to whole paise to avoid floating-point drift (e.g. 0.1 * 3).

/** True when a number has at most two decimal places. */
const hasAtMostTwoDecimals = (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;

/** Rounds to whole paise. */
const toMoney = (amount) => Math.round(Number(amount) * 100) / 100;

/** price × quantity, computed in paise. */
const multiplyMoney = (price, quantity) => Math.round(Math.round(price * 100) * quantity) / 100;

module.exports = { hasAtMostTwoDecimals, toMoney, multiplyMoney };
