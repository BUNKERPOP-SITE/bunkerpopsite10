# Integração Mercado Livre

## Preparar

1. Criar a aplicação oficial para Mercado Livre e habilitar PKCE.
2. Cadastrar exatamente a URL HTTPS de retorno de produção `/api/mercadolivre/callback`.
3. Solicitar somente permissões necessárias de leitura e acesso offline. O código não modifica anúncios.
4. Configurar os valores server-side de `.env.example`, incluindo o ID numérico do vendedor esperado.
5. Aplicar a migração, abrir `/admin`, conectar e sincronizar.

Confirmar a compatibilidade da aplicação e da conta em ambiente real. Restrições de conta, permissões, descrição, variações ou mudanças de API podem exigir ajustes. Não se declara validação real usando fixtures.

## Catálogo manual

Com `CATALOG_MODE=manual`, use **Conectar Mercado Livre** e depois **Sincronizar agora** em `/admin`. A sincronização cadastra anúncios ativos novos como peças ocultas, com endereço baseado no ID do anúncio, título, descrição, preço, variações e até oito fotos hospedadas pelo Mercado Livre. A lista e os cadastros são salvos na mesma transação. O painel mostra os totais da última busca. Anúncios sem link válido ou incompatíveis com o cadastro são ignorados. Peças existentes são preservadas pelo endereço ou vínculo com o anúncio. Uma peça excluída pode voltar como oculta na próxima sincronização.

Anúncios que diferem apenas pelo tamanho (PP, P, M, G, GG ou XG), com o mesmo preço e cores, entram como uma peça com os tamanhos disponíveis. O título mantém a estampa e perde o tamanho isolado. Na próxima sincronização, rascunhos importados equivalentes ficam agrupados na lista, sem excluir os registros. Um cadastro manual vinculado tem prioridade e mantém as variações definidas no painel. A peça usa um link principal para o Mercado Livre.

Em **Gerenciar produtos**, revise a peça e desmarque **Ocultar da vitrine** para publicar. Para vincular uma peça existente, escolha o anúncio em **Controle interno** e salve. O seletor mostra o preço e a disponibilidade da última sincronização. Só o link é copiado para a peça. A vitrine continua usando o cadastro local. Se um anúncio sair do catálogo sincronizado, revise o link salvo na peça. O cron ignora o modo manual até a primeira conexão.

## Autorização

OAuth usa `state` aleatório e PKCE S256, com verifier em cookie criptografado, HttpOnly, SameSite=Lax e validade de dez minutos. O callback exige sessão administrativa válida. A conta é vinculada ao vendedor esperado e, após a primeira conexão, ao vendedor persistido.

Access e refresh tokens são criptografados com AES-256-GCM e gravados no banco. A renovação ocorre perto da expiração, durante sincronização, usando lease distribuído. Antes de consumir o refresh token, um marcador durável exige reautorização; ele é limpo apenas depois que os novos tokens foram salvos. Assim, falha de rede ou interrupção durante a troca não causa replay automático de token de uso único. Nessa situação, reconectar a conta.

## Recursos e consistência

- `GET /users/{id}/items/search?search_type=scan&status=active`: scan completo de IDs.
- `GET /items/bulk?ids=...`: lotes com contrato atual `status_code`, `id`, `body`.
- `GET /items/{id}/description`: descrição textual, sem renderizar HTML externo.
- `POST /oauth/token`: autorização e renovação; única operação de escrita externa.

O endpoint antigo `/items?ids=` foi substituído na documentação oficial, com prazo de migração em outubro de 2026. [Busca de itens e contrato bulk](https://developers.mercadolivre.com.br/pt_br/escolha-tipo-de-servico/itens-e-buscas).

Retentativas limitadas a três GETs para erro de rede, 429 e 5xx, respeitando Retry-After dentro do orçamento. Tokens nunca recebem retentativa automática. Respostas incompletas, varredura repetida, moeda incompatível ou imagens inválidas abortam a atualização inteira. O último erro é armazenado como código seguro e mostrado no painel.

O cron a cada 30 minutos concorre pelo mesmo lease da sincronização manual. Se houver execução ativa, responde 409. Webhooks ficam para uma evolução com idempotência, autenticação/validação de notificações e armazenamento de trabalho pendente. A opção periódica foi escolhida para reduzir o escopo inicial.

Preço exibido é o preço base retornado pelo anúncio, não promessa de promoção, parcelamento ou frete. Quantidades são usadas apenas para disponibilidade booleana. Nunca são exibidas contagens presumidas, avaliações ou vendas.

Referências: [OAuth oficial](https://developers.mercadolivre.com.br/pt_br/autenticacao-e-autorizacao?nocache=true), [scan](https://developers.mercadolivre.com.br/pt_br/produto-consulta-de-usuarios/itens-e-buscas).
