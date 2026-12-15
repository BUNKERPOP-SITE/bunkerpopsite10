import Link from 'next/link';
import { ArrowUpRight, Search, ShieldCheck } from 'lucide-react';
import { Brand } from './brand';
import { getCatalog } from '@/lib/catalog/service';
import { isManual } from '@/lib/catalog/manual';

export async function Header() {
  const catalog = await getCatalog();
  return (
    <>
      <div className="topbar" role="region" aria-label="Informações de compra">
        <span>UNIVERSO GEEK. ESPÍRITO LIVRE.</span>
        <span>
          {catalog.mode === 'manual' ? (
            'COLEÇÃO BUNKERPOP'
          ) : (
            <>
              <ShieldCheck size={13} /> Compras finalizadas no Mercado Livre
            </>
          )}
        </span>
      </div>
      <header className="header container">
        <Brand />
        <nav aria-label="Navegação principal">
          <Link href="/catalogo">Todas as camisetas</Link>
          <Link href="/camisetas/militares">Militar</Link>
          <Link href="/camisetas/geek">Geek</Link>
          <Link href="/catalogo?sort=newest">
            Novidades <span className="nav-dot" />
          </Link>
        </nav>
        <form action="/catalogo" className="header-search" role="search">
          <label className="sr-only" htmlFor="header-search">
            Buscar camisetas
          </label>
          <input
            id="header-search"
            name="q"
            placeholder="Qual é a sua vibe?"
            maxLength={120}
          />
          <button aria-label="Buscar">
            <Search size={19} />
          </button>
        </form>
        <Link
          href="/catalogo"
          className="mobile-search"
          aria-label="Explorar catálogo"
        >
          <Search size={22} />
        </Link>
      </header>
      {catalog.mode === 'demo' && (
        <div className="demo-bar" role="region" aria-label="Aviso da vitrine">
          MODO DEMONSTRAÇÃO · Produtos, imagens e preços ilustrativos. Compras
          desativadas.
        </div>
      )}
      {catalog.mode !== 'demo' && (catalog.stale || catalog.unavailable) && (
        <div className="demo-bar" role="region" aria-label="Aviso da vitrine">
          {catalog.unavailable
            ? 'Catálogo temporariamente indisponível. Tente novamente mais tarde.'
            : 'Estamos atualizando o catálogo. Consulte preço e disponibilidade no Mercado Livre.'}
        </div>
      )}
    </>
  );
}
export function Footer() {
  const email = process.env.CONTACT_EMAIL;
  const instagram = process.env.INSTAGRAM_URL;
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <Brand />
          <p>
            Para quem carrega suas referências
            <br />
            no peito. E personalidade de sobra.
          </p>
        </div>
        <div>
          <h2>Explore</h2>
          <Link href="/catalogo">Todas as camisetas</Link>
          <Link href="/camisetas/militares">Coleção militar</Link>
          <Link href="/camisetas/geek">Universo geek</Link>
          <Link href="/camisetas/autorais">Estampas autorais</Link>
        </div>
        <div>
          <h2>A BunkerPOP</h2>
          <Link href="/sobre">Nossa história</Link>
          <Link href="/perguntas-frequentes">Perguntas frequentes</Link>
          <Link href="/contato">Fale com a gente</Link>
          {instagram?.startsWith('https://www.instagram.com/') && (
            <a href={instagram} target="_blank" rel="noopener noreferrer">
              Instagram <ArrowUpRight size={12} />
            </a>
          )}
        </div>
        <div>
          {isManual() ? (
            <>
              <h2>Coleção em exposição.</h2>
              <p>
                Veja os detalhes de cada camiseta e compartilhe suas estampas
                favoritas.
              </p>
            </>
          ) : (
            <>
              <h2>Compra no seu ritmo.</h2>
              <p>
                Explore aqui. Confira as condições e finalize sua compra no
                anúncio oficial do Mercado Livre.
              </p>
            </>
          )}
          {email && <a href={`mailto:${email}`}>{email}</a>}
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} BunkerPOP</span>
        <div>
          <Link href="/privacidade">Privacidade</Link>
          <Link href="/termos">Termos de uso</Link>
          <Link href="/cookies">Cookies</Link>
        </div>
        <span>FEITO PARA SER VOCÊ. ↗</span>
      </div>
    </footer>
  );
}
