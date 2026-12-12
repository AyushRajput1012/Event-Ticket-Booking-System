import { screen } from '@testing-library/react';
import { Route } from 'react-router';
import { describe, expect, it } from 'vitest';
import { adminUser, regularUser } from '../test/fixtures';
import { renderWithProviders } from '../test/render';
import { ProtectedRoute } from './ProtectedRoute';

const extraRoutes = [
  <Route key="login" path="/login" element={<p>Login page</p>} />,
  <Route key="home" path="/" element={<p>Home page</p>} />,
];

describe('<ProtectedRoute />', () => {
  it('redirects guests to the login page', () => {
    renderWithProviders(
      <ProtectedRoute>
        <p>Secret</p>
      </ProtectedRoute>,
      { route: '/secret', path: '/secret', extraRoutes },
    );
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('renders the page for a logged-in user', () => {
    renderWithProviders(
      <ProtectedRoute>
        <p>Secret</p>
      </ProtectedRoute>,
      { user: regularUser, route: '/secret', path: '/secret', extraRoutes },
    );
    expect(screen.getByText('Secret')).toBeInTheDocument();
  });

  it('sends non-admins away from admin-only pages', () => {
    renderWithProviders(
      <ProtectedRoute adminOnly>
        <p>Admin area</p>
      </ProtectedRoute>,
      { user: regularUser, route: '/admin', path: '/admin', extraRoutes },
    );
    expect(screen.getByText('Home page')).toBeInTheDocument();
  });

  it('lets admins into admin-only pages', () => {
    renderWithProviders(
      <ProtectedRoute adminOnly>
        <p>Admin area</p>
      </ProtectedRoute>,
      { user: adminUser, route: '/admin', path: '/admin', extraRoutes },
    );
    expect(screen.getByText('Admin area')).toBeInTheDocument();
  });
});
