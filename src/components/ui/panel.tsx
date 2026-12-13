export function Panel({ title, hint, children, className = "" }: { title: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`spotlight min-w-0 rounded-2xl border border-line bg-white p-5 sm:p-6 ${className}`}>
      <h2 className="text-base font-bold">{title}</h2>
      {hint && <p className="mb-5 mt-0.5 text-xs text-charcoal/60">{hint}</p>}
      {!hint && <div className="mb-5" />}
      {children}
    </section>
  );
}
