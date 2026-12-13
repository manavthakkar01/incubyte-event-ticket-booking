import { useState } from 'react';
import { CATEGORIES } from '../utils/categories';

export const EMPTY_FILTERS = {
  q: '',
  venue: '',
  category: '',
  from: '',
  to: '',
  minPrice: '',
  maxPrice: '',
};

const validateFilters = ({ from, to, minPrice, maxPrice }) => {
  if (minPrice !== '' && Number(minPrice) < 0) return 'Minimum price cannot be negative';
  if (maxPrice !== '' && Number(maxPrice) < 0) return 'Maximum price cannot be negative';
  if (minPrice !== '' && maxPrice !== '' && Number(minPrice) > Number(maxPrice)) {
    return 'Minimum price cannot be greater than maximum price';
  }
  if (from && to && from > to) return 'The start date must be before the end date';
  return null;
};

/** Search + filter panel. Calls onApply with the filter values when submitted. */
export function EventFilters({ initialValues = EMPTY_FILTERS, onApply }) {
  const [values, setValues] = useState({ ...EMPTY_FILTERS, ...initialValues });
  const [error, setError] = useState(null);

  const update = (field) => (event) =>
    setValues((current) => ({ ...current, [field]: event.target.value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    const problem = validateFilters(values);
    setError(problem);
    if (!problem) onApply(values);
  };

  const handleReset = () => {
    setValues(EMPTY_FILTERS);
    setError(null);
    onApply(EMPTY_FILTERS);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="card p-4 sm:p-5"
      role="search"
      aria-label="Search events"
    >
      <div className="grid gap-3 md:grid-cols-[2fr_1.4fr_1fr]">
        <div>
          <label htmlFor="filter-q" className="label">
            Event name
          </label>
          <input
            id="filter-q"
            className="input"
            placeholder="Search events…"
            value={values.q}
            onChange={update('q')}
          />
        </div>
        <div>
          <label htmlFor="filter-venue" className="label">
            Venue
          </label>
          <input
            id="filter-venue"
            className="input"
            placeholder="Any venue"
            value={values.venue}
            onChange={update('venue')}
          />
        </div>
        <div>
          <label htmlFor="filter-category" className="label">
            Category
          </label>
          <select
            id="filter-category"
            className="input"
            value={values.category}
            onChange={update('category')}
          >
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
        <div>
          <label htmlFor="filter-from" className="label">
            From date
          </label>
          <input
            id="filter-from"
            type="date"
            className="input"
            value={values.from}
            onChange={update('from')}
          />
        </div>
        <div>
          <label htmlFor="filter-to" className="label">
            To date
          </label>
          <input
            id="filter-to"
            type="date"
            className="input"
            value={values.to}
            onChange={update('to')}
          />
        </div>
        <div>
          <label htmlFor="filter-min" className="label">
            Min price (₹)
          </label>
          <input
            id="filter-min"
            type="number"
            min="0"
            step="1"
            inputMode="decimal"
            className="input"
            placeholder="0"
            value={values.minPrice}
            onChange={update('minPrice')}
          />
        </div>
        <div>
          <label htmlFor="filter-max" className="label">
            Max price (₹)
          </label>
          <input
            id="filter-max"
            type="number"
            min="0"
            step="1"
            inputMode="decimal"
            className="input"
            placeholder="Any"
            value={values.maxPrice}
            onChange={update('maxPrice')}
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-rose-600">
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <button type="button" className="btn-ghost" onClick={handleReset}>
          Clear filters
        </button>
        <button type="submit" className="btn-primary">
          Search
        </button>
      </div>
    </form>
  );
}
