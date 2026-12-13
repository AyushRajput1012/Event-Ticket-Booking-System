import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, MapPin, Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { bookTickets } from '../api/bookings';
import { queryKeys } from '../api/queryKeys';
import { getErrorMessage } from '../lib/apiClient';
import { formatCurrency, formatDateTime } from '../lib/format';
import type { EventItem } from '../types';
import { Modal } from './Modal';

interface BookingModalProps {
  event: EventItem;
  onClose: () => void;
}

/** Lets the user choose 1..seatsAvailable tickets and books them. */
export function BookingModal({ event, onClose }: BookingModalProps) {
  const queryClient = useQueryClient();
  const max = event.seatsAvailable;
  const [tickets, setTickets] = useState(1);

  const booking = useMutation({
    mutationFn: () => bookTickets(event.id, tickets),
    onSuccess: async (result) => {
      toast.success(`Booked ${result.tickets} ticket${result.tickets > 1 ? 's' : ''} for ${event.name}`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.events }),
        queryClient.invalidateQueries({ queryKey: queryKeys.myBookings }),
      ]);
      onClose();
    },
  });

  const clamp = (value: number) => Math.min(max, Math.max(1, Math.floor(value) || 1));

  return (
    <Modal
      title={event.name}
      onClose={onClose}
      description={
        <span className="flex flex-col gap-1">
          <span className="flex items-center gap-1.5">
            <CalendarDays className="size-4" aria-hidden /> {formatDateTime(event.dateTime)}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="size-4" aria-hidden /> {event.venue}
          </span>
        </span>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          booking.mutate();
        }}
      >
        <label htmlFor="ticket-count" className="field-label">
          Number of tickets
        </label>
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="icon-btn size-11"
            aria-label="Decrease tickets"
            disabled={tickets <= 1}
            onClick={() => setTickets((t) => clamp(t - 1))}
          >
            <Minus className="size-4" />
          </button>
          <input
            id="ticket-count"
            type="number"
            inputMode="numeric"
            min={1}
            max={max}
            value={tickets}
            onChange={(e) => setTickets(clamp(Number(e.target.value)))}
            className="input w-20 text-center text-lg font-semibold"
          />
          <button
            type="button"
            className="icon-btn size-11"
            aria-label="Increase tickets"
            disabled={tickets >= max}
            onClick={() => setTickets((t) => clamp(t + 1))}
          >
            <Plus className="size-4" />
          </button>
          <span className="text-xs text-ink-soft">{max} available</span>
        </div>

        <dl className="mt-6 space-y-2 rounded-2xl bg-paper p-4 text-sm">
          <div className="flex justify-between text-ink-soft">
            <dt>
              {formatCurrency(event.ticketPrice)} × {tickets}
            </dt>
          </div>
          <div className="flex items-baseline justify-between border-t border-dashed border-line pt-2">
            <dt className="font-semibold">Total</dt>
            <dd data-testid="booking-total" className="font-display text-2xl font-bold">
              {formatCurrency(event.ticketPrice * tickets)}
            </dd>
          </div>
        </dl>

        {booking.isError && (
          <p role="alert" className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {getErrorMessage(booking.error)}
          </p>
        )}

        <button type="submit" className="btn-primary mt-6 w-full py-3" disabled={booking.isPending}>
          {booking.isPending ? 'Booking…' : 'Confirm booking'}
        </button>
      </form>
    </Modal>
  );
}
