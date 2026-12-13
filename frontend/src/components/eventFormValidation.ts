import type { Category } from '../types';

export interface EventFormValues {
  code: string;
  name: string;
  venue: string;
  category: Category | '';
  dateTime: string;
  ticketPrice: string;
  seatsAvailable: string;
}

export type EventFormErrors = Partial<Record<keyof EventFormValues, string>>;

/** Client-side checks mirroring the API rules; the API validates again. */
export function validateEventForm(values: EventFormValues, isEdit: boolean): EventFormErrors {
  const errors: EventFormErrors = {};
  if (!values.code.trim()) errors.code = 'Event code is required';
  else if (!/^[A-Za-z0-9-]{2,30}$/.test(values.code.trim())) errors.code = 'Use 2-30 letters, numbers or dashes';
  if (!values.name.trim()) errors.name = 'Event name is required';
  if (!values.venue.trim()) errors.venue = 'Venue is required';
  if (!values.category) errors.category = 'Choose a category';
  if (!values.dateTime) errors.dateTime = 'Date and time are required';
  const price = Number(values.ticketPrice);
  if (values.ticketPrice === '' || Number.isNaN(price) || price < 0) errors.ticketPrice = 'Enter a price of 0 or more';
  if (!isEdit) {
    const seats = Number(values.seatsAvailable);
    if (values.seatsAvailable === '' || !Number.isInteger(seats) || seats < 0) {
      errors.seatsAvailable = 'Enter a whole number of 0 or more';
    }
  }
  return errors;
}

