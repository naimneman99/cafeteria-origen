import fs from 'fs';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { RAIZ_PUBLIC, cargarPagina, errorGraphQL, type PaginaSimulada } from './helpers-dom';

const SCRIPTS_PANEL = ['js/graphql.js', 'js/admin.js'];

function leer(relativo: string): string {
  return fs.readFileSync(path.join(RAIZ_PUBLIC, relativo), 'utf8');
}

describe('Panel admin.html sobre GraphQL', () => {
  let pagina: PaginaSimulada | null = null;
  afterEach(async () => {
    await pagina?.cerrar();
    pagina = null;
  });

  it('CA-1: admin.html carga graphql.js antes de admin.js', () => {
    const html = leer('admin.html');
    const posCliente = html.indexOf('/js/graphql.js');
    const posAdmin = html.indexOf('/js/admin.js');
    expect(posCliente).toBeGreaterThan(-1);
    expect(posAdmin).toBeGreaterThan(posCliente);
  });

  it('CA-2: admin.js usa operaciones con nombre, sin fetch ni innerHTML, sin items en la lista de pedidos y sube imágenes por subirImagenRest', () => {
    const adminJs = leer('js/admin.js');
    expect(adminJs).not.toMatch(/\bfetch\s*\(/);
    expect(adminJs).not.toMatch(/\binnerHTML\b/);
    expect(adminJs).toMatch(/query\s+ListarPedidosPanel/);
    expect(adminJs).toMatch(/mutation\s+CambiarRolUsuario/);
    expect(adminJs).toMatch(/mutation\s+ProbarConexionProveedor/);
    expect(adminJs).toMatch(/subirImagenRest/);
    const bloquePedidos = adminJs.match(/OP_LISTAR_PEDIDOS\s*=[\s\S]*?;/);
    expect(bloquePedidos).not.toBeNull();
    expect(bloquePedidos?.[0]).not.toMatch(/\bitems\b/);
  });

  it('CA-3: si inicia sesión una BARISTA, el panel cierra esa sesión y sigue oculto', async () => {
    pagina = await cargarPagina('admin.html', SCRIPTS_PANEL, (operacion) => {
      if (operacion === 'ObtenerSesionActual') return { data: { yo: null } };
      if (operacion === 'IniciarSesionPanel') return { data: { login: { id: '3', usuario: 'barista', rol: 'BARISTA' } } };
      if (operacion === 'CerrarSesionPanel') return { data: { logout: true } };
      return errorGraphQL(`Operación no simulada: ${operacion}`, 'FORBIDDEN');
    });
    const usuario = pagina.document.querySelector('#login-usuario') as unknown as { value: string };
    const clave = pagina.document.querySelector('#login-password') as unknown as { value: string };
    usuario.value = 'barista';
    clave.value = 'cafe123';
    pagina.document
      .querySelector('#form-login')
      ?.dispatchEvent(new pagina.window.Event('submit', { bubbles: true, cancelable: true }));
    await pagina.esperar();

    expect(pagina.de('IniciarSesionPanel')[0]?.variables).toEqual({ usuario: 'barista', contrasena: 'cafe123' });
    expect(pagina.de('CerrarSesionPanel')).toHaveLength(1);
    expect((pagina.document.querySelector('#vista-panel') as unknown as { hidden: boolean }).hidden).toBe(true);
    expect(pagina.document.querySelector('#login-feedback')?.textContent).toContain('ADMIN');
    expect(pagina.de('ListarPedidosPanel')).toHaveLength(0);
  });

  it('CA-4: el panel no ofrece alta de producto, cambio de contraseña ni diagnóstico (no hay operación en la API)', () => {
    const html = leer('admin.html');
    const adminJs = leer('js/admin.js');
    for (const id of ['form-producto', 'form-password', 'btn-diagnostico', 'salida-diagnostico']) {
      expect(html, id).not.toContain(`id="${id}"`);
      expect(adminJs, id).not.toContain(`#${id}`);
    }
  });
});
