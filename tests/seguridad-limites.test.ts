import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import {
  crearAplicacion,
  postGraphQL,
  prepararSemillaTest,
} from './graphql-helpers';

describe('Seguridad GraphQL · Límites y producción (Fallas 25, 27, 31 y 32)', () => {
  const appProduccion = crearAplicacion({ nodeEnv: 'production' });

  beforeAll(async () => {
    await prepararSemillaTest();
  });

  it('CA-1 (Falla 25): introspección y landing page desactivadas cuando NODE_ENV=production', async () => {
    const res = await postGraphQL(
      'query EspiarEsquema { __schema { types { name } } }',
      {},
      '',
      appProduccion
    );
    expect(res.body.errors).toBeDefined();
    expect(res.body.data ?? null).toBeNull();
  });

  it('CA-2 (Falla 27): rechaza consultas anidadas que superan la profundidad máxima 6', async () => {
    const consultaProfunda = `
      query CicloProfundo {
        pedido(id: "1") {
          mesa {
            pedidos {
              mesa {
                pedidos {
                  mesa {
                    pedidos {
                      id
                    }
                  }
                }
              }
            }
          }
        }
      }
    `;
    const res = await postGraphQL(consultaProfunda);
    expect(res.body.errors).toBeDefined();
    expect(res.body.errors?.[0]?.message).toMatch(/profundidad máxima/i);
  });

  it('CA-3 (Falla 31): oculta sugerencias "Did you mean" en producción para no filtrar operaciones ocultas', async () => {
    const res = await postGraphQL(
      'mutation AdivinarOperacion { cambiarRo(usuarioId: "1", rol: ADMIN) { id } }',
      {},
      '',
      appProduccion
    );
    expect(res.body.errors).toBeDefined();
    expect(JSON.stringify(res.body.errors)).not.toMatch(/Did you mean|cambiarRol/i);
  });

  it('CA-4 (Falla 32): rechaza cuerpos GraphQL mayores a 100 KB con HTTP 413', async () => {
    const rellenoGigante = 'a'.repeat(120 * 1024);
    const res = await request(appProduccion)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .set('apollo-require-preflight', 'true')
      .send({
        query: 'query PayloadGigante($t: String) { productos(filtro: { texto: $t }) { id } }',
        variables: { t: rellenoGigante },
      });

    expect(res.status).toBe(413);
    expect(res.body.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
  });
});
