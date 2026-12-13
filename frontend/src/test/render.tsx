/** Renders UI inside every provider the app uses (router, react-query, auth, toasts). */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { Toaster } from 'sonner';
import { AuthProvider } from '../context/AuthContext';
import { saveSession } from '../lib/session';
import type { AuthUser } from '../types';

interface Options {
  /** Start the app logged in as this user. */
  user?: AuthUser;
  /** Initial URL. */
  route?: string;
  /** Route pattern the UI is mounted at (default "*"). */
  path?: string;
  /** Extra routes, e.g. redirect targets. */
  extraRoutes?: ReactElement[];
}

export function renderWithProviders(ui: ReactElement, options: Options = {}) {
  const { user, route = '/', path = '*', extraRoutes = [] } = options;
  if (user) saveSession({ user, token: 'test-token' });

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[route]}>
          <Routes>
            <Route path={path} element={ui} />
            {extraRoutes}
          </Routes>
        </MemoryRouter>
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>,
  );
}
