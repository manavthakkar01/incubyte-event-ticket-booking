const { z } = require('zod');

const { EVENT_CATEGORIES } = require('../utils/constants');
const { hasAtMostTwoDecimals } = require('../utils/money');

const MAX_SEATS = 100000;
const MAX_TICKET_PRICE = 1000000;

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

const trimmedString = (label, min, max) =>
  z
    .string({ required_error: `${label} is required`, invalid_type_error: `${label} must be text` })
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);

const wholeNumber = (label, min, max) =>
  z
    .number({
      required_error: `${label} is required`,
      invalid_type_error: `${label} must be a number`,
    })
    .int(`${label} must be a whole number`)
    .min(min, `${label} must be at least ${min}`)
    .max(max, `${label} must be at most ${max}`);

const isoDate = (label) =>
  z
    .string({
      required_error: `${label} is required`,
      invalid_type_error: `${label} must be a date`,
    })
    .trim()
    .refine((value) => !Number.isNaN(Date.parse(value)), `${label} must be a valid date`)
    .transform((value) => new Date(value));

/** Query-string date. A bare YYYY-MM-DD used as an upper bound covers the whole day. */
const queryDate = (label, { endOfDay = false } = {}) =>
  z
    .string()
    .trim()
    .refine((value) => !Number.isNaN(Date.parse(value)), `${label} must be a valid date`)
    .transform((value) =>
      endOfDay && DATE_ONLY.test(value) ? new Date(`${value}T23:59:59.999Z`) : new Date(value),
    );

const queryPrice = (label) =>
  z.coerce
    .number({ invalid_type_error: `${label} must be a number` })
    .min(0, `${label} cannot be negative`);

module.exports = {
  EVENT_CATEGORIES,
  MAX_SEATS,
  MAX_TICKET_PRICE,
  hasAtMostTwoDecimals,
  trimmedString,
  wholeNumber,
  isoDate,
  queryDate,
  queryPrice,
};
