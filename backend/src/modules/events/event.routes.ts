import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireAdmin } from '../../middleware/requireAdmin.js';
import { bookTicketsHandler } from '../bookings/booking.controller.js';
import {
  addSeatsHandler,
  createEventHandler,
  deleteEventHandler,
  listEventsHandler,
  searchEventsHandler,
  updateEventHandler,
} from './event.controller.js';

export const eventRouter = Router();

// Every event endpoint requires a logged-in user.
eventRouter.use(authenticate);

eventRouter.get('/', listEventsHandler);
eventRouter.get('/search', searchEventsHandler);

eventRouter.post('/', requireAdmin, createEventHandler);
eventRouter.put('/:id', requireAdmin, updateEventHandler);
eventRouter.delete('/:id', requireAdmin, deleteEventHandler);
eventRouter.post('/:id/add-seats', requireAdmin, addSeatsHandler);

// Any logged-in user can book tickets.
eventRouter.post('/:id/book', bookTicketsHandler);
