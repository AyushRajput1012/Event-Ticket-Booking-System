import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarPlus, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { deleteEvent, fetchUpcomingEvents } from '../api/events';
import { queryKeys } from '../api/queryKeys';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { CategoryBadge } from '../components/CategoryBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { EventFormModal } from '../components/EventFormModal';
import { getErrorMessage } from '../lib/apiClient';
import { formatCurrency, formatDateTime } from '../lib/format';
import type { EventItem } from '../types';

type Dialog =
  | { type: 'create' }
  | { type: 'edit'; event: EventItem }
  | { type: 'seats'; event: EventItem }
  | { type: 'delete'; event: EventItem }
  | null;

export function AdminPage() {
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = () => setDialog(null);

  const { data: events, isPending, isError, error, refetch } = useQuery({
    queryKey: queryKeys.events,
    queryFn: fetchUpcomingEvents,
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteEvent(id),
    onSuccess: async () => {
      toast.success('Event deleted');
      close();
      await queryClient.invalidateQueries({ queryKey: queryKeys.events });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const totalSeats = events?.reduce((sum, e) => sum + e.seatsAvailable, 0) ?? 0;
  const soldOut = events?.filter((e) => e.seatsAvailable === 0).length ?? 0;

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-accent">Admin</p>
          <h1 className="text-4xl font-extrabold">Manage events</h1>
        </div>
        <button type="button" className="btn-primary" onClick={() => setDialog({ type: 'create' })}>
          <Plus className="size-4" aria-hidden /> New event
        </button>
      </header>

      <dl className="grid gap-4 sm:grid-cols-3">
        <Stat label="Upcoming events" value={events?.length ?? '–'} />
        <Stat label="Seats available" value={events ? totalSeats.toLocaleString('en-IN') : '–'} />
        <Stat label="Sold out" value={events ? soldOut : '–'} />
      </dl>

      {isPending ? (
        <div className="h-48 animate-pulse rounded-2xl bg-card shadow-ticket" aria-busy="true" aria-label="Loading" />
      ) : isError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : events.length === 0 ? (
        <EmptyState icon={CalendarPlus} title="No events yet">
          Create your first event with the “New event” button.
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-card shadow-ticket">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-line text-xs tracking-wider text-ink-soft uppercase">
              <tr>
                <th className="px-5 py-3 font-semibold">Event</th>
                <th className="px-5 py-3 font-semibold">Code</th>
                <th className="px-5 py-3 font-semibold">Date</th>
                <th className="px-5 py-3 text-right font-semibold">Price</th>
                <th className="px-5 py-3 text-right font-semibold">Seats</th>
                <th className="px-5 py-3 text-right font-semibold">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {events.map((event) => (
                <tr key={event.id} aria-label={event.name} className="hover:bg-paper/60">
                  <td className="px-5 py-4">
                    <p className="font-semibold">{event.name}</p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-ink-soft">
                      <CategoryBadge category={event.category} className="py-0.5" />
                      <span className="truncate">{event.venue}</span>
                    </div>
                  </td>
                  <td className="px-5 py-4 font-mono text-xs">{event.code}</td>
                  <td className="px-5 py-4 whitespace-nowrap text-ink-soft">{formatDateTime(event.dateTime)}</td>
                  <td className="px-5 py-4 text-right font-medium">{formatCurrency(event.ticketPrice)}</td>
                  <td className="px-5 py-4 text-right">
                    <span className={event.seatsAvailable === 0 ? 'font-semibold text-red-600' : 'font-semibold'}>{event.seatsAvailable}</span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-1.5">
                      <button type="button" className="icon-btn" aria-label={`Add seats to ${event.name}`} title="Add seats" onClick={() => setDialog({ type: 'seats', event })}>
                        <Users className="size-4" />
                      </button>
                      <button type="button" className="icon-btn" aria-label={`Edit ${event.name}`} title="Edit" onClick={() => setDialog({ type: 'edit', event })}>
                        <Pencil className="size-4" />
                      </button>
                      <button type="button" className="icon-btn hover:border-red-600 hover:text-red-600" aria-label={`Delete ${event.name}`} title="Delete" onClick={() => setDialog({ type: 'delete', event })}>
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {dialog?.type === 'create' && <EventFormModal onClose={close} />}
      {dialog?.type === 'edit' && <EventFormModal event={dialog.event} onClose={close} />}
      {dialog?.type === 'seats' && <AddSeatsModal event={dialog.event} onClose={close} />}
      {dialog?.type === 'delete' && (
        <ConfirmDialog
          title="Delete event?"
          message={
            <>
              <strong>{dialog.event.name}</strong> and all of its bookings will be permanently removed.
            </>
          }
          confirmLabel="Delete"
          danger
          pending={remove.isPending}
          onConfirm={() => remove.mutate(dialog.event.id)}
          onClose={close}
        />
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-2xl bg-card p-5 shadow-ticket">
      <dt className="text-xs font-semibold tracking-wider text-ink-soft uppercase">{label}</dt>
      <dd className="mt-1 font-display text-3xl font-bold">{value}</dd>
    </div>
  );
}
