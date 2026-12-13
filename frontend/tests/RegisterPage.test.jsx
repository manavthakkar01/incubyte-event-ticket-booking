import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { RegisterPage } from '../src/pages/RegisterPage';
import { buildAuth, regularUser, renderWithProviders } from './testUtils';

const renderRegister = (auth = buildAuth()) =>
  renderWithProviders(<RegisterPage />, { auth, route: '/register', path: '/register' });

const fill = async ({ name = '', email = '', password = '' }) => {
  const user = userEvent.setup();
  if (name) await user.type(screen.getByLabelText('Full name'), name);
  if (email) await user.type(screen.getByLabelText('Email'), email);
  if (password) await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Create account' }));
};

describe('RegisterPage', () => {
  it('validates name, email and password before calling the API', async () => {
    const { auth } = renderRegister();

    await fill({ name: 'A', email: 'bad', password: 'short' });

    expect(screen.getByText('Name must be at least 2 characters')).toBeInTheDocument();
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
    expect(auth.register).not.toHaveBeenCalled();
  });

  it('requires a password with letters and numbers', async () => {
    renderRegister();

    await fill({ name: 'Asha', email: 'asha@example.com', password: 'onlyletters' });

    expect(
      screen.getByText('Password must contain at least one letter and one number'),
    ).toBeInTheDocument();
  });

  it('creates the account, shows a success message and goes to the dashboard', async () => {
    const auth = buildAuth(null, { register: vi.fn().mockResolvedValue(regularUser) });
    renderRegister(auth);

    await fill({ name: 'Asha Patel', email: 'asha@example.com', password: 'SecurePass1' });

    expect(auth.register).toHaveBeenCalledWith({
      name: 'Asha Patel',
      email: 'asha@example.com',
      password: 'SecurePass1',
    });
    expect(await screen.findByText(/account created/i)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/events'));
  });

  it('shows the API error when the email is already registered', async () => {
    const apiError = {
      response: {
        status: 409,
        data: { error: { message: 'An account with this email already exists' } },
      },
    };
    const auth = buildAuth(null, { register: vi.fn().mockRejectedValue(apiError) });
    renderRegister(auth);

    await fill({ name: 'Asha Patel', email: 'asha@example.com', password: 'SecurePass1' });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'An account with this email already exists',
    );
  });
});
