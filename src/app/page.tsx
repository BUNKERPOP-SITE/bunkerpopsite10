import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  ArrowUpRight,
  Crosshair,
  ShieldCheck,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import { getCatalog } from '@/lib/catalog/service';
import { ProductCard } from '@/components/product-card';
export const dynamic = 'force-dynamic';
export const metadata = { alternates: { canonical: '/' } };
export default async function Home() {
  const catalog = await getCatalog();
  const products = catalog.products
    .filter((p) => !p.hidden && p.status === 'active')
    .sort((a, b) => Number(b.featured) - Number(a.featured));
  const chosen = products.find((p) => p.source === 'manual' && p.heroPhoto);
  const featured = products.find((p) => p.featured);
  const photo =
    chosen?.source === 'manual'
      ? chosen.heroPhoto
      : featured && {
          url: featured.images[0],
          alt:
            (featured.source === 'manual' && featured.photoAlts?.[0]) ||
            featured.name,
        };
  return (
    <>
      <section className="hero container">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="tiny-cross">✦</span> ESTILO SEM CAMUFLAGEM
          </div>
          <h1>
            SUA VIBE.
            <br />
            SUAS REGRAS.
            <br />
            <span>SEU BUNKER.</span>
          </h1>
          <p>
            Do universo geek à atitude militar.
            <br />
            Camisetas para vestir o que move você.
          </p>
          <Link className="button button-primary" href="/catalogo">
            Explore as camisetas <ArrowUpRight size={20} />
          </Link>
          <div className="hero-caption">
            <span>01 /</span> PERSONALIDADE NÃO VEM NO MANUAL.
          </div>
        </div>
        <div className="hero-art">
          <div className="hero-grid" />
          <span className="hero-coordinate">BKP® / INDEPENDENT SPIRIT</span>
          <span className="hero-orbit" />
          <Image
            className={photo ? 'hero-photo' : undefined}
            src={photo?.url ?? '/products/hero.svg'}
            alt={
              photo?.alt ??
              'Conceito de camiseta preta BunkerPOP com estampa geométrica roxa'
            }
            width={850}
            height={900}
            priority
            sizes="(max-width: 800px) 100vw, 55vw"
          />
          <span className="art-label">
            GEEK SOUL.
            <br />
            MILITARY ATTITUDE.
          </span>
          <div className="hero-stamp">
            BUNKER
            <br />
            <strong>ORIGINAL</strong>
            <br />
            EST. 2026
          </div>
          <span className="art-number">[ 001 — ∞ ]</span>
        </div>
      </section>
      <div className="ticker" aria-hidden="true">
        <span>VISTA SUA IDENTIDADE</span> ✦ <span>CULTURA GEEK</span> ✦{' '}
        <span>ESPÍRITO MILITAR</span> ✦ <span>ATITUDE AUTORAL</span> ✦{' '}
        <span>SEM PADRÕES</span>
      </div>
      <section className="container section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">ESCOLHA SEU TERRITÓRIO</p>
            <h2>Qual é o seu universo?</h2>
          </div>
          <span className="section-note">Duas vibes. A mesma atitude.</span>
        </div>
        <div className="collections">
          <Link
            href="/camisetas/militares"
            className="collection collection-military"
          >
            <div>
              <span className="eyebrow">01 / ESPÍRITO DE MISSÃO</span>
              <h3>
                ATITUDE
                <br />
                MILITAR.
              </h3>
              <p>Seu estilo. Seu território.</p>
              <span className="round-arrow">
                <ArrowUpRight />
              </span>
            </div>
            <Crosshair className="collection-symbol" strokeWidth={0.6} />
            <span className="collection-code">FIELD NOTES / BKP—01</span>
          </Link>
          <Link href="/camisetas/geek" className="collection collection-geek">
            <div>
              <span className="eyebrow">02 / FORA DO ÓBVIO</span>
              <h3>
                UNIVERSO
                <br />
                GEEK.
              </h3>
              <p>Referências que vestem você.</p>
              <span className="round-arrow">
                <ArrowUpRight />
              </span>
            </div>
            <span className="pixel-star" aria-hidden="true">
              ✦
            </span>
            <span className="collection-code">ALTERNATE REALITY / BKP—02</span>
          </Link>
        </div>
      </section>
      <section className="container section products-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">NA NOSSA MIRA</p>
            <h2>Escolhas do bunker.</h2>
          </div>
          <Link className="underlined-link" href="/catalogo">
            Ver todas as camisetas <ArrowRight size={18} />
          </Link>
        </div>
        {products.length ? (
          <div className="product-grid">
            {products.slice(0, 4).map((p) => (
              <ProductCard product={p} stale={catalog.stale} key={p.id} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>
              {catalog.unavailable
                ? 'Estamos preparando a vitrine.'
                : 'Novidades a caminho.'}
            </h3>
            <p>Volte em breve para explorar a coleção.</p>
          </div>
        )}
      </section>
      <section className="manifesto">
        <div className="container manifesto-grid">
          <div className="eyebrow">
            MAIS QUE UMA ESTAMPA. <Sparkles size={22} />
          </div>
          <div>
            <h2>
              Suas referências.
              <br />
              Sua história.
              <br />
              <span>No peito.</span>
            </h2>
            <p>
              A BunkerPOP é um ponto de encontro entre universos. Cultura geek,
              inspiração militar e liberdade para vestir suas próprias ideias.
            </p>
            <Link className="underlined-link" href="/sobre">
              Conheça a BunkerPOP <ArrowUpRight size={19} />
            </Link>
          </div>
          <span className="manifesto-star" aria-hidden="true">
            ✦
          </span>
        </div>
      </section>
      {catalog.mode !== 'manual' && (
        <section className="container section how-to">
          <div>
            <p className="eyebrow">DA VITRINE PARA VOCÊ</p>
            <h2>Encontrou sua próxima camiseta?</h2>
            <p>A inspiração começa aqui. A compra acontece no Mercado Livre.</p>
          </div>
          <div className="steps">
            <div>
              <SearchIcon />
              <h3>01. Explore</h3>
              <p>Encontre a estampa que combina com você.</p>
            </div>
            <div>
              <ExternalLink size={25} />
              <h3>02. Confira</h3>
              <p>Abra o anúncio oficial e veja todas as condições.</p>
            </div>
            <div>
              <ShieldCheck size={25} />
              <h3>03. Finalize</h3>
              <p>Escolha as opções e conclua no Mercado Livre.</p>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
function SearchIcon() {
  return <Crosshair size={25} />;
}
