import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { makeBooking, makeEvent, regularUser } from '../test/fixtures';
import { renderWithProviders } from '../test/render';
import { api, server } from '../test/server';
import { BookingModal } from './BookingModal';

describe('<BookingModal />', () => {
  it('lets the user pick a quantity between 1 and the seats available, updating the total', async () => {
    const event = makeEvent({ ticketPrice: 1000, seatsAvailable: 3 });
    renderWithProviders(<BookingModal event={event} onClose={vi.fn()} />, { user: regularUser });

    const quantity = screen.getByLabelText(/number of tickets/i);
    expect(quantity).toHaveValue(1);
    expect(screen.getByRole('button', { name: /decrease tickets/i })).toBeDisabled();
    expect(screen.getByTestId('booking-total')).toHaveTextContent('₹1,000.00');

    const increase = screen.getByRole('button', { name: /increase tickets/i });
    await userEvent.click(increase);
    await userEvent.click(increase);

    expect(quantity).toHaveValue(3);
    expect(increase).toBeDisabled();
    expect(screen.getByTestId('booking-total')).toHaveTextContent('₹3,000.00');
  });

  it('books the selected number of tickets and closes', async () => {
    const event = makeEvent({ seatsAvailable: 10 });
    let sentBody: unknown;
    server.use(
      http.post(api(`/events/${event.id}/book`), async ({ request }) => {
        sentBody = await request.json();
        return HttpResponse.json(makeBooking({ event, tickets: 2 }), { status: 201 });
      }),
    );
    const onClose = vi.fn();
    renderWithProviders(<BookingModal event={event} onClose={onClose} />, { user: regularUser });

    await userEvent.click(screen.getByRole('button', { name: /increase tickets/i }));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByText(/booked 2 tickets/i)).toBeInTheDocument();
    expect(sentBody).toEqual({ tickets: 2 });
    expect(onClose).toHaveBeenCalled();
  });

  it('shows the server error message when booking fails', async () => {
    const event = makeEvent();
    server.use(
      http.post(api(`/events/${event.id}/book`), () =>
        HttpResponse.json(
          { error: { code: 'INSUFFICIENT_SEATS', message: 'Only 1 seat left for this event' } },
          { status: 409 },
        ),
      ),
    );
    const onClose = vi.fn();
    renderWithProviders(<BookingModal event={event} onClose={onClose} />, { user: regularUser });

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat left for this event');
    expect(onClose).not.toHaveBeenCalled();
  });
});
