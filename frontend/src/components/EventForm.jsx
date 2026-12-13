import { useState } from 'react';
import { FormField } from './FormField';
import { Spinner } from './Spinner';
import { CATEGORIES } from '../utils/categories';
import { toDateTimeLocal } from '../utils/format';
import { validateEventForm } from '../utils/validation';

const toFormValues = (event) => ({
  code: event?.code ?? '',
  name: event?.name ?? '',
  venue: event?.venue ?? '',
  category: event?.category ?? '',
  startsAt: toDateTimeLocal(event?.startsAt),
  ticketPrice: event ? String(event.ticketPrice) : '',
  availableSeats: '',
});

/** Converts form strings into the JSON body the API expects. */
const toPayload = (values, isNew) => {
  const payload = {
    code: values.code.trim().toUpperCase(),
    name: values.name.trim(),
    venue: values.venue.trim(),
    category: values.category,
    startsAt: new Date(values.startsAt).toISOString(),
    ticketPrice: Number(values.ticketPrice),
  };
  if (isNew) payload.availableSeats = Number(values.availableSeats);
  return payload;
};

/**
 * Create / edit form for events. Seats are only set on creation; afterwards
 * they change through bookings and the separate "Add seats" action.
 */
export function EventForm({ event, onSubmit, onCancel }) {
  const isNew = !event;
  const [values, setValues] = useState(() => toFormValues(event));
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => {
    setValues((current) => ({ ...current, [field]: e.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validateEventForm(values, { isNew });
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit(toPayload(values, isNew));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Event code" error={errors.code} hint="Unique, e.g. ROCK-2027">
          <input className="input uppercase" value={values.code} onChange={update('code')} />
        </FormField>
        <FormField label="Category" error={errors.category}>
          <select className="input" value={values.category} onChange={update('category')}>
            <option value="">Select a category</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </FormField>
      </div>
      <FormField label="Event name" error={errors.name}>
        <input className="input" value={values.name} onChange={update('name')} />
      </FormField>
      <FormField label="Venue" error={errors.venue}>
        <input className="input" value={values.venue} onChange={update('venue')} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Date and time" error={errors.startsAt}>
          <input
            type="datetime-local"
            className="input"
            value={values.startsAt}
            onChange={update('startsAt')}
          />
        </FormField>
        <FormField label="Ticket price (₹)" error={errors.ticketPrice}>
          <input
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            className="input"
            value={values.ticketPrice}
            onChange={update('ticketPrice')}
          />
        </FormField>
      </div>
      {isNew && (
        <FormField label="Available seats" error={errors.availableSeats}>
          <input
            type="number"
            min="0"
            step="1"
            inputMode="numeric"
            className="input"
            value={values.availableSeats}
            onChange={update('availableSeats')}
          />
        </FormField>
      )}

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting && <Spinner className="size-4" />}
          {isNew ? 'Create event' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}
