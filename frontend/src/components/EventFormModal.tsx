import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { createEvent, updateEvent } from '../api/events';
import { queryKeys } from '../api/queryKeys';
import { getErrorMessage } from '../lib/apiClient';
import { CATEGORY_META } from '../lib/categories';
import { fromDateTimeLocal, toDateTimeLocal } from '../lib/format';
import { CATEGORIES, type Category, type EventItem } from '../types';
import { Modal } from './Modal';
import { validateEventForm, type EventFormErrors, type EventFormValues } from './eventFormValidation';

interface EventFormModalProps {
  /** When provided the form edits this event, otherwise it creates a new one. */
  event?: EventItem;
  onClose: () => void;
}

export function EventFormModal({ event, onClose }: EventFormModalProps) {
  const isEdit = Boolean(event);
  const queryClient = useQueryClient();
  const [errors, setErrors] = useState<EventFormErrors>({});
  const [values, setValues] = useState<EventFormValues>(() => ({
    code: event?.code ?? '',
    name: event?.name ?? '',
    venue: event?.venue ?? '',
    category: event?.category ?? '',
    dateTime: event ? toDateTimeLocal(event.dateTime) : '',
    ticketPrice: event ? String(event.ticketPrice) : '',
    seatsAvailable: event ? String(event.seatsAvailable) : '',
  }));

  const save = useMutation({
    mutationFn: () => {
      const details = {
        code: values.code.trim().toUpperCase(),
        name: values.name.trim(),
        venue: values.venue.trim(),
        category: values.category as Category,
        dateTime: fromDateTimeLocal(values.dateTime),
        ticketPrice: Number(values.ticketPrice),
      };
      return event
        ? updateEvent(event.id, details)
        : createEvent({ ...details, seatsAvailable: Number(values.seatsAvailable) });
    },
    onSuccess: async (saved) => {
      toast.success(isEdit ? `Updated ${saved.name}` : `Created ${saved.name}`);
      await queryClient.invalidateQueries({ queryKey: queryKeys.events });
      onClose();
    },
  });

  const update = (key: keyof EventFormValues) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const found = validateEventForm(values, isEdit);
    setErrors(found);
    if (Object.keys(found).length === 0) save.mutate();
  };

  const field = (key: keyof EventFormValues, label: string, input: React.ReactNode, className = '') => (
    <div className={className}>
      <label htmlFor={`event-${key}`} className="field-label">
        {label}
      </label>
      {input}
      {errors[key] && <p className="field-error">{errors[key]}</p>}
    </div>
  );

  return (
    <Modal title={isEdit ? 'Edit event' : 'New event'} onClose={onClose} size="lg">
      <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        {field('code', 'Event code', <input id="event-code" className="input font-mono uppercase" placeholder="SUNBURN-27" value={values.code} onChange={update('code')} />)}
        {field(
          'category',
          'Category',
          <select id="event-category" className="input" value={values.category} onChange={update('category')}>
            <option value="">Select…</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_META[c].label}
              </option>
            ))}
          </select>,
        )}
        {field('name', 'Event name', <input id="event-name" className="input" value={values.name} onChange={update('name')} />, 'sm:col-span-2')}
        {field('venue', 'Venue', <input id="event-venue" className="input" value={values.venue} onChange={update('venue')} />, 'sm:col-span-2')}
        {field('dateTime', 'Date & time', <input id="event-dateTime" type="datetime-local" className="input" value={values.dateTime} onChange={update('dateTime')} />)}
        {field('ticketPrice', 'Ticket price (₹)', <input id="event-ticketPrice" type="number" min={0} step="0.01" className="input" value={values.ticketPrice} onChange={update('ticketPrice')} />)}
        {!isEdit &&
          field('seatsAvailable', 'Seats available', <input id="event-seatsAvailable" type="number" min={0} step={1} className="input" value={values.seatsAvailable} onChange={update('seatsAvailable')} />)}
        {isEdit && (
          <p className="self-end text-xs text-ink-soft sm:pb-3">
            Seats: <strong>{event?.seatsAvailable}</strong> — use “Add seats” to increase.
          </p>
        )}

        {save.isError && (
          <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">
            {getErrorMessage(save.error)}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={save.isPending}>
            {save.isPending ? 'Saving…' : isEdit ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
