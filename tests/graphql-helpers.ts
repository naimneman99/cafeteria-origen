import request from 'supertest';
import app, { crearAplicacion } from '../src/app';
import * as db from '../src/db';
import { crearContextoTest, type GraphQLContext } from '../src/graphql/contexto';
import { construirServidorGraphQL } from '../src/graphql/servidor';
import { inicializarBase, resetearDatosTest } from '../src/inicializar';
import { sesiones } from '../src/middleware/sesion';
import { limpiarIntentosLogin } from '../src/graphql/seguridad-abuso';
import type { Rol, UsuarioSesion } from '../src/tipos';

export { app, crearAplicacion, db };

export async function prepararSemillaTest(): Promise<void> {
  sesiones.clear();
  limpiarIntentosLogin();
  await inicializarBase();
  await resetearDatosTest();
  await inicializarBase();
}

export function contextoPorRol(rol: Rol | null, id = 99): GraphQLContext {
  if (!rol) {
    return crearContextoTest(null);
  }
  const usuario: UsuarioSesion = {
    id,
    username: `usr_${rol}`,
    rol,
    nombre: `Usuario ${rol}`,
  };
  return crearContextoTest(usuario);
}

export async function ejecutarOperacionTest<TData = Record<string, unknown>>(
  query: string,
  variables?: Record<string, unknown>,
  ctx: GraphQLContext = crearContextoTest(null),
  nodeEnv = 'test'
): Promise<{
  data: TData | null | undefined;
  errors: ReadonlyArray<{ message: string; extensions?: Record<string, unknown> }> | undefined;
}> {
  const server = construirServidorGraphQL({ nodeEnv });
  const respuesta = await server.executeOperation<TData>(
    { query, variables },
    { contextValue: ctx }
  );
  if (respuesta.body.kind !== 'single') {
    throw new Error('Se esperaba respuesta GraphQL simple.');
  }
  return {
    data: respuesta.body.singleResult.data,
    errors: respuesta.body.singleResult.errors,
  };
}

export function postGraphQL(
  query: string,
  variables: Record<string, unknown> = {},
  cookie = '',
  appInstancia = app
) {
  const req = request(appInstancia)
    .post('/graphql')
    .set('Content-Type', 'application/json')
    .set('apollo-require-preflight', 'true');
  if (cookie) {
    req.set('Cookie', cookie);
  }
  return req.send({ query, variables });
}

export async function loginHttpObtenerCookie(
  usuario: string,
  contrasena: string
): Promise<{ cookie: string; res: request.Response }> {
  const res = await postGraphQL(
    'mutation LoginTest($u: String!, $c: String!) { login(usuario: $u, contrasena: $c) { id usuario rol } }',
    { u: usuario, c: contrasena }
  );
  const setCookies = (res.headers['set-cookie'] as unknown as string[] | undefined) || [];
  const cookie = setCookies.map((c) => c.split(';')[0]).join('; ');
  return { cookie, res };
}
