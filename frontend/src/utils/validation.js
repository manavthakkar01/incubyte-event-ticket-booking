// Client-side checks mirror the API rules for instant feedback.
// The backend remains the source of truth and validates everything again.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EVENT_CODE_PATTERN = /^[A-Za-z0-9-]{3,20}$/;

export const validateLogin = ({ email, password }) => {
  const errors = {};
  if (!email.trim()) errors.email = 'Email is required';
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Enter a valid email address';
  if (!password) errors.password = 'Password is required';
  return errors;
};

export const validateRegistration = ({ name, email, password }) => {
  const errors = {};
  if (name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
  if (!email.trim()) errors.email = 'Email is required';
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Enter a valid email address';
  if (password.length < 8) errors.password = 'Password must be at least 8 characters';
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.password = 'Password must contain at least one letter and one number';
  } else if (password.length > 72) errors.password = 'Password must be at most 72 characters';
  return errors;
};

const isMoney = (value) => /^\d+(\.\d{1,2})?$/.test(String(value).trim());
const isWholeNumber = (value) => /^\d+$/.test(String(value).trim());

/** Validates the admin event form. `isNew` adds the initial seat count. */
export const validateEventForm = (values, { isNew, now = new Date() } = {}) => {
  const errors = {};
  if (!EVENT_CODE_PATTERN.test(values.code.trim())) {
    errors.code = 'Use 3-20 letters, numbers or hyphens';
  }
  if (values.name.trim().length < 3) errors.name = 'Name must be at least 3 characters';
  if (values.venue.trim().length < 2) errors.venue = 'Venue is required';
  if (!values.category) errors.category = 'Choose a category';
  if (!values.startsAt) errors.startsAt = 'Date and time are required';
  else if (new Date(values.startsAt) <= now) errors.startsAt = 'Date must be in the future';
  if (values.ticketPrice === '' || !isMoney(values.ticketPrice)) {
    errors.ticketPrice = 'Enter a price of 0 or more (max 2 decimals)';
  }
  if (isNew && (values.availableSeats === '' || !isWholeNumber(values.availableSeats))) {
    errors.availableSeats = 'Enter a whole number of seats (0 or more)';
  }
  return errors;
};

export const validateSeatsToAdd = (value) =>
  isWholeNumber(value) && Number(value) >= 1 ? null : 'Enter a whole number of at least 1';
