import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { cancelBookingHandler, myBookingsHandler } from './booking.controller.js';

export const bookingRouter = Router();

bookingRouter.use(authenticate);

bookingRouter.get('/me', myBookingsHandler);
bookingRouter.post('/:id/cancel', cancelBookingHandler);
