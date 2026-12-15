import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('home presents its identity and clearly labels demo products', async ({
  page,
}, testInfo) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /SUA VIBE/ })).toBeVisible();
  await expect(page.getByText(/MODO DEMONSTRAÇÃO/)).toBeVisible();
  await expect(
    page.getByRole('link', { name: /Explore as camisetas/ }),
  ).toHaveAttribute('href', '/catalogo');
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `test-results/home-${testInfo.project.name}.png`,
    fullPage: true,
  });
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
test('search, price filters and categories persist through URLs', async ({
  page,
}) => {
  await page.goto('/catalogo');
  await page.getByLabel('Buscar por nome').fill('operacao');
  await page.getByRole('button', { name: 'Aplicar filtros' }).click();
  await expect(page).toHaveURL(/q=operacao/);
  await expect(
    page.getByRole('heading', { name: 'Camiseta Operação Noturna' }),
  ).toBeVisible();
  await expect(page.locator('.product-card')).toHaveCount(1);
  await page.getByRole('link', { name: 'Limpar filtros' }).click();
  await expect(page).toHaveURL(/\/catalogo$/);
  await expect(page.getByLabel('Buscar por nome')).toHaveValue('');
  await page.getByLabel('Preço máximo', { exact: true }).fill('80');
  await page.getByRole('button', { name: 'Aplicar filtros' }).click();
  await expect(page.locator('.product-card')).toHaveCount(2);
  await page.getByRole('combobox', { name: 'Cor' }).selectOption('Roxo');
  await page.getByRole('button', { name: 'Aplicar filtros' }).click();
  await expect(page.locator('.product-card')).toHaveCount(1);
  await expect(page.locator('.product-card')).toContainText('Modo Exploração');
  await page.goto('/camisetas/militares');
  await expect(page.locator('.product-card')).toHaveCount(2);
});
test('empty state, product page, demo purchase restriction and 404', async ({
  page,
}) => {
  await page.goto('/catalogo?q=naoexiste');
  await expect(
    page.getByRole('heading', { name: 'Nada por aqui. Ainda.' }),
  ).toBeVisible();
  await page.goto('/produto/camiseta-operacao-noturna');
  await expect(
    page.getByRole('heading', {
      name: 'Camiseta Operação Noturna',
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText('Produto demonstrativo — compra indisponível'),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Comprar no Mercado Livre' }),
  ).toHaveCount(0);
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(
    0,
  );
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  const response = await page.goto('/produto/nao-existe');
  expect(response?.status()).toBe(404);
});
test('admin and cron fail closed and demo is not indexable', async ({
  page,
  request,
}) => {
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/login/);
  expect((await request.get('/api/cron/sync')).status()).toBe(401);
  expect((await request.get('/sitemap.xml')).status()).toBe(200);
  await page.goto('/');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    /noindex/,
  );
  expect(await page.locator('input[type="password"]').count()).toBe(0);
});
