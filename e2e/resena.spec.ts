import { expect, test } from '@playwright/test';
import { clave, reiniciarDatos } from './apoyo';

test.beforeEach(async ({ request }) => {
  await reiniciarDatos(request);
});

test('CA-6: un cliente inicia sesión y su reseña con etiquetas HTML se ve como texto', async ({ page }) => {
  const texto = '<img src=x onerror=alert(1)> Muy rico el filtrado';

  await page.goto('/');
  await page.locator('#sitio-login-usuario').fill('cliente');
  await page.locator('#sitio-login-password').fill(clave('CLIENTE_PASSWORD'));
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();

  await page.locator('#resena-texto').fill(texto);
  await page.getByRole('button', { name: 'Publicar reseña' }).click();

  await expect(page.locator('#lista-resenas .review-text')).toHaveText(texto);
  await expect(page.locator('#lista-resenas img')).toHaveCount(0);
});
