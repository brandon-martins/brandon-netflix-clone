/** A temporary page body for screens that are not built yet. */
export default function PagePlaceholder({ title, note }: { title: string; note: string }) {
  return (
    <section className="gutter-x pt-28">
      <div className="max-w-3xl">
        <h1 className="text-3xl font-bold">{title}</h1>
        <p className="mt-3 text-ink-muted">{note}</p>
      </div>
    </section>
  );
}
