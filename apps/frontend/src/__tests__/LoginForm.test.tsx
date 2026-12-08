import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

const replace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams('next=/admin/blog'),
}));
const apiPost = vi.fn();
vi.mock('@/lib/api-client', () => ({ apiPost: (...a: unknown[]) => apiPost(...a) }));

import { LoginForm } from '@/app/admin/login/LoginForm';

describe('<LoginForm />', () => {
  beforeEach(() => { replace.mockReset(); apiPost.mockReset(); });

  it('shows field errors and does not call the API when empty', async () => {
    render(<LoginForm />);
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(screen.getByText('Email is required.')).toBeInTheDocument();
    expect(screen.getByText('Password is required.')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(apiPost).not.toHaveBeenCalled();
  });

  it('logs in and follows a safe ?next= redirect', async () => {
    apiPost.mockResolvedValue({ admin: {} });
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText('Email'), 'admin@lumora.local');
    await userEvent.type(screen.getByLabelText('Password'), 'Lumora@Admin2026');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(apiPost).toHaveBeenCalledWith('/auth/login', { email: 'admin@lumora.local', password: 'Lumora@Admin2026' });
    expect(replace).toHaveBeenCalledWith('/admin/blog');
  });

  it('shows a generic error on wrong credentials', async () => {
    apiPost.mockRejectedValue(Object.assign(new Error('Unauthorized'), { status: 401 }));
    render(<LoginForm />);
    await userEvent.type(screen.getByLabelText('Email'), 'admin@lumora.local');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-password');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));
    expect(await screen.findByText('Invalid email or password.')).toBeInTheDocument();
  });
});
