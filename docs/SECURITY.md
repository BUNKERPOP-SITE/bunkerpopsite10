# Segurança

- Banco e integração são `server-only`. Nenhum segredo usa NEXT_PUBLIC.
- Tokens cifrados com AES-256-GCM, nonce aleatório e chave de 32 bytes fora do banco.
- Sessão administrativa HttpOnly, SameSite=Lax, Secure em produção, expiração de oito horas, assinatura HMAC e revogação por alteração de senha/segredo.
- Login permite oito tentativas por janela de 15 minutos, em contador global persistente. É uma proteção simples de operador único; implantação pode complementar com rate limiting no firewall.
- Server Actions usam a proteção de origem do Next.js. OAuth valida state, PKCE, expiração e sessão administrativa.
- Cron rejeita segredo ausente, curto ou incorreto. Não retorna stack trace ou resposta bruta do marketplace.
- Links de compra exigem HTTPS e domínio Mercado Livre, sem credenciais embutidas. Imagens externas limitadas ao host http2.mlstatic.com.
- Descrições externas são texto React, sem HTML arbitrário. JSON-LD escapa `<` para impedir fechamento de script.
- Cabeçalhos incluem CSP, frame denial, nosniff, restrições de recursos e política de referrer. A CSP permite scripts/estilos inline para o runtime atual do Next.js; não representa política estrita baseada em nonce. unsafe-eval é restrito ao desenvolvimento.
- Escritas de snapshot e tokens exigem lease válido verificado sob bloqueio da linha. Um processo que perdeu o lease não publica dados atrasados.
- Rotas administrativas e demonstração não são indexáveis. Não há analytics ou cookies publicitários ativados.

Não salvar corpos de respostas OAuth, tokens, senhas ou URLs de banco em logs. Erros operacionais persistidos são códigos controlados. A senha administrativa está em variável de ambiente protegida; não é cadastro de clientes e não oferece recuperação por e-mail.

Antes da publicação, configurar identidade e contato do responsável e revisar privacidade/termos conforme a operação efetiva. Esta documentação descreve controles técnicos e não certifica adequação jurídica. Não compartilhar credenciais em chat, issues ou commits.
