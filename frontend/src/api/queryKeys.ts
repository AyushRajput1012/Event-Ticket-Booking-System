import type { EventFilters } from '../types';

/** Central react-query keys so invalidation stays consistent. */
export const queryKeys = {
  events: ['events'] as const,
  eventSearch: (filters: EventFilters) => ['events', 'search', filters] as const,
  myBookings: ['bookings', 'me'] as const,
};
