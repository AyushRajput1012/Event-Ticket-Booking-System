import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Route } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { regularUser } from '../test/fixtures';
import { renderWithProviders } from '../test/render';
import { api, server } from '../test/server';
import { LoginPage } from './LoginPage';

const home = [<Route key="home" path="/" element={<p>Home page</p>} />];

describe('<LoginPage />', () => {
  it('logs the user in and goes to the home page', async () => {
    let sentBody: unknown;
    server.use(
      http.post(api('/auth/login'), async ({ request }) => {
        sentBody = await request.json();
        return HttpResponse.json({ user: regularUser, token: 'jwt-token' });
      }),
    );
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login', extraRoutes: home });

    await userEvent.type(screen.getByLabelText(/email/i), 'riya@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'Password@123');
    await userEvent.click(screen.getByRole('button', { name: /log in/i }));

    expect(await screen.findByText('Home page')).toBeInTheDocument();
    expect(sentBody).toEqual({ email: 'riya@example.com', password: 'Password@123' });
    expect(localStorage.getItem('encore.session')).toContain('jwt-token');
  });

  it('shows the error returned by the API for bad credentials', async () => {
    server.use(
      http.post(api('/auth/login'), () =>
        HttpResponse.json(
          { error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } },
          { status: 401 },
        ),
      ),
    );
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login', extraRoutes: home });

    await userEvent.type(screen.getByLabelText(/email/i), 'riya@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'wrong-password');
    await userEvent.click(screen.getByRole('button', { name: /log in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(screen.queryByText('Home page')).not.toBeInTheDocument();
  });

  describe('demo admin credentials', () => {
    afterEach(() => vi.unstubAllEnvs());

    it('shows the demo admin login and fills the form with one click', async () => {
      vi.stubEnv('VITE_DEMO_ADMIN_EMAIL', 'admin@example.com');
      vi.stubEnv('VITE_DEMO_ADMIN_PASSWORD', 'Demo@12345');
      renderWithProviders(<LoginPage />, { route: '/login', path: '/login', extraRoutes: home });

      const box = screen.getByRole('region', { name: /demo admin account/i });
      expect(box).toHaveTextContent('admin@example.com');
      expect(box).toHaveTextContent('Demo@12345');

      await userEvent.click(screen.getByRole('button', { name: /fill in admin login/i }));

      expect(screen.getByLabelText(/email/i)).toHaveValue('admin@example.com');
      expect(screen.getByLabelText(/password/i)).toHaveValue('Demo@12345');
    });

    it('is hidden when no demo credentials are configured', () => {
      vi.stubEnv('VITE_DEMO_ADMIN_EMAIL', '');
      vi.stubEnv('VITE_DEMO_ADMIN_PASSWORD', '');
      renderWithProviders(<LoginPage />, { route: '/login', path: '/login', extraRoutes: home });

      expect(screen.queryByRole('region', { name: /demo admin account/i })).not.toBeInTheDocument();
    });
  });
});

