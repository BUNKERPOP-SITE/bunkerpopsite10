export const adminMessages: Record<string, string> = {
  login_failed: 'Não foi possível entrar. Confira a senha.',
  rate_limited: 'Limite de tentativas atingido. Aguarde 15 minutos.',
  admin_not_configured:
    'Configure banco, senha administrativa e segredo de sessão para habilitar o painel.',
  admin_unavailable:
    'O painel não conseguiu acessar o banco. Confira a configuração e as migrações.',
  credentials_missing:
    'Confira as credenciais, a URL de retorno e a chave de criptografia.',
  connected:
    'Conta conectada. Clique em “Sincronizar agora” para buscar os anúncios.',
  saved: 'Curadoria salva.',
  sync_success: 'Catálogo sincronizado.',
  integration_busy:
    'Uma operação já está em andamento. Tente novamente em alguns minutos.',
  authorization_required: 'Conecte novamente a conta do Mercado Livre.',
  seller_mismatch:
    'A conta autorizada não corresponde ao vendedor configurado.',
  invalid_oauth:
    'A autorização expirou ou não é válida. Inicie a conexão novamente pelo painel.',
  live_mode_required:
    'A demonstração não se conecta à conta real. Use o modo manual ou live.',
  integration_failed:
    'Não foi possível concluir a integração. O catálogo anterior foi preservado.',
  incomplete_scan:
    'A busca de anúncios terminou antes de retornar todos os IDs. Tente sincronizar novamente.',
  incomplete_batch:
    'O Mercado Livre não retornou os detalhes de todos os anúncios. O catálogo anterior foi preservado.',
  invalid_batch:
    'O Mercado Livre devolveu anúncios repetidos ou com IDs diferentes dos solicitados.',
  invalid_token_response:
    'O Mercado Livre devolveu uma autorização incompleta. Reconecte a conta.',
  invalid_api_path: 'A integração tentou consultar um endereço inválido.',
  search_request_failed:
    'O Mercado Livre recusou a busca de anúncios ativos da conta.',
  batch_request_failed:
    'O Mercado Livre recusou a consulta dos detalhes dos anúncios em lote.',
  description_request_failed:
    'O Mercado Livre recusou a consulta de uma descrição.',
  api_request_failed: 'O Mercado Livre recusou uma consulta de anúncios.',
  api_rate_limited:
    'Limite da API atingido. A próxima sincronização tentará novamente.',
  api_unavailable: 'O Mercado Livre está indisponível. Tente mais tarde.',
  sync_budget_exceeded:
    'A sincronização excedeu o tempo reservado. O catálogo anterior foi preservado.',
  catalog_limit_exceeded:
    'O catálogo excede o limite de 200 anúncios deste MVP. É necessário ampliar a estratégia de sincronização.',
  invalid_input: 'Dados inválidos. Confira o formulário.',
  product_saved:
    'Peça salva. Ela já aparece na vitrine, se não estiver oculta.',
  product_deleted: 'Peça excluída.',
  product_not_found: 'Peça não encontrada.',
  token_exchange_uncertain:
    'A renovação não foi confirmada. Reconecte a conta para evitar reutilizar um token.',
};
