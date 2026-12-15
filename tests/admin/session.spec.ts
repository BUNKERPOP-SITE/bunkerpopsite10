import { expect, test } from '@playwright/test';
test('authenticates, rejects live actions in demo and logs out', async ({
  page,
  request,
}) => {
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/login/);
  await page.getByLabel('Senha administrativa').fill('incorrect-test-password');
  await page.getByRole('button', { name: 'Entrar no painel' }).click();
  await expect(page.getByRole('status')).toContainText(
    'Não foi possível entrar',
  );
  await page
    .getByLabel('Senha administrativa')
    .fill('browser-test-only-admin-password');
  await page.getByRole('button', { name: 'Entrar no painel' }).click();
  await expect(
    page.getByRole('heading', { name: 'Seu bunker, organizado.' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Sincronizar agora' }).click();
  await expect(page.getByRole('status')).toContainText(
    'A demonstração não se conecta',
  );
  const session = (await page.context().cookies()).find(
    (c) => c.name === 'bunkerpop_session',
  );
  expect(session).toMatchObject({
    httpOnly: true,
    secure: true,
    sameSite: 'Lax',
  });
  expect(
    await request
      .get('/api/cron/sync', {
        headers: {
          Authorization: 'Bearer browser-test-only-cron-secret-32-characters',
        },
      })
      .then((r) => r.json()),
  ).toEqual({ skipped: 'demo_mode' });
  await page.getByRole('button', { name: 'Sair do painel' }).click();
  await expect(page).toHaveURL(/\/admin\/login/);
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/login/);
});
