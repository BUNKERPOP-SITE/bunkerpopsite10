import { expect, test } from '@playwright/test';
test.use({ baseURL: 'http://localhost:3003' });
const tucano = '/admin/produtos/camiseta-fab-embraer-emb-312-tucano';
test('protege o cadastro, valida o formulário e publica o valor sem compra', async ({
  page,
}, testInfo) => {
  await page.goto('/admin/produtos');
  await expect(page).toHaveURL(/\/admin\/login/);
  await page
    .getByLabel('Senha administrativa')
    .fill('browser-test-only-admin-password');
  await page.getByRole('button', { name: 'Entrar no painel' }).click();
  await page.getByRole('link', { name: 'Gerenciar produtos' }).click();
  await expect(
    page.getByRole('heading', { name: 'Produtos da coleção.' }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: /^Editar.*Tucano/ }),
  ).toBeVisible();

  await page.getByRole('link', { name: 'Nova peça' }).click();
  await page.getByLabel('Nome da peça').fill('Camiseta Sem Foto');
  await expect(page.getByLabel('Endereço da página')).toHaveValue(
    'camiseta-sem-foto',
  );
  await page.getByRole('button', { name: 'Salvar peça' }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Revise os campos indicados.' }),
  ).toBeVisible();
  await expect(page.getByText('Adicione pelo menos uma foto.')).toBeVisible();

  // A edição altera o banco compartilhado: roda em um projeto só.
  if (testInfo.project.name !== 'desktop') return;

  // A foto é convertida no navegador e conferida no servidor. Sem token do
  // Vercel Blob nesta suíte, o envio para no armazenamento e nada é criado.
  await page
    .getByLabel('Adicionar fotos')
    .setInputFiles(
      'public/colecao/camiseta-fab-embraer-emb-312-tucano/tucano-modelo-masculino.webp',
    );
  await page.getByLabel('Descrição da foto 1 (capa)').fill('Frente');
  await page.getByRole('button', { name: 'Salvar peça' }).click();
  await expect(
    page.getByText('Não foi possível guardar as fotos.', { exact: false }),
  ).toBeVisible();
  await page.goto('/admin/produtos');
  await expect(page.getByText('/produto/camiseta-sem-foto')).toHaveCount(0);

  await page.goto(tucano);
  const heroChoice = page.getByRole('checkbox', {
    name: /Usar no topo da página inicial\s*, foto 2$/,
  });
  const heroAlt = await page.getByLabel('Descrição da foto 2').inputValue();
  const coverAlt = await page
    .getByLabel('Descrição da foto 1 (capa)')
    .inputValue();
  await heroChoice.check();
  await page.getByLabel(/^Valor/).fill('79,90');
  await page.getByRole('button', { name: 'Usar tabela padrão' }).click();
  await expect(
    page.getByLabel('Largura do peito do tamanho G', { exact: true }),
  ).toHaveValue('56');
  await page.getByRole('button', { name: 'Salvar peça' }).click();
  await expect(page.getByRole('status')).toContainText('Peça salva');
  await expect(page.getByRole('cell', { name: /R\$\s79,90/ })).toBeVisible();
  await page.goto('/');
  await expect(page.locator('.hero-art img')).toHaveAttribute('alt', heroAlt);
  await expect(
    page.locator('.product-image[href$="emb-312-tucano"] img'),
  ).toHaveAttribute('alt', coverAlt);
  await page.goto('/produto/camiseta-fab-embraer-emb-312-tucano');
  await expect(page.locator('.product-price')).toHaveText(/R\$\s79,90/);
  await expect(page.getByText('Este site não recebe pedidos.')).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Ver no Mercado Livre' }),
  ).toHaveAttribute('href', /MLBU4794113379/);
  await expect(page.getByRole('link', { name: /Comprar/ })).toHaveCount(0);
  await page.getByText('Tabela de medidas').click();
  await expect(
    page.getByRole('row', { name: /^GG 58 72 50 20$/ }),
  ).toBeVisible();

  await page.goto(tucano);
  await expect(heroChoice).toBeChecked();
  await heroChoice.uncheck();
  await page.getByLabel(/^Valor/).fill('');
  await page.getByRole('button', { name: 'Remover tabela' }).click();
  await page.getByRole('button', { name: 'Salvar peça' }).click();
  await expect(page.getByRole('status')).toContainText('Peça salva');
});
