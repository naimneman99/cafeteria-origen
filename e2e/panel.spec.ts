import { expect, test, type Page } from '@playwright/test';
import { clave, reiniciarDatos } from './apoyo';

async function entrar(page: Page, usuario: string, contrasena: string): Promise<void> {
  await page.locator('#login-usuario').fill(usuario);
  await page.locator('#login-password').fill(contrasena);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

test.beforeEach(async ({ request }) => {
  await reiniciarDatos(request);
});

test('CA-7: el panel rechaza a una BARISTA y deja entrar a un ADMIN', async ({ page }) => {
  await page.goto('/admin.html');

  await entrar(page, 'barista', clave('BARISTA_PASSWORD'));
  await expect(page.locator('#login-feedback')).toContainText('exige rol ADMIN');
  await expect(page.locator('#vista-panel')).toBeHidden();

  await entrar(page, 'admin', clave('ADMIN_PASSWORD'));
  await expect(page.locator('#vista-panel')).toBeVisible();
  await expect(page.locator('#panel-bienvenida')).toHaveText('Hola, admin');
});
