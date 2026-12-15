import Link from 'next/link';
export function Brand() {
  return (
    <Link className="brand" href="/">
      <span className="brand-mark" aria-hidden="true">
        B<span>✦</span>
      </span>
      <span>
        BUNKER<span className="brand-pop">POP</span>
        <small>VISTA SUA IDENTIDADE.</small>
      </span>
    </Link>
  );
}
