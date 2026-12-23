/** Stands where a form would be, so a visitor learns that the demo is read-only before typing anything. */
export function ReadOnlyNote({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-rule p-6 sm:p-8">
      <h2 className="display text-4xl">{title}</h2>
      <p className="mt-3 max-w-[60ch] text-lg">{children}</p>
    </section>
  );
}
