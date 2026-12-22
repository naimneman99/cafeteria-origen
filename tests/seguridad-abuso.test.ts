import { beforeEach, describe, expect, it } from 'vitest';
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
import * as catalogoService from '../src/services/catalogo.service';
import * as pedidosService from '../src/services/pedidos.service';
import {
  app,
  contextoPorRol,
  ejecutarOperacionTest,
  postGraphQL,
  prepararSemillaTest,
} from './graphql-helpers';
import { reglaLimitesAliasYCosto } from '../src/graphql/seguridad-abuso';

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

describe('Seguridad GraphQL · Abuso y autorización por campo (Fallas 26, 28, 29 y 30)', () => {
  beforeEach(async () => {
    await prepararSemillaTest();
  });

  it('CA-1 (Falla 26): limita la cantidad de alias por operación y cuenta el rate-limit por intento de login', async () => {
    // 1) Más de 5 alias en una sola operación se rechaza antes de ejecutar resolvers
    const diezLoginsConAlias = `
      mutation AtaqueAlias {
        l1: login(usuario: "valentina", contrasena: "x1") { id }
        l2: login(usuario: "valentina", contrasena: "x2") { id }
        l3: login(usuario: "valentina", contrasena: "x3") { id }
        l4: login(usuario: "valentina", contrasena: "x4") { id }
        l5: login(usuario: "valentina", contrasena: "x5") { id }
        l6: login(usuario: "valentina", contrasena: "x6") { id }
      }
    `;
    const resAlias = await postGraphQL(diezLoginsConAlias);
    expect(resAlias.body.errors).toBeDefined();
    expect(resAlias.body.errors?.[0]?.extensions?.code).toBe('TOO_MANY_REQUESTS');

    // 2) Dos peticiones HTTP con 3 operaciones en batch cada una (6 intentos en solo 2 HTTP POST) disparan TOO_MANY_REQUESTS
    const loteTresLogins = [1, 2, 3].map((n) => ({
      query: 'mutation IntentoBatch($u: String!, $c: String!) { login(usuario: $u, contrasena: $c) { id } }',
      variables: { u: 'barista', c: `clave_erronea_${n}` },
    }));

    await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .set('apollo-require-preflight', 'true')
      .send(loteTresLogins);

    const segundaPeticionBatch = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .set('apollo-require-preflight', 'true')
      .send(loteTresLogins);

    const respuestas = segundaPeticionBatch.body as Array<{
      errors?: Array<{ extensions?: { code?: string } }>;
    }>;
    const codigos = respuestas.flatMap((r) => (r.errors || []).map((e) => e.extensions?.code));
    expect(codigos).toContain('TOO_MANY_REQUESTS');
  });

  it('CA-2 (Falla 28): rechaza consultas que exceden el presupuesto de costo/complejidad o el limit máximo', async () => {
    const consultaCostosa = `
      query Explosiva {
        p1: pedidos { id total items { cantidad subtotal producto { id nombre precio } } mesa { numero pedidos { id total items { cantidad producto { nombre } } } } }
      }
    `;
    const resCosto = await postGraphQL(consultaCostosa);
    expect(resCosto.body.errors?.[0]?.extensions?.code).toBe('TOO_MANY_REQUESTS');

    const resLimitExcesivo = await postGraphQL(
      'query LimiteExcesivo { productos(filtro: { limit: 500 }) { id } }'
    );
    expect(resLimitExcesivo.body.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
  });

  it('CA-3 (Falla 29): rechaza peticiones HTTP en batch con más de 5 operaciones', async () => {
    const loteSeis = Array.from({ length: 6 }, (_, i) => ({
      query: `query Op${i} { yo { id } }`,
    }));

    const res = await request(app)
      .post('/graphql')
      .set('Content-Type', 'application/json')
      .set('apollo-require-preflight', 'true')
      .send(loteSeis);

    expect(res.status).toBe(429);
    expect(res.body.errors?.[0]?.extensions?.code).toBe('TOO_MANY_REQUESTS');
  });

  it('CA-4 (Falla 30): impide llegar a Mesa.pedidos desde la query pública pedido(id) sin rol de personal', async () => {
    const productos = await catalogoService.listar();
    const prodId = productos[0]!.id;

    const creado = await pedidosService.crearPedidoGraphQL({
      mesaId: 4,
      items: [{ productoId: prodId, cantidad: 1 }],
    });
    const pedidoId = String(creado.id);

    const escaladaAnonima = await ejecutarOperacionTest(
      `
      query EscaladaPorRelacion($id: ID!) {
        pedido(id: $id) {
          id
          mesa {
            numero
            pedidos { id total }
          }
        }
      }
    `,
      { id: pedidoId },
      contextoPorRol(null)
    );
    expect(escaladaAnonima.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');

    const escaladaCliente = await ejecutarOperacionTest(
      `
      query EscaladaCliente($id: ID!) {
        pedido(id: $id) {
          id
          mesa {
            numero
            pedidos { id total }
          }
        }
      }
    `,
      { id: pedidoId },
      contextoPorRol('cliente')
    );
    expect(escaladaCliente.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');
  });

  it('CA-5 (Falla 28): recorre cada fragmento una sola vez y suma su costo por cada uso', () => {
    const CANTIDAD = 12;
    const { documento, lecturas } = cadenaDeFragmentos(CANTIDAD);

    const errores = aplicarRegla(reglaLimitesAliasYCosto(), documento);

    // Recorrido repetido: 2^12 pasadas por el último fragmento. Una sola vez: pocas lecturas por fragmento.
    expect(lecturas()).toBeLessThanOrEqual(CANTIDAD * 4);
    expect(errores[0]?.message).toMatch(/costo máximo/i);
    expect(errores[0]?.extensions?.code).toBe('TOO_MANY_REQUESTS');
  });
});
