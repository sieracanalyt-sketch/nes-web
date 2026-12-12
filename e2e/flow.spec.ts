import { createHmac } from 'node:crypto';
import { expect, test, type APIRequestContext, type Browser, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

/**
 * Full way in, against a LOCAL Supabase (`npx supabase start`) and a local app with .env.local:
 * apply → email link → 48 h ticket → admin accepts → payment (signed webhook) → onboarding →
 * admin creates cohort + Núcleo + places → goal + check-out → pair → partner reacts.
 * Run: E2E_FLOW=1 E2E_BASE_URL=http://localhost:3000 npx playwright test --grep @flow --project=desktop
 * Never point it at production: it creates users.
 */
const MAILPIT = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324';
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:54321';
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET ?? '';
const RUN = Date.now().toString(36);
const ADMIN = 'admin-flow@test.dev';
const ANA = `ana+${RUN}@test.dev`;
const BEA = `bea+${RUN}@test.dev`;
const COHORT = `Cohorte test ${RUN}`;
const NUCLEO = `Faro ${RUN}`;

test.describe.configure({ mode: 'serial' });
test.skip(!process.env.E2E_FLOW, 'Set E2E_FLOW=1 and run against a local app + local Supabase.');
test.skip(({ baseURL }) => !/localhost|127\.0\.0\.1/.test(baseURL ?? ''), 'Local only.');

async function emailLink(request: APIRequestContext, to: string): Promise<string> {
  for (let i = 0; i < 30; i++) {
    const res = await request.get(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`);
    const { messages } = (await res.json()) as { messages: { ID: string }[] };
    if (messages.length > 0) {
      const msg = (await (await request.get(`${MAILPIT}/api/v1/message/${messages[0].ID}`)).json()) as { HTML: string };
      const href = /href="([^"]*\/auth\/confirm\?[^"]+)"/.exec(msg.HTML)?.[1];
      if (href) return href.replaceAll('&amp;', '&');
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No email link for ${to}`);
}

async function signInFromEmail(page: Page, request: APIRequestContext, email: string) {
  await page.goto(await emailLink(request, email));
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.waitForURL(/\/(semana|inscripcion|onboarding)/);
}

async function apply(page: Page, request: APIRequestContext, name: string, email: string) {
  await page.goto('/?utm_source=e2e');
  await page.getByLabel('Nombre', { exact: true }).fill(name);
  await page.getByLabel('Edad').fill('22');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Cuéntame tu proyecto en 2 frases').fill('Una app para reservar pistas de pádel en mi barrio.');
  await page.getByLabel('¿A qué te dedicas ahora?').selectOption('student');
  await page.getByLabel('Horas a la semana que le dedicas').fill('6');
  await page.getByText('Sí', { exact: true }).click();
  await page.getByRole('button', { name: 'Quiero entrar' }).click();
  await expect(page.getByRole('status')).toBeVisible();
  await signInFromEmail(page, request, email);
  await expect(page).toHaveURL(/\/inscripcion/);
  await page.getByLabel('Enlace a tu prueba').fill('https://drive.google.com/file/d/proof');
  await page.getByRole('button', { name: 'Enviar mi prueba' }).click();
  await expect(page.getByRole('heading', { name: 'Tengo tu billete de entrada' })).toBeVisible();
}

async function payAndOnboard(page: Page, request: APIRequestContext, email: string, phone: string) {
  await page.goto('/inscripcion');
  const pay = page.getByRole('link', { name: /Pagar 1 €/ });
  await expect(pay).toBeVisible();
  const link = new URL((await pay.getAttribute('href')) ?? '');
  expect(link.searchParams.get('locked_prefilled_email')).toBe(email);
  const userId = link.searchParams.get('client_reference_id');
  expect(userId).toMatch(/^[0-9a-f-]{36}$/);

  // What Stripe would send after a card or Bizum payment.
  const body = JSON.stringify({
    type: 'checkout.session.completed',
    data: { object: { object: 'checkout.session', id: `cs_e2e_${RUN}_${userId}`, payment_status: 'paid', payment_intent: `pi_e2e_${RUN}_${userId}`, client_reference_id: userId, customer_details: { email }, amount_total: 100, currency: 'eur' } },
  });
  const t = Math.floor(Date.now() / 1000);
  const sig = createHmac('sha256', WEBHOOK_SECRET).update(`${t}.${body}`, 'utf8').digest('hex');
  const res = await request.post('/api/stripe/webhook', { data: body, headers: { 'content-type': 'application/json', 'stripe-signature': `t=${t},v1=${sig}` } });
  expect(res.status()).toBe(200);

  await page.goto('/inscripcion');
  await page.getByRole('link', { name: 'Hacer el onboarding' }).click();
  await page.getByLabel('Tu WhatsApp').fill(phone);
  await page.getByRole('button', { name: 'Lunes 21:00' }).click();
  await page.getByRole('button', { name: 'Martes 21:00' }).click();
  for (const [q, a] of [['¿Ya hablas con clientes?', 'Sí'], ['¿Tienes algo que se pueda ver: web, app, Reels…?', 'No'], ['¿Vas a vender, presentar o hacer una llamada de venta en estas 8 semanas?', 'Sí']]) {
    await page.getByRole('group', { name: q }).getByRole('button', { name: a }).click();
  }
  await page.getByLabel('¿Qué te da más miedo ahora mismo?').selectOption('selling');
  await page.getByRole('button', { name: 'Guardar y entrar' }).click();
  await expect(page.getByText('Todo listo')).toBeVisible();
}

async function acceptAndPlace(admin: Page, email: string, stage: 'to_review' | 'to_place') {
  await admin.goto('/admin/inscripciones');
  const row = admin.locator(`#${stage} li`, { hasText: email });
  // A done row moves to its next section, like a card moving column.
  if (stage === 'to_review') {
    await row.getByRole('button', { name: 'Aceptar' }).click();
    await expect(admin.locator('#accepted_unpaid li', { hasText: email })).toBeVisible();
  } else {
    await row.getByLabel('Núcleo').selectOption({ label: `${NUCLEO} · ${COHORT}` });
    await row.getByRole('button', { name: 'Colocar' }).click();
    await expect(admin.locator('#in_nucleo li', { hasText: email })).toHaveCount(1);
  }
  await expect(admin.locator(`#${stage} li`, { hasText: email })).toHaveCount(0);
}

function mondayThisWeekMadrid(): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short' })
      .formatToParts(new Date())
      .map((x) => [x.type, x.value]),
  );
  const iso = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday);
  const d = new Date(Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day) - iso));
  return d.toISOString().slice(0, 10);
}

async function newPage(browser: Browser) {
  const ctx = await browser.newContext();
  return ctx.newPage();
}

test('signup, payment, placement, goal, check-out and pair reaction work end to end @flow', async ({ browser, request }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'One run is enough.');
  test.setTimeout(240_000);
  expect(SERVICE_KEY, 'SUPABASE_SERVICE_ROLE_KEY').not.toBe('');
  expect(WEBHOOK_SECRET, 'STRIPE_WEBHOOK_SECRET').not.toBe('');

  // Admin signs in once and is made admin by hand (the one SQL step in the setup guide).
  const admin = await newPage(browser);
  await admin.goto('/login');
  await admin.getByLabel('Tu email').fill(ADMIN);
  await admin.getByRole('button', { name: 'Mandarme el enlace' }).click();
  await expect(admin.getByRole('status')).toBeVisible();
  await signInFromEmail(admin, request, ADMIN);
  const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
  const { data: users } = await db.auth.admin.listUsers({ perPage: 1000 });
  const adminId = users.users.find((u) => u.email === ADMIN)?.id;
  expect(adminId).toBeTruthy();
  const { error: adminError } = await db
    .from('members')
    .upsert({ id: adminId, display_name: 'Asier', role: 'admin', onboarded_at: new Date().toISOString() });
  expect(adminError).toBeNull();

  // Ana and Bea apply and upload their 48 h ticket.
  const ana = await newPage(browser);
  const bea = await newPage(browser);
  await apply(ana, request, 'Ana', ANA);
  await apply(bea, request, 'Bea', BEA);

  // A member can't open the back office.
  await ana.goto('/admin');
  await expect(ana).toHaveURL(/\/login/);

  // Admin accepts both; they pay and do the onboarding.
  await acceptAndPlace(admin, ANA, 'to_review');
  await acceptAndPlace(admin, BEA, 'to_review');
  await payAndOnboard(ana, request, ANA, '600 11 22 33');
  await payAndOnboard(bea, request, BEA, '+52 55 1234 5678');

  // Admin creates a cohort that started this Monday and a Núcleo, then places both.
  await admin.goto('/admin/nucleos');
  const newCohort = admin.locator('section', { hasText: 'Nueva cohorte' });
  await newCohort.getByLabel('Nombre').fill(COHORT);
  await newCohort.getByLabel('Lunes de inicio').fill(mondayThisWeekMadrid());
  await newCohort.getByRole('button', { name: 'Crear cohorte' }).click();
  await expect(newCohort.getByRole('status')).toContainText('creada');
  const cohortBlock = admin.locator('section', { has: admin.getByRole('heading', { name: COHORT, exact: true }) });
  const newNucleo = cohortBlock.locator('section', { hasText: 'Nuevo Núcleo' });
  await newNucleo.getByLabel('Nombre').fill(NUCLEO);
  await newNucleo.getByLabel('Enlace de Meet').fill('https://meet.google.com/abc-defg-hij');
  await newNucleo.getByLabel('Grupo de WhatsApp').fill('https://chat.whatsapp.com/TestInvite');
  await newNucleo.getByRole('button', { name: 'Crear Núcleo' }).click();
  await expect(newNucleo.getByRole('status')).toContainText('creado');
  await acceptAndPlace(admin, ANA, 'to_place');
  await acceptAndPlace(admin, BEA, 'to_place');

  // Ana sets her Monday goal (week 1 stays open all week) and uploads a check-out with proof.
  await ana.goto('/semana');
  await expect(ana.getByRole('heading', { name: NUCLEO })).toBeVisible();
  await ana.getByLabel('Esta semana voy a… (con un número)').fill('Mandar 15 DMs a dueños de gimnasios');
  await ana.getByLabel('Sabré que lo he logrado si…').fill('Me responden al menos 3');
  await ana.getByRole('button', { name: 'Guardar objetivo' }).click();
  await expect(ana.getByText('Objetivo guardado')).toBeVisible();
  await ana.goto('/checkout/new');
  await ana.getByLabel('…o un enlace').fill('https://example.com/captura-dms');
  await ana.getByLabel('Qué he hecho').fill('Mandé 5 DMs a gimnasios de mi barrio y me contestaron 2.');
  await ana.getByRole('button', { name: 'Subir check-out' }).click();
  await expect(ana.getByRole('status')).toBeVisible();

  // Admin pairs Ana and Bea; Bea reacts to Ana's proof from her Núcleo page.
  await admin.goto('/admin/nucleos');
  const nucleoCard = admin.locator('section.card', { has: admin.getByRole('heading', { name: NUCLEO, exact: true }) });
  await nucleoCard.getByLabel('Ana', { exact: true }).check();
  await nucleoCard.getByLabel('Bea', { exact: true }).check();
  await nucleoCard.getByRole('button', { name: 'Crear binomio' }).click();
  await expect(nucleoCard.getByText(/Ana \+ Bea|Bea \+ Ana/)).toBeVisible();

  await bea.goto('/nucleo');
  await expect(bea.getByRole('link', { name: 'Grupo de WhatsApp' })).toHaveAttribute('href', 'https://chat.whatsapp.com/TestInvite');
  await expect(bea.getByText('Mandar 15 DMs a dueños de gimnasios')).toBeVisible();
  const reaction = 'Buen arranque: pide a los 2 que te contestaron una llamada de 10 min.';
  await bea.getByLabel('Tu reacción').fill(reaction);
  await bea.getByRole('button', { name: 'Reaccionar' }).click();
  // The form leaves (nothing pending) and the reaction shows under Ana's proof.
  await expect(bea.getByText(reaction)).toBeVisible();
  await expect(bea.getByLabel('Tu reacción')).toHaveCount(0);

  // Monday review shows the running cohort.
  await admin.goto('/admin');
  await expect(admin.getByRole('heading', { name: COHORT })).toBeVisible();
});
