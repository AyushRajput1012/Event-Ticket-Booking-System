import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Route } from 'react-router';
import { describe, expect, it } from 'vitest';
import { regularUser } from '../test/fixtures';
import { renderWithProviders } from '../test/render';
import { api, server } from '../test/server';
import { RegisterPage } from './RegisterPage';

const home = [<Route key="home" path="/" element={<p>Home page</p>} />];

async function fillForm(confirm = 'Password@123') {
  await userEvent.type(screen.getByLabelText(/^name/i), 'Riya Patel');
  await userEvent.type(screen.getByLabelText(/email/i), 'riya@example.com');
  await userEvent.type(screen.getByLabelText(/^password/i), 'Password@123');
  await userEvent.type(screen.getByLabelText(/confirm password/i), confirm);
}

describe('<RegisterPage />', () => {
  it('creates the account, logs in and goes home', async () => {
    let sentBody: unknown;
    server.use(
      http.post(api('/auth/register'), async ({ request }) => {
        sentBody = await request.json();
        return HttpResponse.json({ user: regularUser, token: 'jwt-token' }, { status: 201 });
      }),
    );
    renderWithProviders(<RegisterPage />, { route: '/register', path: '/register', extraRoutes: home });

    await fillForm();
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText('Home page')).toBeInTheDocument();
    expect(sentBody).toEqual({ name: 'Riya Patel', email: 'riya@example.com', password: 'Password@123' });
  });

  it('does not submit when the passwords do not match', async () => {
    renderWithProviders(<RegisterPage />, { route: '/register', path: '/register', extraRoutes: home });

    await fillForm('Different@123');
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
  });

  it('requires a password of at least 8 characters', async () => {
    renderWithProviders(<RegisterPage />, { route: '/register', path: '/register', extraRoutes: home });

    await userEvent.type(screen.getByLabelText(/^name/i), 'Riya');
    await userEvent.type(screen.getByLabelText(/email/i), 'riya@example.com');
    await userEvent.type(screen.getByLabelText(/^password/i), 'short');
    await userEvent.type(screen.getByLabelText(/confirm password/i), 'short');
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/at least 8 characters/i)).toBeInTheDocument();
  });
});
