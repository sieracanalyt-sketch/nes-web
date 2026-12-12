import { expect, test } from '@playwright/test';

test('home loads with the apply form @smoke', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('8 semanas');
  await expect(page.getByRole('button', { name: 'Quiero entrar' })).toBeVisible();
});

test('login page shows the magic link form @smoke', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByLabel('Tu email')).toBeVisible();
});

test('email typo gets a one-click fix @smoke', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Tu email').fill('ana@gmial.com');
  await page.getByRole('button', { name: '¿Querías decir ana@gmail.com?' }).click();
  await expect(page.getByLabel('Tu email')).toHaveValue('ana@gmail.com');
});

for (const path of ['/semana', '/nucleo', '/checkout/new', '/programa', '/admin', '/admin/inscripciones', '/admin/nucleos', '/onboarding', '/inscripcion']) {
  test(`${path} is blocked for anonymous users @smoke`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login/);
  });
}

test('nothing stretches wider than the viewport on a phone @smoke', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('legal pages load (Stripe needs them before enabling Bizum) @smoke', async ({ page }) => {
  await page.goto('/legal/condiciones');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.goto('/legal/privacidad');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Condiciones' })).toBeVisible();
});

test('unknown pages show the Spanish 404 @smoke', async ({ page }) => {
  const res = await page.goto('/esta-pagina-no-existe');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Esta página no existe.' })).toBeVisible();
});

test('the Stripe webhook never accepts an unsigned payment @smoke', async ({ request }) => {
  const res = await request.post('/api/stripe/webhook', {
    headers: { 'content-type': 'application/json', 'stripe-signature': 't=1,v1=00' },
    data: { type: 'checkout.session.completed', data: { object: { object: 'checkout.session', id: 'cs_fake', payment_status: 'paid' } } },
  });
  expect([400, 503]).toContain(res.status());
});
