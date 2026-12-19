import { describe, expect, it, beforeAll } from 'vitest';
import request from 'supertest';
import { z } from 'zod';
import {
  exigirRol,
  formatearErrorBase,
  validarConZod,
} from '../src/graphql/errores';
import {
  app,
  contextoPorRol,
  ejecutarOperacionTest,
  postGraphQL,
  prepararSemillaTest,
} from './graphql-helpers';

describe('Infraestructura GraphQL y reglas unitarias base', () => {
  beforeAll(async () => {
    await prepararSemillaTest();
  });

  it('CA-1: POST /graphql responde operaciones válidas con nombre', async () => {
    const res = await postGraphQL('query SaludEsquema { yo { id usuario rol } }');
    expect(res.status).toBe(200);
    expect(res.body.errors).toBeUndefined();
    expect(res.body.data).toEqual({ yo: null });
  });

  it('CA-2: rechaza mutaciones y consultas enviadas por GET /graphql', async () => {
    const resMut = await request(app)
      .get('/graphql')
      .query({ query: 'mutation IntentarLogoutPorGet { logout }' });
    expect(resMut.status).toBe(405);
    expect(resMut.body.errors?.[0]?.message).toMatch(/POST \/graphql/i);

    const resQuery = await request(app)
      .get('/graphql')
      .query({ query: 'query IntentarGet { resenas { id } }' });
    expect(resQuery.status).toBe(405);
  });

  it('CA-3: csrfPrevention bloquea peticiones simples text/plain sin cabecera preflight', async () => {
    const res = await request(app)
      .post('/graphql')
      .set('Content-Type', 'text/plain')
      .send(JSON.stringify({ query: 'query IntentoCsrf { resenas { id } }' }));
    expect(res.status).toBeGreaterThanOrEqual(400);
  });

  it('CA-4: validarConZod convierte fallas de validación en BAD_USER_INPUT en español', () => {
    const esquema = z.object({
      cantidad: z.number().int().min(1, 'La cantidad debe estar entre 1 y 20'),
    });
    expect(() => validarConZod(esquema, { cantidad: 0 })).toThrowError(
      /La cantidad debe estar entre 1 y 20/
    );
    try {
      validarConZod(esquema, { cantidad: 0 });
    } catch (err) {
      expect((err as { extensions?: { code?: string } }).extensions?.code).toBe('BAD_USER_INPUT');
    }
  });

  it('CA-5: exigirRol distingue UNAUTHENTICATED (sin sesión) de FORBIDDEN (rol insuficiente)', () => {
    expect(() => exigirRol(contextoPorRol(null), ['admin'])).toThrowError(/iniciar sesión/i);
    try {
      exigirRol(contextoPorRol('cliente'), ['admin']);
    } catch (err) {
      expect((err as { extensions?: { code?: string } }).extensions?.code).toBe('FORBIDDEN');
    }
    expect(exigirRol(contextoPorRol('admin'), ['admin']).rol).toBe('admin');
  });

  it('CA-6: formatError oculta detalles internos y SQL devolviendo INTERNAL_SERVER_ERROR genérico', () => {
    const formateado = formatearErrorBase(
      {
        message: 'syntax error at or near "SELECT * FROM usuarios" at /app/src/db.ts:44',
        extensions: { code: 'INTERNAL_SERVER_ERROR', stacktrace: ['Error: boom'] },
      },
      (m) => m
    );
    expect(formateado.message).toBe('Error interno del servidor.');
    expect(formateado.extensions).toEqual({ code: 'INTERNAL_SERVER_ERROR' });
    expect(JSON.stringify(formateado)).not.toMatch(/SELECT|stacktrace|db\.ts/);
  });

  it('CA-7: mutaciones resetear y sembrar existen solo con NODE_ENV=test y no en producción', async () => {
    const enTest = await ejecutarOperacionTest<{ resetear: boolean; sembrar: boolean }>(
      'mutation PrepararEntornoTest { resetear sembrar }',
      {},
      contextoPorRol(null),
      'test'
    );
    expect(enTest.errors).toBeUndefined();
    expect(enTest.data).toEqual({ resetear: true, sembrar: true });

    const enProd = await ejecutarOperacionTest(
      'mutation IntentarResetEnProd { resetear }',
      {},
      contextoPorRol(null),
      'production'
    );
    expect(enProd.errors).toBeDefined();
    expect(enProd.errors?.[0]?.extensions?.code).toBe('GRAPHQL_VALIDATION_FAILED');
  });
});
