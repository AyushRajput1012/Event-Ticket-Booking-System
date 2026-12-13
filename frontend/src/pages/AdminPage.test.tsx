import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import type { EventItem } from '../types';
import { adminUser, makeEvent } from '../test/fixtures';
import { renderWithProviders } from '../test/render';
import { api, server } from '../test/server';
import { AdminPage } from './AdminPage';

function setup(initial: EventItem[]) {
  let events = initial;
  const calls: { method: string; path: string; body?: unknown }[] = [];
  server.use(
    http.get(api('/events'), () => HttpResponse.json(events)),
    http.post(api('/events'), async ({ request }) => {
      const body = (await request.json()) as Omit<EventItem, 'id'>;
      calls.push({ method: 'POST', path: '/events', body });
      const created = { ...body, id: 'new-id' };
      events = [...events, created];
      return HttpResponse.json(created, { status: 201 });
    }),
    http.delete(api('/events/:id'), ({ params }) => {
      calls.push({ method: 'DELETE', path: `/events/${params.id}` });
      events = events.filter((e) => e.id !== params.id);
      return new HttpResponse(null, { status: 204 });
    }),
    http.post(api('/events/:id/add-seats'), async ({ params, request }) => {
      const body = (await request.json()) as { seats: number };
      calls.push({ method: 'POST', path: `/events/${params.id}/add-seats`, body });
      events = events.map((e) => (e.id === params.id ? { ...e, seatsAvailable: e.seatsAvailable + body.seats } : e));
      return HttpResponse.json(events.find((e) => e.id === params.id));
    }),
  );
  renderWithProviders(<AdminPage />, { user: adminUser });
  return { calls };
}

describe('<AdminPage />', () => {
  it('lists the events in a management table', async () => {
    setup([makeEvent({ name: 'Jazz Night', code: 'JAZZ-01' })]);

    const row = await screen.findByRole('row', { name: /jazz night/i });
    expect(within(row).getByText('JAZZ-01')).toBeInTheDocument();
  });

  it('validates the new-event form before sending it', async () => {
    const { calls } = setup([]);
    await userEvent.click(await screen.findByRole('button', { name: /new event/i }));
    await userEvent.click(screen.getByRole('button', { name: /create event/i }));

    expect(await screen.findByText(/event code is required/i)).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it('creates an event', async () => {
    const { calls } = setup([]);
    await userEvent.click(await screen.findByRole('button', { name: /new event/i }));

    await userEvent.type(screen.getByLabelText(/event code/i), 'SUNBURN-27');
    await userEvent.type(screen.getByLabelText(/event name/i), 'Sunburn Festival');
    await userEvent.type(screen.getByLabelText(/venue/i), 'Vagator, Goa');
    await userEvent.selectOptions(screen.getByLabelText(/category/i), 'CONCERT');
    await userEvent.type(screen.getByLabelText(/date & time/i), '2027-12-28T18:00');
    await userEvent.type(screen.getByLabelText(/ticket price/i), '2999.50');
    await userEvent.type(screen.getByLabelText(/seats available/i), '500');
    await userEvent.click(screen.getByRole('button', { name: /create event/i }));

    expect(await screen.findByRole('row', { name: /sunburn festival/i })).toBeInTheDocument();
    expect(calls[0]?.body).toMatchObject({
      code: 'SUNBURN-27',
      name: 'Sunburn Festival',
      venue: 'Vagator, Goa',
      category: 'CONCERT',
      ticketPrice: 2999.5,
      seatsAvailable: 500,
    });
  });

  it('deletes an event after confirmation', async () => {
    const event = makeEvent({ name: 'Old Show' });
    const { calls } = setup([event]);

    await userEvent.click(await screen.findByRole('button', { name: /delete old show/i }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: /^delete$/i }));

    await screen.findByText(/no events yet/i);
    expect(calls).toContainEqual({ method: 'DELETE', path: `/events/${event.id}` });
  });

  it('adds seats to an event', async () => {
    const event = makeEvent({ name: 'Jazz Night', seatsAvailable: 10 });
    const { calls } = setup([event]);

    await userEvent.click(await screen.findByRole('button', { name: /add seats to jazz night/i }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText(/seats to add/i), '50');
    await userEvent.click(within(dialog).getByRole('button', { name: /add seats/i }));

    const row = await screen.findByRole('row', { name: /jazz night/i });
    expect(await within(row).findByText('60')).toBeInTheDocument();
    expect(calls).toContainEqual({ method: 'POST', path: `/events/${event.id}/add-seats`, body: { seats: 50 } });
  });

  it('edits an event and shows the server error for a duplicate code', async () => {
    const event = makeEvent({ name: 'Jazz Night', code: 'JAZZ-01' });
    let events = [event];
    const updates: unknown[] = [];
    server.use(
      http.get(api('/events'), () => HttpResponse.json(events)),
      http.put(api('/events/:id'), async ({ request }) => {
        const body = (await request.json()) as Partial<EventItem>;
        updates.push(body);
        if (body.code === 'TAKEN') {
          return HttpResponse.json(
            { error: { code: 'DUPLICATE_EVENT_CODE', message: 'An event with code "TAKEN" already exists' } },
            { status: 409 },
          );
        }
        events = [{ ...event, ...body }];
        return HttpResponse.json(events[0]);
      }),
    );
    renderWithProviders(<AdminPage />, { user: adminUser });

    await userEvent.click(await screen.findByRole('button', { name: /edit jazz night/i }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByLabelText(/seats available/i)).not.toBeInTheDocument();

    const code = within(dialog).getByLabelText(/event code/i);
    await userEvent.clear(code);
    await userEvent.type(code, 'TAKEN');
    await userEvent.click(within(dialog).getByRole('button', { name: /save changes/i }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('already exists');

    await userEvent.clear(code);
    await userEvent.type(code, 'JAZZ-01');
    const name = within(dialog).getByLabelText(/event name/i);
    await userEvent.clear(name);
    await userEvent.type(name, 'Jazz Night Live');
    await userEvent.click(within(dialog).getByRole('button', { name: /save changes/i }));

    expect(await screen.findByRole('row', { name: /jazz night live/i })).toBeInTheDocument();
    expect(updates.at(-1)).toMatchObject({ code: 'JAZZ-01', name: 'Jazz Night Live' });
    expect(updates.at(-1)).not.toHaveProperty('seatsAvailable');
  });
});

