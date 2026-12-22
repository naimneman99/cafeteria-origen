import { beforeAll, describe, expect, it } from 'vitest';
import {
  buildSchema,
  Kind,
  parse,
  TypeInfo,
  ValidationContext,
  type DocumentNode,
  type GraphQLError,
  type ValidationRule,
} from 'graphql';
import request from 'supertest';
import {
  crearAplicacion,
  postGraphQL,
  prepararSemillaTest,
} from './graphql-helpers';
import { reglaLimiteProfundidad } from '../src/graphql/seguridad-limites';

/** Cadena de fragmentos donde cada uno usa dos veces al siguiente, con un contador de lecturas de su selección. */
function cadenaDeFragmentos(cantidad: number): { documento: DocumentNode; lecturas: () => number } {
  const partes = ['query Cadena { ...F0 ...F0 }'];
  for (let i = 0; i < cantidad; i++) {
    const cuerpo = i === cantidad - 1 ? 'yo { id }' : `...F${i + 1} ...F${i + 1}`;
    partes.push(`fragment F${i} on Query { ${cuerpo} }`);
  }
  const documento = parse(partes.join('\n'));
  let lecturas = 0;
  for (const def of documento.definitions) {
    if (def.kind !== Kind.FRAGMENT_DEFINITION) continue;
    const seleccion = def.selectionSet;
    Object.defineProperty(def, 'selectionSet', {
      get: () => {
        lecturas += 1;
        return seleccion;
      },
    });
  }
  return { documento, lecturas: () => lecturas };
}

/** Ejecuta la regla sola sobre el documento y devuelve los errores que reporta. */
function aplicarRegla(regla: ValidationRule, documento: DocumentNode): GraphQLError[] {
  const errores: GraphQLError[] = [];
  const contexto = new ValidationContext(
    buildSchema('type Query { ok: Boolean }'),
    documento,
    new TypeInfo(buildSchema('type Query { ok: Boolean }')),
    (error) => errores.push(error)
  );
  const visitante = regla(contexto) as { Document: (nodo: DocumentNode) => void };
  visitante.Document(documento);
  return errores;
}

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

  it('CA-5 (Falla 27): recorre cada fragmento una sola vez aunque se use repetido', async () => {
    const CANTIDAD = 12;
    const { documento, lecturas } = cadenaDeFragmentos(CANTIDAD);

    aplicarRegla(reglaLimiteProfundidad(), documento);

    // Recorrido repetido: 2^12 pasadas por el último fragmento. Una sola vez: pocas lecturas por fragmento.
    expect(lecturas()).toBeLessThanOrEqual(CANTIDAD * 4);

    const res = await postGraphQL(`
      query ProfundaConFragmentos { pedido(id: "1") { ...Nivel1 } }
      fragment Nivel1 on Pedido { mesa { pedidos { ...Nivel2 } } }
      fragment Nivel2 on Pedido { mesa { pedidos { mesa { pedidos { id } } } } }
    `);
    expect(res.body.errors?.[0]?.message).toMatch(/profundidad máxima/i);
    expect(res.body.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
  });
});
