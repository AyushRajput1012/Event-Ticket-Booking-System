import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Route } from 'react-router';
import { describe, expect, it } from 'vitest';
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
});
