/**
 * Shapes of the data exchanged with the backend API.
 * Money values are in rupees; dates are ISO-8601 strings.
 */
export type Role = 'USER' | 'ADMIN';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface Session {
  user: AuthUser;
  token: string;
}

export const CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface EventItem {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: Category;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

/** Payload for creating an event (admin). */
export type EventInput = Omit<EventItem, 'id'>;
/** Payload for updating an event's details (admin). Seats are changed via "add seats". */
export type EventUpdateInput = Partial<Omit<EventItem, 'id' | 'seatsAvailable'>>;

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface Booking {
  id: string;
  eventId: string;
  tickets: number;
  /** Ticket price at the moment of booking. */
  unitPrice: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  event: EventItem;
}

/** Search filters; empty strings mean "not set". */
export interface EventFilters {
  name: string;
  venue: string;
  category: Category | '';
  from: string;
  to: string;
  minPrice: string;
  maxPrice: string;
}

export const EMPTY_FILTERS: EventFilters = {
  name: '',
  venue: '',
  category: '',
  from: '',
  to: '',
  minPrice: '',
  maxPrice: '',
};
