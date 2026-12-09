/** A temporary page body for screens that are not built yet. */
export default function PagePlaceholder({ title, note }: { title: string; note: string }) {
  return (
    <section className="mx-auto max-w-3xl px-4 pt-28 sm:px-6">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="mt-3 text-ink-muted">{note}</p>
    </section>
  );
}
