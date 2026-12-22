import { expect, test } from '@playwright/test';
import { clave, reiniciarDatos } from './apoyo';

test.beforeEach(async ({ request }) => {
  await reiniciarDatos(request);
});

test('CA-5: un cliente envía un pedido y la barista lo pasa a EN_PREPARACION y LISTO', async ({ page }) => {
  await page.goto('/');
  await page.locator('.btn-agregar').first().click();
  await page.locator('#pedido-mesa').fill('4');
  await page.getByRole('button', { name: 'Enviar pedido a la barra' }).click();

  const aviso = page.locator('#pedido-feedback');
  await expect(aviso).toContainText('recibido');
  const numero = /#(\d+)/.exec((await aviso.textContent()) ?? '')?.[1] ?? '';

  await page.goto('/barra.html');
  await page.locator('#barra-login-usuario').fill('barista');
  await page.locator('#barra-login-password').fill(clave('BARISTA_PASSWORD'));
  await page.getByRole('button', { name: 'Ingresar a la barra' }).click();

  const titulo = `Pedido #${numero} · Mesa 4`;
  const pendientes = page.locator('#cola-pendientes');
  const enPreparacion = page.locator('#cola-en-preparacion');
  await expect(pendientes).toContainText(titulo);

  await pendientes.getByRole('button', { name: 'Pasar a EN_PREPARACION' }).click();
  await expect(enPreparacion).toContainText(titulo);

  await enPreparacion.getByRole('button', { name: 'Marcar LISTO' }).click();
  await expect(page.locator('#barra-feedback')).toContainText(`Pedido #${numero} actualizado a LISTO`);
  await expect(enPreparacion).not.toContainText(titulo);
});
