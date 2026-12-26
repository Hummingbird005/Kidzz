export default function Loading() {
  return (
    <div className="container-page space-y-6 py-12" role="status" aria-label="Se încarcă">
      <div className="skeleton h-40" />
      <div className="grid gap-6 md:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-64" />)}</div>
    </div>
  );
}
