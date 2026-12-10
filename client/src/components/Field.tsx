import { useId, type InputHTMLAttributes } from 'react';

/** A labelled text input with optional hint text, linked for screen readers. */
export default function Field({
  label,
  hint,
  ...props
}: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        {...props}
        className="mt-1 w-full rounded border border-white/15 bg-surface-raised px-3 py-2 text-ink placeholder:text-ink-muted focus-visible:border-white"
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
