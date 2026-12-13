import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import type { Booking } from '../types';
import { inDays, makeBooking, makeEvent, regularUser } from '../test/fixtures';
import { renderWithProviders } from '../test/render';
import { api, server } from '../test/server';
import { MyBookingsPage } from './MyBookingsPage';

function setup(bookings: Booking[]) {
  let current = bookings;
  const cancelled: string[] = [];
  server.use(
    http.get(api('/bookings/me'), () => HttpResponse.json(current)),
    http.post(api('/bookings/:id/cancel'), ({ params }) => {
      cancelled.push(String(params.id));
      current = current.map((b) => (b.id === params.id ? { ...b, status: 'CANCELLED' as const } : b));
      return HttpResponse.json(current.find((b) => b.id === params.id));
    }),
  );
  renderWithProviders(<MyBookingsPage />, { user: regularUser });
  return { cancelled };
}

describe('<MyBookingsPage />', () => {
  it('shows each booking with its tickets, total and status', async () => {
    setup([
      makeBooking({ event: makeEvent({ name: 'Jazz Night', ticketPrice: 800 }), tickets: 3, totalPrice: 2400 }),
    ]);

    const card = await screen.findByRole('article', { name: /booking for jazz night/i });
    expect(within(card).getByText(/3 tickets/i)).toBeInTheDocument();
    expect(within(card).getByText('₹2,400.00')).toBeInTheDocument();
    expect(within(card).getByText(/confirmed/i)).toBeInTheDocument();
  });

  it('only offers "Cancel" on bookings that can still be cancelled', async () => {
    setup([
      makeBooking({ event: makeEvent({ name: 'Upcoming Show' }) }),
      makeBooking({ event: makeEvent({ name: 'Cancelled Show' }), status: 'CANCELLED' }),
      makeBooking({ event: makeEvent({ name: 'Past Show', dateTime: inDays(-2) }) }),
    ]);

    const upcoming = await screen.findByRole('article', { name: /upcoming show/i });
    expect(within(upcoming).getByRole('button', { name: /cancel booking/i })).toBeInTheDocument();
    expect(within(screen.getByRole('article', { name: /cancelled show/i })).queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
    expect(within(screen.getByRole('article', { name: /past show/i })).queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  });

  it('cancels a booking after confirmation', async () => {
    const booking = makeBooking({ event: makeEvent({ name: 'Jazz Night' }) });
    const { cancelled } = setup([booking]);

    const card = await screen.findByRole('article', { name: /jazz night/i });
    await userEvent.click(within(card).getByRole('button', { name: /cancel booking/i }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: /yes, cancel/i }));

    expect(await within(card).findByText(/^cancelled$/i)).toBeInTheDocument();
    expect(cancelled).toEqual([booking.id]);
    expect(within(card).queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  });

  it('shows an empty state when the user has no bookings', async () => {
    setup([]);
    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
  });
});
