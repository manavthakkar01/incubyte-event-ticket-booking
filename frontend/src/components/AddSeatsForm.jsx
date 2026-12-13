import { useState } from 'react';
import { FormField } from './FormField';
import { Spinner } from './Spinner';
import { validateSeatsToAdd } from '../utils/validation';

export function AddSeatsForm({ event, onSubmit, onCancel }) {
  const [seats, setSeats] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem = validateSeatsToAdd(seats);
    setError(problem);
    if (problem) return;
    setSubmitting(true);
    try {
      await onSubmit(Number(seats));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <p className="text-sm text-slate-600">
        Currently <strong>{event.availableSeats}</strong> seat(s) available.
      </p>
      <FormField label="Seats to add" error={error}>
        <input
          type="number"
          min="1"
          step="1"
          inputMode="numeric"
          className="input"
          value={seats}
          onChange={(e) => {
            setSeats(e.target.value);
            setError(null);
          }}
        />
      </FormField>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting && <Spinner className="size-4" />}
          Add seats
        </button>
      </div>
    </form>
  );
}
