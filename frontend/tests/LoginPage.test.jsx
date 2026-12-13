import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { LoginPage } from '../src/pages/LoginPage';
import { adminUser, buildAuth, regularUser, renderWithProviders } from './testUtils';

const renderLogin = (auth = buildAuth()) =>
  renderWithProviders(<LoginPage />, { auth, route: '/login', path: '/login' });

const fillAndSubmit = async (email, password) => {
  const user = userEvent.setup();
  if (email) await user.type(screen.getByLabelText('Email'), email);
  if (password) await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Log in' }));
};

describe('LoginPage', () => {
  it('shows validation errors and does not call the API when fields are empty', async () => {
    const { auth } = renderLogin();

    await fillAndSubmit();

    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(auth.login).not.toHaveBeenCalled();
  });

  it('rejects a malformed email', async () => {
    const { auth } = renderLogin();

    await fillAndSubmit('not-an-email', 'Password1');

    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(auth.login).not.toHaveBeenCalled();
  });

  it('logs a user in and redirects to the events dashboard', async () => {
    const auth = buildAuth(null, { login: vi.fn().mockResolvedValue(regularUser) });
    renderLogin(auth);

    await fillAndSubmit('asha@example.com', 'Password1');

    expect(auth.login).toHaveBeenCalledWith({ email: 'asha@example.com', password: 'Password1' });
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/events'));
    expect(screen.getByText(/welcome back, asha patel/i)).toBeInTheDocument();
  });

  it('redirects an admin to the admin dashboard', async () => {
    const auth = buildAuth(null, { login: vi.fn().mockResolvedValue(adminUser) });
    renderLogin(auth);

    await fillAndSubmit('admin@example.com', 'Admin12345');

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/admin'));
  });

  it('shows the server error for wrong credentials and re-enables the button', async () => {
    const apiError = {
      response: {
        status: 401,
        data: { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } },
      },
    };
    const auth = buildAuth(null, { login: vi.fn().mockRejectedValue(apiError) });
    renderLogin(auth);

    await fillAndSubmit('asha@example.com', 'WrongPass1');

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled();
    expect(screen.getByTestId('location')).toHaveTextContent('/login');
  });
});
