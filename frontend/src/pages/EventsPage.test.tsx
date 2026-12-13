import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { makeEvent, regularUser } from '../test/fixtures';
import { renderWithProviders } from '../test/render';
import { api, server } from '../test/server';
import { EventsPage } from './EventsPage';

describe('<EventsPage />', () => {
  it('lists upcoming events', async () => {
    server.use(
      http.get(api('/events'), () =>
        HttpResponse.json([makeEvent({ name: 'Jazz Night' }), makeEvent({ name: 'React Conf' })]),
      ),
    );
    renderWithProviders(<EventsPage />, { user: regularUser });

    expect(await screen.findByRole('heading', { name: 'Jazz Night' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'React Conf' })).toBeInTheDocument();
  });

  it('searches by name and category using the search endpoint', async () => {
    const searches: string[] = [];
    server.use(
      http.get(api('/events'), () => HttpResponse.json([makeEvent({ name: 'Jazz Night' })])),
      http.get(api('/events/search'), ({ request }) => {
        searches.push(new URL(request.url).search);
        return HttpResponse.json([makeEvent({ name: 'IPL Final', category: 'SPORTS' })]);
      }),
    );
    renderWithProviders(<EventsPage />, { user: regularUser });
    await screen.findByRole('heading', { name: 'Jazz Night' });

    await userEvent.type(screen.getByLabelText(/search events/i), 'ipl');
    await userEvent.click(screen.getByRole('button', { name: 'Sports' }));

    expect(await screen.findByRole('heading', { name: 'IPL Final' })).toBeInTheDocument();
    const lastSearch = new URLSearchParams(searches.at(-1));
    expect(lastSearch.get('name')).toBe('ipl');
    expect(lastSearch.get('category')).toBe('SPORTS');
  });

  it('shows an empty state when nothing matches', async () => {
    server.use(
      http.get(api('/events'), () => HttpResponse.json([makeEvent()])),
      http.get(api('/events/search'), () => HttpResponse.json([])),
    );
    renderWithProviders(<EventsPage />, { user: regularUser });
    await screen.findAllByRole('article');

    await userEvent.type(screen.getByLabelText(/search events/i), 'zzz');

    expect(await screen.findByText(/no events found/i)).toBeInTheDocument();
  });

  it('opens the booking dialog for the chosen event', async () => {
    server.use(http.get(api('/events'), () => HttpResponse.json([makeEvent({ name: 'Jazz Night' })])));
    renderWithProviders(<EventsPage />, { user: regularUser });

    const card = await screen.findByRole('article', { name: 'Jazz Night' });
    await userEvent.click(within(card).getByRole('button', { name: /^book/i }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Jazz Night')).toBeInTheDocument();
  });

  it('applies venue and price filters from the Filters panel, and clears them', async () => {
    const searches: URLSearchParams[] = [];
    server.use(
      http.get(api('/events'), () => HttpResponse.json([makeEvent({ name: 'Everything' })])),
      http.get(api('/events/search'), ({ request }) => {
        searches.push(new URL(request.url).searchParams);
        return HttpResponse.json([makeEvent({ name: 'Cheap Mumbai Show' })]);
      }),
    );
    renderWithProviders(<EventsPage />, { user: regularUser });
    await screen.findByRole('heading', { name: 'Everything' });

    await userEvent.click(screen.getByRole('button', { name: /filters/i }));
    await userEvent.type(screen.getByLabelText(/venue/i), 'Mumbai');
    await userEvent.type(screen.getByLabelText(/max price/i), '500');

    expect(await screen.findByRole('heading', { name: 'Cheap Mumbai Show' })).toBeInTheDocument();
    expect(searches.at(-1)?.get('venue')).toBe('Mumbai');
    expect(searches.at(-1)?.get('maxPrice')).toBe('500');

    await userEvent.click(screen.getByRole('button', { name: /clear filters/i }));
    expect(await screen.findByRole('heading', { name: 'Everything' })).toBeInTheDocument();
  });

  it('shows an error with a retry button when the API fails', async () => {
    server.use(
      http.get(api('/events'), () =>
        HttpResponse.json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' } }, { status: 500 }),
      ),
    );
    renderWithProviders(<EventsPage />, { user: regularUser });

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
  });
});

