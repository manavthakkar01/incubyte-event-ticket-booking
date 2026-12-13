import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FormField } from '../components/FormField';
import { Spinner } from '../components/Spinner';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../utils/errors';
import { validateRegistration } from '../utils/validation';
import { AuthCard } from '../layouts/AuthCard';

export function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => {
    setValues((current) => ({ ...current, [field]: e.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validateRegistration(values);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const user = await register({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      toast.success(`Account created. Welcome to EventFlow, ${user.name}!`);
      navigate('/events', { replace: true });
    } catch (error) {
      setFormError(getErrorMessage(error, 'Registration failed. Please try again.'));
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      title="Create your account"
      subtitle="It takes less than a minute."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-700 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {formError}
          </div>
        )}
        <FormField label="Full name" error={errors.name}>
          <input
            autoComplete="name"
            className="input"
            value={values.name}
            onChange={update('name')}
          />
        </FormField>
        <FormField label="Email" error={errors.email}>
          <input
            type="email"
            autoComplete="email"
            className="input"
            value={values.email}
            onChange={update('email')}
          />
        </FormField>
        <FormField
          label="Password"
          error={errors.password}
          hint="At least 8 characters, with a letter and a number."
        >
          <input
            type="password"
            autoComplete="new-password"
            className="input"
            value={values.password}
            onChange={update('password')}
          />
        </FormField>
        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting && <Spinner className="size-4" />}
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthCard>
  );
}
