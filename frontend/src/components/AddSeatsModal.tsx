import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { addSeats } from '../api/events';
import { queryKeys } from '../api/queryKeys';
import { getErrorMessage } from '../lib/apiClient';
import type { EventItem } from '../types';
import { Modal } from './Modal';

export function AddSeatsModal({ event, onClose }: { event: EventItem; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [seats, setSeats] = useState('');
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (count: number) => addSeats(event.id, count),
    onSuccess: async (updated) => {
      toast.success(`${updated.name} now has ${updated.seatsAvailable} seats`);
      await queryClient.invalidateQueries({ queryKey: queryKeys.events });
      onClose();
    },
  });

  return (
    <Modal title="Add seats" description={`${event.name} · currently ${event.seatsAvailable} seats`} onClose={onClose} size="sm">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const count = Number(seats);
          if (!Number.isInteger(count) || count < 1) {
            setError('Enter a whole number of at least 1');
            return;
          }
          setError(null);
          mutation.mutate(count);
        }}
      >
        <label htmlFor="seats-to-add" className="field-label">
          Seats to add
        </label>
        <input id="seats-to-add" type="number" min={1} step={1} className="input" value={seats} onChange={(e) => setSeats(e.target.value)} autoFocus />
        {error && <p className="field-error">{error}</p>}
        {mutation.isError && (
          <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {getErrorMessage(mutation.error)}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={mutation.isPending}>
            {mutation.isPending ? 'Adding…' : 'Add seats'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
