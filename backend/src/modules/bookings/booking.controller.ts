/** HTTP layer for bookings. */
import type { Request, Response } from 'express';
import { currentUser } from '../../lib/auth.js';
import { parseIdParam, parseOrThrow } from '../../lib/validation.js';
import { eventNotFound } from '../events/event.service.js';
import { bookTicketsSchema } from './booking.schemas.js';
import * as bookingService from './booking.service.js';

export async function bookTicketsHandler(req: Request, res: Response): Promise<void> {
  const user = currentUser(req);
  const eventId = parseIdParam(req.params.id, eventNotFound);
  const { tickets } = parseOrThrow(bookTicketsSchema, req.body);
  res.status(201).json(await bookingService.bookTickets(user.id, eventId, tickets));
}

export async function myBookingsHandler(req: Request, res: Response): Promise<void> {
  res.json(await bookingService.listUserBookings(currentUser(req).id));
}

export async function cancelBookingHandler(req: Request, res: Response): Promise<void> {
  const user = currentUser(req);
  const bookingId = parseIdParam(req.params.id, bookingService.bookingNotFound);
  res.json(await bookingService.cancelBooking(user.id, bookingId));
}
