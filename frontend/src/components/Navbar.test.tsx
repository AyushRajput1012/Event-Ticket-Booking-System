import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route } from 'react-router';
import { describe, expect, it } from 'vitest';
import { adminUser, regularUser } from '../test/fixtures';
import { renderWithProviders } from '../test/render';
import { Navbar } from './Navbar';

const login = [<Route key="login" path="/login" element={<p>Login page</p>} />];

describe('<Navbar />', () => {
  it('shows the user and hides the Admin link from regular users', () => {
    renderWithProviders(<Navbar />, { user: regularUser });

    expect(screen.getAllByText('Riya Patel').length).toBeGreaterThan(0);
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();
  });

  it('shows the Admin link to admins', () => {
    renderWithProviders(<Navbar />, { user: adminUser });
    expect(screen.getAllByRole('link', { name: 'Admin' }).length).toBeGreaterThan(0);
  });

  it('logs out, clears the session and goes to the login page', async () => {
    renderWithProviders(<Navbar />, { user: regularUser, extraRoutes: login, path: '/' });

    await userEvent.click(screen.getByRole('button', { name: /log out/i }));

    expect(await screen.findByText('Login page')).toBeInTheDocument();
    expect(localStorage.getItem('encore.session')).toBeNull();
  });
});
