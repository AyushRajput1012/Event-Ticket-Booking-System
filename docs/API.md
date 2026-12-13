# API Contract

Base URL: `/api` · JSON everywhere · Protected routes need `Authorization: Bearer <jwt>`.

Errors always look like:

```json
{ "error": { "code": "DUPLICATE_EVENT_CODE", "message": "Human readable message", "details": [] } }
```

| Status | Meaning |
|---|---|
| 400 | Validation failed (`VALIDATION_ERROR`) |
| 401 | Missing / invalid / expired token, bad credentials |
| 403 | Not an admin (`ADMIN_ONLY`) or not the booking owner |
| 404 | Resource not found |
| 409 | Conflict: duplicate email/event code, sold out, event started, already cancelled |

## Data shapes

```ts
User    { id, name, email, role: 'USER' | 'ADMIN', createdAt }
Event   { id, code, name, venue, category: 'CONCERT'|'CONFERENCE'|'SPORTS'|'THEATRE',
          dateTime: ISO string, ticketPrice: number (₹), seatsAvailable: number }
Booking { id, eventId, tickets, unitPrice, totalPrice, status: 'CONFIRMED'|'CANCELLED',
          bookedAt, cancelledAt | null, event: Event }
```

## Endpoints

| Method | Path | Auth | Body / Query | Success |
|---|---|---|---|---|
| POST | `/auth/register` | – | `{ name, email, password }` | 201 `{ user, token }` |
| POST | `/auth/login` | – | `{ email, password }` | 200 `{ user, token }` |
| GET | `/events` | user | – | 200 `Event[]` (upcoming, soonest first) |
| GET | `/events/search` | user | `?name&venue&category&from&to&minPrice&maxPrice` | 200 `Event[]` |
| POST | `/events` | admin | `{ code, name, venue, category, dateTime, ticketPrice, seatsAvailable }` | 201 `Event` |
| PUT | `/events/:id` | admin | any of `{ code, name, venue, category, dateTime, ticketPrice }` | 200 `Event` |
| DELETE | `/events/:id` | admin | – | 204 |
| POST | `/events/:id/book` | user | `{ tickets }` | 201 `Booking` |
| POST | `/events/:id/add-seats` | admin | `{ seats }` | 200 `Event` |
| GET | `/bookings/me` | user | – | 200 `Booking[]` (newest first) |
| POST | `/bookings/:id/cancel` | owner | – | 200 `Booking` |

Search notes: `name`/`venue` are case-insensitive partial matches; `from`/`to` are ISO date-times;
all filters combine with AND; only upcoming events are returned.
