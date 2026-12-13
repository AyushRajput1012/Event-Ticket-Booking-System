import { AlertTriangle } from 'lucide-react';
import { getErrorMessage } from '../lib/apiClient';

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-3xl bg-red-50 px-6 py-12 text-center text-red-800">
      <AlertTriangle className="size-8" aria-hidden />
      <p className="font-medium">{getErrorMessage(error)}</p>
      {onRetry && (
        <button type="button" className="btn-ghost" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}
