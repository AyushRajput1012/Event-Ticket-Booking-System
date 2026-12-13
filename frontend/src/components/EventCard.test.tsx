import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { inDays, makeEvent } from '../test/fixtures';
import { EventCard } from './EventCard';

describe('<EventCard />', () => {
  it('shows the event details', () => {
    render(<EventCard event={makeEvent({ name: 'Coldplay Live', venue: 'DY Patil Stadium', ticketPrice: 4500, seatsAvailable: 12 })} onBook={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Coldplay Live' })).toBeInTheDocument();
    expect(screen.getByText('DY Patil Stadium')).toBeInTheDocument();
    expect(screen.getByText('₹4,500.00')).toBeInTheDocument();
    expect(screen.getByText(/12 seats left/i)).toBeInTheDocument();
  });

  it('calls onBook with the event when "Book" is clicked', async () => {
    const event = makeEvent();
    const onBook = vi.fn();
    render(<EventCard event={event} onBook={onBook} />);

    await userEvent.click(screen.getByRole('button', { name: /^book/i }));

    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('disables booking when the event is sold out', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 0 })} onBook={vi.fn()} />);

    const button = screen.getByRole('button', { name: /sold out/i });
    expect(button).toBeDisabled();
  });

  it('disables booking when the event has already started', () => {
    render(<EventCard event={makeEvent({ dateTime: inDays(-1) })} onBook={vi.fn()} />);

    expect(screen.getByRole('button', { name: /event started/i })).toBeDisabled();
  });
});
