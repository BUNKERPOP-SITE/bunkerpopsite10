'use client';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="container empty-state">
      <p className="eyebrow">PAUSA NA MISSÃO</p>
      <h1>Não conseguimos carregar esta página.</h1>
      <p>Tente novamente em instantes.</p>
      <button className="button button-dark" onClick={reset}>
        Tentar novamente
      </button>
    </div>
  );
}
