import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

// config.ts lee la carpeta al importarse: hay que fijarla antes que los imports.
const { CARPETA_SUBIDAS } = vi.hoisted(() => {
  const base = process.env.TEMP || process.env.TMPDIR || '/tmp';
  const carpeta = `${base}/origen-test-uploads-${process.pid}`;
  process.env.UPLOADS_DIR = carpeta;
  return { CARPETA_SUBIDAS: carpeta };
});

import { app, prepararSemillaTest } from './graphql-helpers';

const RAIZ = path.join(__dirname, '..');
const MB = 1024 * 1024;
const FIRMA_PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

interface Cliente {
  agente: ReturnType<typeof request.agent>;
  token: string;
}

async function clienteConToken(usuario?: string, contrasena?: string): Promise<Cliente> {
  const agente = request.agent(app);
  if (usuario) {
    const res = await agente
      .post('/graphql')
      .set('apollo-require-preflight', 'true')
      .send({
        query:
          'mutation Entrar($u: String!, $c: String!) { login(usuario: $u, contrasena: $c) { id } }',
        variables: { u: usuario, c: contrasena },
      });
    expect(res.body.errors).toBeUndefined();
  }
  const res = await agente.get('/api/csrf-token');
  return { agente, token: String(res.body.csrfToken) };
}

function imagen(bytes: number): string {
  const buffer = Buffer.alloc(bytes);
  Buffer.from(FIRMA_PNG).copy(buffer);
  return buffer.toString('base64');
}

function subir(cliente: Cliente, nombre: string, contenidoBase64: string) {
  return cliente.agente
    .post('/api/admin/imagenes')
    .set('X-CSRF-Token', cliente.token)
    .send({ nombre, contenidoBase64 });
}

describe('Cierre de la superficie REST', () => {
  let admin: Cliente;

  beforeAll(async () => {
    await prepararSemillaTest();
    admin = await clienteConToken('admin', process.env.ADMIN_PASSWORD);
  });

  afterAll(() => {
    fs.rmSync(CARPETA_SUBIDAS, { recursive: true, force: true });
  });

  it('CA-1: las rutas REST del TP4 responden 404 aun con sesión ADMIN y token CSRF', async () => {
    const rutas = [
      ['post', '/api/auth/login'],
      ['get', '/api/auth/yo'],
      ['get', '/api/productos'],
      ['get', '/api/pedidos'],
      ['post', '/api/pedidos'],
      ['get', '/api/reportes/facturacion'],
      ['get', '/api/comentarios'],
      ['post', '/api/comentarios'],
      ['get', '/api/admin/usuarios'],
      ['post', '/api/admin/productos'],
      ['get', '/api/_diagnostico'],
    ] as const;

    const respondidas: string[] = [];
    for (const [metodo, ruta] of rutas) {
      const res = await admin.agente[metodo](ruta).set('X-CSRF-Token', admin.token);
      if (res.status !== 404) respondidas.push(`${metodo.toUpperCase()} ${ruta} -> ${res.status}`);
    }

    const anonima = await request(app).get('/api/admin/usuarios');
    if (anonima.status !== 404) respondidas.push(`GET /api/admin/usuarios anónimo -> ${anonima.status}`);

    expect(respondidas).toEqual([]);
  });

  it('CA-2: la salud responde 200', async () => {
    const res = await request(app).get('/api/salud');
    expect(res.status).toBe(200);
  });

  it('CA-2: subir sin sesión da 401 y con otro rol, sin token u otro origen da 403', async () => {
    const anonimo = await clienteConToken();
    const barista = await clienteConToken('barista', process.env.BARISTA_PASSWORD);
    const png = imagen(64);

    expect((await subir(anonimo, 'a.png', png)).status).toBe(401);
    expect((await subir(barista, 'a.png', png)).status).toBe(403);
    expect((await subir({ ...admin, token: '' }, 'a.png', png)).status).toBe(403);
    expect((await subir({ ...admin, token: '0'.repeat(64) }, 'a.png', png)).status).toBe(403);
    expect((await subir(admin, 'a.png', png).set('Origin', 'https://atacante.ejemplo')).status).toBe(403);
  });

  it('CA-2: extensión, firma o tamaño inválidos dan 400 con mensaje en castellano', async () => {
    const casos = [
      await subir(admin, 'a.html', imagen(64)),
      await subir(admin, 'a.png', Buffer.from('<script>alert(1)</script>').toString('base64')),
      await subir(admin, 'a.png', imagen(2 * MB + 1024)),
    ];

    expect(casos.map((r) => r.status)).toEqual([400, 400, 400]);
    for (const res of casos) {
      expect(res.body.error).toMatch(/archivo|imagen/i);
    }
  });

  it('CA-2: una imagen que supera el límite del parser da 413 con mensaje en castellano', async () => {
    const res = await subir(admin, 'a.png', imagen(3 * MB + 100 * 1024));

    expect(res.status).toBe(413);
    expect(res.body.error).toMatch(/tamaño|grande|límite/i);
    expect(res.body.error).not.toMatch(/too large/i);
  });

  it('CA-2: un nombre con ../ se guarda con nombre aleatorio dentro de uploads', async () => {
    const res = await subir(admin, '../../x.png', imagen(64));

    expect(res.status).toBe(200);
    expect(res.body.url).toMatch(/^\/uploads\/[a-f0-9]{32}\.png$/);
    expect(fs.existsSync(path.join(CARPETA_SUBIDAS, path.basename(res.body.url)))).toBe(true);
    expect(fs.existsSync(path.join(os.tmpdir(), '..', 'x.png'))).toBe(false);
  });

  it('CA-2: una imagen válida de 1,9 MB se acepta', async () => {
    const res = await subir(admin, 'foto.png', imagen(Math.floor(1.9 * MB)));

    expect(res.status).toBe(200);
    expect(res.body.bytes).toBe(Math.floor(1.9 * MB));
  });

  it('CA-3: check:security termina bien e imagenes.routes.ts es el único router', () => {
    expect(fs.readdirSync(path.join(RAIZ, 'src', 'routes'))).toEqual(['imagenes.routes.ts']);
    expect(() =>
      execFileSync(process.execPath, ['--import', 'tsx', 'scripts/check-security.ts'], {
        cwd: RAIZ,
        stdio: 'pipe',
      })
    ).not.toThrow();
  });
});
