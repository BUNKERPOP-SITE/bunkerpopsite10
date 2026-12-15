export default function LoadingState() {
  return (
    <div
      className="container loading-state"
      role="status"
      aria-label="Carregando conteúdo"
    >
      <div className="skeleton skeleton-title" />
      <div className="product-grid">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="skeleton skeleton-card" />
        ))}
      </div>
      <span className="sr-only">Carregando conteúdo…</span>
    </div>
  );
}
