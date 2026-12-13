import clsx from 'clsx';
import { Clock, MapPin, Ticket } from 'lucide-react';
import { CATEGORY_META } from '../lib/categories';
import { bookingBlockReason } from '../lib/eventRules';
import { dateParts, formatCurrency, formatTime } from '../lib/format';
import type { EventItem } from '../types';
import { CategoryBadge } from './CategoryBadge';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

/** An event shown as a ticket: coloured date stub on the left, details on the right. */
export function EventCard({ event, onBook }: EventCardProps) {
  const blockedReason = bookingBlockReason(event);
  const { day, month, weekday } = dateParts(event.dateTime);
  const fewLeft = !blockedReason && event.seatsAvailable <= 20;

  return (
    <article
      aria-label={event.name}
      className={clsx(
        'fade-up flex overflow-hidden rounded-2xl bg-card shadow-ticket transition-transform hover:-translate-y-0.5',
        blockedReason && 'opacity-75',
      )}
    >
      <div
        className={clsx(
          'flex w-20 shrink-0 flex-col items-center justify-center gap-0.5 text-white sm:w-24',
          CATEGORY_META[event.category].color,
        )}
      >
        <span className="text-[11px] font-semibold tracking-widest opacity-80">{month}</span>
        <span className="font-display text-3xl font-bold leading-none sm:text-4xl">{day}</span>
        <span className="text-[11px] font-medium opacity-80">{weekday}</span>
      </div>

      <div className="ticket-notch flex min-w-0 flex-1 flex-col gap-3 border-l-2 border-dashed border-line p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <CategoryBadge category={event.category} />
          <span className="font-mono text-[11px] text-ink-soft/70">{event.code}</span>
        </div>

        <h3 className="line-clamp-2 text-lg font-bold leading-snug">{event.name}</h3>

        <ul className="space-y-1 text-sm text-ink-soft">
          <li className="flex items-center gap-1.5">
            <MapPin className="size-4 shrink-0" aria-hidden />
            <span className="truncate">{event.venue}</span>
          </li>
          <li className="flex items-center gap-1.5">
            <Clock className="size-4 shrink-0" aria-hidden />
            {formatTime(event.dateTime)}
          </li>
        </ul>

        <div className="mt-auto flex items-end justify-between gap-3 pt-1">
          <div>
            <p className="font-display text-xl font-bold">{formatCurrency(event.ticketPrice)}</p>
            <p className={clsx('text-xs font-medium', fewLeft ? 'text-accent' : 'text-ink-soft')}>
              {event.seatsAvailable > 0 ? `${event.seatsAvailable} seats left` : 'No seats left'}
            </p>
          </div>
          <button
            type="button"
            className={blockedReason ? 'btn bg-line text-ink-soft' : 'btn-primary'}
            disabled={Boolean(blockedReason)}
            onClick={() => onBook(event)}
          >
            {!blockedReason && <Ticket className="size-4" aria-hidden />}
            {blockedReason ?? 'Book'}
          </button>
        </div>
      </div>
    </article>
  );
}
