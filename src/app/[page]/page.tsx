import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isManual } from '@/lib/catalog/manual';
const manual = isManual();
const pages: Record<
  string,
  { title: string; intro: string; sections: { title: string; text: string }[] }
> = {
  sobre: {
    title: 'Aqui, sua identidade veste bem.',
    intro:
      'BunkerPOP é o encontro entre cultura geek, inspiração militar e expressão pessoal.',
    sections: [
      {
        title: 'Um bunker de referências',
        text: 'Games, universos imaginários e estética tática dividem espaço em uma vitrine para quem gosta de vestir suas referências. Nossa proposta é aproximar você das coleções e dos anúncios oficiais da marca.',
      },
      {
        title: 'Da descoberta à compra',
        text: manual
          ? 'Aqui você pode conhecer as estampas da coleção. O site não recebe pedidos.'
          : 'Este site é uma vitrine. A escolha das opções e a finalização da compra acontecem no Mercado Livre, nas condições apresentadas em cada anúncio.',
      },
    ],
  },
  contato: {
    title: 'Vamos conversar.',
    intro:
      'Dúvidas sobre uma camiseta ou sobre uma compra? Encontre o canal certo.',
    sections: [
      {
        title: 'Sobre produtos',
        text: manual
          ? 'Consulte as fotos e os detalhes cadastrados na página de cada camiseta.'
          : 'Para medidas, materiais e disponibilidade, utilize o campo de perguntas do anúncio oficial no Mercado Livre.',
      },
      {
        title: 'Sobre uma compra',
        text: 'Acesse sua compra no Mercado Livre para conversar com o vendedor e consultar entrega, troca ou devolução. Não envie dados de pagamento por este site.',
      },
    ],
  },
  'perguntas-frequentes': {
    title: 'Antes da próxima missão.',
    intro: 'Respostas rápidas para explorar a BunkerPOP.',
    sections: manual
      ? [
          {
            title: 'Já posso comprar?',
            text: 'O site funciona como vitrine. Você pode explorar as peças e compartilhar os modelos, sem fazer pedidos por aqui.',
          },
          {
            title: 'Onde vejo as cores e os tamanhos?',
            text: 'Abra a página da camiseta para ver as fotos e as opções informadas pela BunkerPOP. A vitrine não informa estoque.',
          },
        ]
      : [
          {
            title: 'Como faço uma compra?',
            text: 'Escolha um produto real e clique em “Comprar no Mercado Livre”. Você será direcionado ao anúncio para escolher as opções e finalizar a compra.',
          },
          {
            title: 'O site recebe pagamentos?',
            text: 'Não. Pagamento, frete e finalização acontecem no Mercado Livre.',
          },
          {
            title: 'O preço é sempre o mesmo do anúncio?',
            text: 'A vitrine apresenta dados da última sincronização. Preço e disponibilidade podem mudar; confirme as condições no anúncio antes de comprar.',
          },
          {
            title: 'Como escolho o tamanho?',
            text: 'Consulte a tabela de medidas e selecione as opções disponíveis no anúncio. Não presumimos equivalência entre modelos.',
          },
          {
            title: 'O que significa modo demonstração?',
            text: 'São produtos fictícios para apresentar a experiência do site. Imagens, preços e variações são ilustrativos, e a compra fica desativada.',
          },
          {
            title: 'Como funcionam trocas e devoluções?',
            text: 'Consulte as condições da sua compra e os canais de atendimento no Mercado Livre.',
          },
        ],
  },
  privacidade: {
    title: 'Sua privacidade importa.',
    intro:
      'Esta página descreve o funcionamento desta versão da vitrine BunkerPOP.',
    sections: [
      {
        title: 'Dados e navegação',
        text: 'A vitrine não solicita cadastro de clientes, endereço ou pagamento. A busca e os filtros utilizam parâmetros na URL. A infraestrutura de hospedagem pode processar registros técnicos de acesso para operação e segurança.',
      },
      {
        title: 'Cookies e ferramentas de análise',
        text: 'Esta versão não ativa analytics, pixels publicitários ou cookies de marketing. Cookies estritamente necessários são usados apenas no acesso administrativo e na conexão com o Mercado Livre.',
      },
      {
        title: 'Serviços externos',
        text: 'Ao abrir um anúncio no Mercado Livre, você passa a utilizar um serviço externo com suas próprias políticas. Imagens de anúncios reais podem ser entregues pela infraestrutura do marketplace.',
      },
      {
        title: 'Informações comerciais e contato',
        text: 'A identificação do responsável, os canais para solicitações de privacidade e os prazos de retenção da infraestrutura devem ser confirmados pelo titular da marca antes da publicação comercial.',
      },
    ],
  },
  termos: {
    title: 'Termos de uso.',
    intro: 'Condições da vitrine digital BunkerPOP.',
    sections: [
      {
        title: 'Finalidade do site',
        text: 'A BunkerPOP apresenta produtos e, quando disponíveis, links para anúncios oficiais no Mercado Livre. Não há carrinho, checkout ou processamento de pagamentos neste site.',
      },
      {
        title: 'Informações dos produtos',
        text: manual
          ? 'A BunkerPOP cadastra as informações desta coleção manualmente. A exibição de uma peça não indica disponibilidade em estoque.'
          : 'Preços e disponibilidade refletem a última sincronização bem-sucedida e podem mudar. As condições válidas para uma compra são aquelas apresentadas no anúncio no momento da contratação.',
      },
      {
        title: 'Demonstração',
        text: 'Quando o modo demonstração está ativo, os produtos são fictícios e não constituem ofertas comerciais.',
      },
      {
        title: 'Conteúdo e publicação',
        text: 'Imagens e estampas devem ser utilizadas com autorização dos respectivos titulares. A identificação comercial e estas condições precisam ser revisadas pelo responsável pela marca antes do lançamento público.',
      },
    ],
  },
  cookies: {
    title: 'Cookies, com transparência.',
    intro:
      'A versão atual usa apenas recursos necessários para seu funcionamento.',
    sections: [
      {
        title: 'Vitrine pública',
        text: 'A BunkerPOP não instala cookies de analytics ou publicidade nesta versão. Não há Meta Pixel ou Google Analytics ativados.',
      },
      {
        title: 'Área administrativa',
        text: 'Cookies de sessão mantêm o administrador autenticado por até oito horas. Um cookie temporário de até dez minutos protege a conexão OAuth com o Mercado Livre. Esses cookies são HttpOnly e não ficam acessíveis ao JavaScript da página.',
      },
      {
        title: 'Mudanças futuras',
        text: 'Se ferramentas opcionais forem adicionadas, a política e os controles de consentimento deverão ser atualizados antes da ativação.',
      },
    ],
  },
};
export async function generateMetadata({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const slug = (await params).page;
  return {
    title: pages[slug]?.title ?? 'Página',
    alternates: { canonical: `/${slug}` },
  };
}
export default async function InstitutionalPage({
  params,
}: {
  params: Promise<{ page: string }>;
}) {
  const slug = (await params).page;
  const page = pages[slug];
  if (!page) notFound();
  return (
    <article className="container prose-page">
      <nav className="breadcrumbs" aria-label="Caminho de navegação">
        <Link href="/">Início</Link>
        <span>/</span>
        <span>{page.title}</span>
      </nav>
      <p className="eyebrow">BUNKERPOP / INFORMAÇÕES</p>
      <h1>{page.title}</h1>
      <p className="prose-intro">{page.intro}</p>
      {page.sections.map((s) => (
        <section key={s.title}>
          <h2>{s.title}</h2>
          <p>{s.text}</p>
        </section>
      ))}
      {slug === 'contato' &&
        (process.env.CONTACT_EMAIL ? (
          <a
            className="button button-dark"
            href={`mailto:${process.env.CONTACT_EMAIL}`}
          >
            Enviar e-mail
          </a>
        ) : (
          <p className="notice">
            O canal direto da marca ainda não foi configurado. Para anúncios
            reais, utilize o atendimento no Mercado Livre.
          </p>
        ))}
    </article>
  );
}
