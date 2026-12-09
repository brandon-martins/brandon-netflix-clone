/** An error message with a button to try the request again. */
export default function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-lg border border-white/10 bg-surface-raised p-4 sm:flex-row sm:items-center"
    >
      <p className="text-sm text-ink-muted">{message}</p>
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
