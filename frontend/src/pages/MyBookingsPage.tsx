import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { CalendarDays, MapPin, TicketX } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { cancelBooking, fetchMyBookings } from '../api/bookings';
import { queryKeys } from '../api/queryKeys';
import { CategoryBadge } from '../components/CategoryBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { CardSkeletons } from '../components/Skeletons';
import { getErrorMessage } from '../lib/apiClient';
import { canCancelBooking, hasStarted } from '../lib/eventRules';
import { formatCurrency, formatDateTime } from '../lib/format';
import type { Booking } from '../types';

export function MyBookingsPage() {
  const queryClient = useQueryClient();
  const [toCancel, setToCancel] = useState<Booking | null>(null);

  const { data: bookings, isPending, isError, error, refetch } = useQuery({
    queryKey: queryKeys.myBookings,
    queryFn: fetchMyBookings,
  });

  const cancel = useMutation({
    mutationFn: (id: string) => cancelBooking(id),
    onSuccess: async () => {
      toast.success('Booking cancelled — your tickets were released');
      setToCancel(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.myBookings }),
        queryClient.invalidateQueries({ queryKey: queryKeys.events }),
      ]);
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-4xl font-extrabold">My bookings</h1>
        <p className="mt-1 text-ink-soft">Your tickets, past and upcoming.</p>
      </header>

      {isPending ? (
        <CardSkeletons count={3} />
      ) : isError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : bookings.length === 0 ? (
        <EmptyState icon={TicketX} title="No bookings yet">
          <Link to="/" className="font-semibold text-accent hover:underline">
            Browse events
          </Link>{' '}
          and grab your first ticket.
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {bookings.map((booking) => (
            <li key={booking.id}>
              <BookingCard booking={booking} onCancel={() => setToCancel(booking)} />
            </li>
          ))}
        </ul>
      )}

      {toCancel && (
        <ConfirmDialog
          title="Cancel this booking?"
          message={
            <>
              Your {toCancel.tickets} ticket{toCancel.tickets > 1 ? 's' : ''} for <strong>{toCancel.event.name}</strong> will be
              released. This can’t be undone.
            </>
          }
          confirmLabel="Yes, cancel"
          danger
          pending={cancel.isPending}
          onConfirm={() => cancel.mutate(toCancel.id)}
          onClose={() => setToCancel(null)}
        />
      )}
    </div>
  );
}

function BookingCard({ booking, onCancel }: { booking: Booking; onCancel: () => void }) {
  const { event } = booking;
  const cancelled = booking.status === 'CANCELLED';
  const past = hasStarted(event);
  const status = cancelled ? 'Cancelled' : past ? 'Attended' : 'Confirmed';

  return (
    <article
      aria-label={`Booking for ${event.name}`}
      className={clsx('fade-up flex flex-col gap-4 rounded-2xl bg-card p-5 shadow-ticket sm:flex-row sm:items-center', cancelled && 'opacity-70')}
    >
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <CategoryBadge category={event.category} />
          <span
            className={clsx(
              'rounded-full px-2.5 py-1 text-xs font-semibold',
              cancelled ? 'bg-red-100 text-red-700' : past ? 'bg-line text-ink-soft' : 'bg-emerald-100 text-emerald-800',
            )}
          >
            {status}
          </span>
        </div>
        <h2 className={clsx('text-xl font-bold', cancelled && 'line-through decoration-2')}>{event.name}</h2>
        <div className="flex flex-col gap-1 text-sm text-ink-soft sm:flex-row sm:gap-4">
          <span className="flex items-center gap-1.5">
            <CalendarDays className="size-4" aria-hidden /> {formatDateTime(event.dateTime)}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="size-4" aria-hidden /> {event.venue}
          </span>
        </div>
        <p className="text-xs text-ink-soft/80">Booked {formatDateTime(booking.bookedAt)}</p>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-dashed border-line pt-4 sm:flex-col sm:items-end sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6">
        <div className="sm:text-right">
          <p className="text-sm text-ink-soft">
            {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} × {formatCurrency(booking.unitPrice)}
          </p>
          <p className="font-display text-2xl font-bold">{formatCurrency(booking.totalPrice)}</p>
        </div>
        {canCancelBooking(booking) && (
          <button type="button" className="btn-ghost text-red-600 hover:border-red-600" onClick={onCancel}>
            Cancel booking
          </button>
        )}
      </div>
    </article>
  );
}
