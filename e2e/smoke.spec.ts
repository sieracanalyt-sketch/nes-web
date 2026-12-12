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

for (const path of ['/semana', '/nucleo', '/checkout/new', '/programa', '/admin', '/onboarding']) {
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
