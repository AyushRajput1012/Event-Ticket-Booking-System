import { useQuery } from '@tanstack/react-query';
import { CalendarX2 } from 'lucide-react';
import { useState } from 'react';
import { fetchUpcomingEvents, searchEvents } from '../api/events';
import { queryKeys } from '../api/queryKeys';
import { BookingModal } from '../components/BookingModal';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';
import { EventCard } from '../components/EventCard';
import { SearchFilters } from '../components/SearchFilters';
import { CardSkeletons } from '../components/Skeletons';
import { useAuth } from '../context/AuthContext';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { EMPTY_FILTERS, type EventFilters, type EventItem } from '../types';

export function EventsPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState<EventFilters>(EMPTY_FILTERS);
  const [bookingEvent, setBookingEvent] = useState<EventItem | null>(null);
  const debouncedFilters = useDebouncedValue(filters, 300);
  const isSearching = Object.values(debouncedFilters).some(Boolean);

  const { data: events, isPending, isError, error, refetch } = useQuery({
    queryKey: isSearching ? queryKeys.eventSearch(debouncedFilters) : queryKeys.events,
    queryFn: () => (isSearching ? searchEvents(debouncedFilters) : fetchUpcomingEvents()),
    placeholderData: (previous) => previous,
  });

  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm font-semibold text-accent">Hi {user?.name?.split(' ')[0]} 👋</p>
        <h1 className="mt-1 text-4xl font-extrabold sm:text-5xl">What are you catching next?</h1>
      </header>

      <SearchFilters value={filters} onChange={setFilters} />

      {isPending ? (
        <CardSkeletons />
      ) : isError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : events.length === 0 ? (
        <EmptyState icon={CalendarX2} title={isSearching ? 'No events found' : 'No upcoming events'}>
          {isSearching ? 'Try a different search or clear some filters.' : 'Check back soon — new events are added regularly.'}
        </EmptyState>
      ) : (
        <>
          <p className="text-sm text-ink-soft">
            {events.length} {events.length === 1 ? 'event' : 'events'}
            {isSearching ? ' match your search' : ' coming up'}
          </p>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event.id} event={event} onBook={setBookingEvent} />
            ))}
          </div>
        </>
      )}

      {bookingEvent && <BookingModal event={bookingEvent} onClose={() => setBookingEvent(null)} />}
    </div>
  );
}
