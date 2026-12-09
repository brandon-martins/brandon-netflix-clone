import { CircleAlert } from 'lucide-react';

/** An error message with a button to try the request again. */
export default function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-lg border border-error/40 bg-surface-raised p-4 sm:flex-row sm:items-center"
    >
      <p className="flex items-start gap-2 text-sm text-ink">
        <CircleAlert aria-hidden="true" size={18} className="mt-0.5 shrink-0 text-error" />
        {message}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="rounded bg-white/10 px-3 py-1.5 text-sm font-semibold hover:bg-white/20"
      >
        Retry
      </button>
    </div>
  );
}
