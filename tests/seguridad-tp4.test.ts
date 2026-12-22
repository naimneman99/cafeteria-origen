import fs from 'fs';
import path from 'path';
import request from 'supertest';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import config from '../src/config';
import { inicializarBase, USUARIOS_INICIALES } from '../src/inicializar';
import { crearSesion, sesiones } from '../src/middleware/sesion';
import { limpiarIntentosLogin } from '../src/graphql/seguridad-abuso';
import {
  app,
  db,
  loginHttpObtenerCookie,
  postGraphQL,
  prepararSemillaTest,
} from './graphql-helpers';

const RAIZ = path.join(__dirname, '..');
const PUBLICO = path.join(RAIZ, 'src', 'public');
const INYECCION = "' OR '1'='1";

const LOGIN =
  'mutation Entrar($u: String!, $c: String!) { login(usuario: $u, contrasena: $c) { id } }';

function sidDe(cookie: string): string {
  return /sid=([^;]+)/.exec(cookie)?.[1] ?? '';
}

async function contarUsuarios(): Promise<number> {
  const { rows } = await db.query<{ total: string }>('SELECT COUNT(*) AS total FROM usuarios');
  return Number(rows[0].total);
}

describe('Protecciones del TP4 sobre GraphQL', () => {
  beforeAll(async () => {
    await prepararSemillaTest();
  });

  beforeEach(() => {
    limpiarIntentosLogin();
  });

  it('CA-4: la inyección SQL no abre el login ni altera los filtros', async () => {
    const login = await postGraphQL(LOGIN, { u: `admin${INYECCION}`, c: INYECCION });
    expect(login.body.errors?.[0].extensions.code).toBe('UNAUTHENTICATED');

    const catalogo = await postGraphQL(
      'query Buscar($f: FiltroProductos) { productos(filtro: $f) { id } }',
      { f: { texto: INYECCION, origen: INYECCION } }
    );
    expect(catalogo.body.data.productos).toEqual([]);

    const { cookie } = await loginHttpObtenerCookie('admin', process.env.ADMIN_PASSWORD ?? '');
    const mesa = await postGraphQL(
      'query PorMesa($m: Int) { pedidos(mesaId: $m) { id } }',
      { m: INYECCION },
      cookie
    );
    expect(mesa.body.errors?.[0].extensions.code).toBe('BAD_USER_INPUT');
    expect(mesa.body.data).toBeUndefined();

    const reporte = await postGraphQL(
      'query Reporte($d: String) { reportePorOrigen(desde: $d) { origen } }',
      { d: `2026-01-01${INYECCION}` },
      cookie
    );
    expect(reporte.body.errors?.[0].extensions.code).toBe('BAD_USER_INPUT');
  });

  it('CA-4: las contraseñas se guardan con bcrypt y no salen en usuarios', async () => {
    const { rows } = await db.query<{ password: string }>('SELECT password FROM usuarios');
    expect(rows.length).toBeGreaterThan(0);
    for (const fila of rows) {
      expect(fila.password).toMatch(/^\$2[aby]\$\d{2}\$/);
    }

    const { cookie } = await loginHttpObtenerCookie('admin', process.env.ADMIN_PASSWORD ?? '');
    const res = await postGraphQL('query { usuarios { id contrasena password } }', {}, cookie);
    expect(res.body.data).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toMatch(/\$2[aby]\$/);
  });

  it('CA-4: sin las variables *_PASSWORD no se crea ninguna cuenta', async () => {
    await prepararSemillaTest();
    await db.query('DELETE FROM usuarios');
    for (const usuario of USUARIOS_INICIALES) vi.stubEnv(usuario.variable, '');
    const aviso = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    try {
      await inicializarBase();
      expect(await contarUsuarios()).toBe(0);
    } finally {
      aviso.mockRestore();
      vi.unstubAllEnvs();
      await prepararSemillaTest();
    }
  });

  it('CA-4: la cookie de sesión es Secure en producción', () => {
    const opciones: { secure?: boolean }[] = [];
    const respuesta = {
      cookie: (_nombre: string, _valor: string, op: { secure?: boolean }) => opciones.push(op),
    };
    const anterior = config.nodeEnv;
    config.nodeEnv = 'production';

    try {
      crearSesion(
        {} as Parameters<typeof crearSesion>[0],
        respuesta as unknown as Parameters<typeof crearSesion>[1],
        { id: 1, username: 'admin', rol: 'admin', nombre: 'Administración' }
      );
    } finally {
      config.nodeEnv = anterior;
    }

    expect(opciones[0].secure).toBe(true);
  });

  it('CA-4: el identificador de sesión es aleatorio y la sesión vence', async () => {
    const clave = process.env.BARISTA_PASSWORD ?? '';
    const primera = await loginHttpObtenerCookie('barista', clave);
    const segunda = await loginHttpObtenerCookie('barista', clave);

    expect(sidDe(primera.cookie)).toMatch(/^[a-f0-9]{64}$/);
    expect(sidDe(primera.cookie)).not.toBe(sidDe(segunda.cookie));

    const sesion = sesiones.get(sidDe(primera.cookie));
    expect(sesion?.expiraEn).toBeGreaterThan(Date.now());
    if (sesion) sesion.expiraEn = Date.now() - 1000;

    const yo = await postGraphQL('{ yo { id } }', {}, primera.cookie);
    expect(yo.body.data.yo).toBeNull();
    expect(sesiones.has(sidDe(primera.cookie))).toBe(false);
  });

  it('CA-4: el token CSRF es aleatorio y viaja en cookie HttpOnly y SameSite=Lax', async () => {
    const uno = await request(app).get('/api/csrf-token');
    const dos = await request(app).get('/api/csrf-token');

    expect(uno.body.csrfToken).toMatch(/^[a-f0-9]{64}$/);
    expect(uno.body.csrfToken).not.toBe(dos.body.csrfToken);
    const cookie = String(uno.headers['set-cookie']);
    expect(cookie).toMatch(/csrf_token=/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
  });

  it('CA-4: /graphql rechaza las peticiones sin preflight y las hechas por GET', async () => {
    const sinPreflight = await request(app)
      .post('/graphql')
      .set('Content-Type', 'text/plain')
      .send('{"query":"{ yo { id } }"}');
    expect(sinPreflight.status).toBeGreaterThanOrEqual(400);
    expect(sinPreflight.body.data ?? null).toBeNull();
    expect(sinPreflight.body.errors[0].message).toMatch(/CSRF/);

    const otroOrigen = await postGraphQL('{ yo { id } }').set('Origin', 'https://atacante.ejemplo');
    expect(otroOrigen.status).toBe(403);

    const porGet = await request(app)
      .get('/graphql')
      .query({ query: 'mutation { logout }' })
      .set('apollo-require-preflight', 'true');
    expect(porGet.status).toBe(405);
  });

  it('CA-4: se envían las cabeceras de helmet y la CSP', async () => {
    for (const ruta of ['/', '/api/salud']) {
      const res = await request(app).get(ruta);
      const csp = String(res.headers['content-security-policy']);

      expect(csp).toMatch(/default-src 'self'/);
      expect(csp).toMatch(/script-src 'self'/);
      expect(csp).toMatch(/object-src 'none'/);
      expect(csp).toMatch(/frame-ancestors 'none'/);
      expect(csp).toMatch(/img-src 'self' data:/);
      expect(csp).not.toMatch(/upgrade-insecure-requests/);
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['referrer-policy']).toBe('no-referrer');
    }
  });

  it('CA-4: los errores no llevan stack ni reflejan la entrada', async () => {
    const carga = '<img src=x onerror=alert(1)>';
    const rest = await request(app).get(`/api/no-existe-${encodeURIComponent(carga)}`);
    expect(rest.status).toBe(404);
    expect(rest.text).not.toMatch(/<img|onerror|stack/i);

    const login = await postGraphQL(LOGIN, { u: carga, c: 'x' });
    expect(JSON.stringify(login.body)).not.toMatch(/<img|onerror|stacktrace/i);
  });

  it('CA-4: el front no usa innerHTML ni raw() y admin.js valida la vista', () => {
    const dir = path.join(PUBLICO, 'js');
    for (const archivo of fs.readdirSync(dir)) {
      const codigo = fs.readFileSync(path.join(dir, archivo), 'utf8');
      expect(codigo, archivo).not.toMatch(/\binnerHTML\b/);
      expect(codigo, archivo).not.toMatch(/\bfunction\s+raw\s*\(/);
    }
    const admin = fs.readFileSync(path.join(dir, 'admin.js'), 'utf8');
    expect(admin).toMatch(/VISTAS_PERMITIDAS/);
    expect(admin).toMatch(/\.indexOf\(objetivo\) !== -1/);
  });

  it('CA-4: se rechazan pedidos con 0 o 21 ítems y cantidades negativas o decimales', async () => {
    const item = { productoId: '1', cantidad: 1 };
    const casos = [
      [],
      Array.from({ length: 21 }, () => item),
      [{ productoId: '1', cantidad: -1 }],
      [{ productoId: '1', cantidad: 1.5 }],
    ];

    for (const items of casos) {
      const res = await postGraphQL(
        'mutation Pedir($i: NuevoPedidoInput!) { crearPedido(input: $i) { id } }',
        { i: { items } }
      );
      expect(res.body.errors?.[0].extensions.code, JSON.stringify(items).slice(0, 60)).toBe(
        'BAD_USER_INPUT'
      );
      expect(res.body.data ?? null).toBeNull();
    }
  });

  it('CA-4: las páginas públicas no muestran usuarios ni contraseñas de prueba', async () => {
    for (const pagina of ['index.html', 'admin.html', 'barra.html']) {
      const res = await request(app).get(`/${pagina}`);
      expect(res.status).toBe(200);
      expect(res.text, pagina).not.toMatch(/usuarios de prueba/i);
      expect(res.text, pagina).not.toMatch(/admin\/admin|cafe123|mozo123|origen2024|cliente\/cliente/);
    }
  });

  it('CA-4: el catálogo respeta los precios del parcial', async () => {
    const res = await postGraphQL('{ productos(filtro: { limit: 50 }) { nombre precio } }');
    const precios = Object.fromEntries(
      (res.body.data.productos as { nombre: string; precio: number }[]).map((p) => [
        p.nombre,
        p.precio,
      ])
    );

    expect(precios).toMatchObject({
      'Espresso Pocillo Brasil': 5020,
      'Espresso Taza grande Etiopía': 11140,
      'Filtrado Pocillo Brasil': 4040,
      'Filtrado Taza grande Etiopía': 9200,
      'Muffin de chocolate': 2500,
      'Porción de torta selva negra': 4200,
    });
  });

  it('CA-4: ningún archivo de tests/ usa node:test', () => {
    const conNodeTest = fs
      .readdirSync(__dirname, { recursive: true, encoding: 'utf8' })
      .filter((f) => f.endsWith('.ts'))
      .filter((f) => /from 'node:test'/.test(fs.readFileSync(path.join(__dirname, f), 'utf8')))
      .filter((f) => f !== path.basename(__filename));

    expect(conNodeTest).toEqual([]);
  });
});
