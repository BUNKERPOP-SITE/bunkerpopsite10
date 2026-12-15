import Link from 'next/link';
export default function NotFound() {
  return (
    <div className="container empty-state not-found">
      <p className="eyebrow">404 / FORA DO RADAR</p>
      <h1>
        Esse território
        <br />
        ainda não foi mapeado.
      </h1>
      <p>Mas tem muita coisa boa esperando no catálogo.</p>
      <Link className="button button-dark" href="/catalogo">
        Explorar camisetas ↗
      </Link>
    </div>
  );
}
