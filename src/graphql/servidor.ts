import fs from 'fs';
import path from 'path';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import { ApolloServerPluginLandingPageDisabled } from '@apollo/server/plugin/disabled';
import express, { type Express, type NextFunction, type Request, type RequestHandler, type Response } from 'express';
import { parse } from 'graphql';
import { crearContextoHttp, type GraphQLContext } from './contexto';
import { resolversBase, resolversEntornoTest } from './resolvers';
import {
  formatErrorSeguridad,
  introspeccionHabilitada,
  LIMITE_BODY_GRAPHQL,
  obtenerReglasValidacionSeguridad,
  validarBatchingHttp,
} from './seguridad';

const SDL_PRODUCCION = fs.readFileSync(path.join(__dirname, 'schema.graphql'), 'utf8');

const SDL_EXTENSION_TEST = `
extend type Mutation {
  resetear: Boolean!
  sembrar: Boolean!
}
`;

export interface OpcionesServidorGraphQL {
  nodeEnv?: string;
}

export function construirServidorGraphQL(
  opciones: OpcionesServidorGraphQL = {}
): ApolloServer<GraphQLContext> {
  const nodeEnv = opciones.nodeEnv ?? process.env.NODE_ENV ?? 'development';
  const esTest = nodeEnv === 'test';
  const esProduccion = nodeEnv === 'production';

  const typeDefs = esTest ? [SDL_PRODUCCION, SDL_EXTENSION_TEST] : [SDL_PRODUCCION];
  const resolvers = esTest
    ? {
        ...resolversBase,
        Mutation: {
          ...resolversBase.Mutation,
          ...resolversEntornoTest.Mutation,
        },
      }
    : resolversBase;

  return new ApolloServer<GraphQLContext>({
    typeDefs,
    resolvers,
    csrfPrevention: true,
    allowBatchedHttpRequests: true,
    introspection: introspeccionHabilitada(nodeEnv),
    validationRules: obtenerReglasValidacionSeguridad(),
    formatError: (formattedError, error) => formatErrorSeguridad(formattedError, error, nodeEnv),
    plugins: esProduccion ? [ApolloServerPluginLandingPageDisabled()] : [],
  });
}

function contieneMutacionEnQuery(queryTexto: unknown): boolean {
  if (typeof queryTexto !== 'string' || !queryTexto.trim()) return false;
  try {
    const ast = parse(queryTexto);
    return ast.definitions.some(
      (def) => def.kind === 'OperationDefinition' && def.operation === 'mutation'
    );
  } catch {
    return /^\s*mutation\b/i.test(queryTexto);
  }
}

function origenPermitidoGraphQL(req: Request): boolean {
  const host = req.headers.host;
  if (!host) return true;

  const origin = req.headers.origin;
  if (typeof origin === 'string' && origin.length > 0) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }

  const referer = req.headers.referer;
  if (typeof referer === 'string' && referer.length > 0) {
    try {
      return new URL(referer).host === host;
    } catch {
      return false;
    }
  }

  return true;
}

/**
 * Registra de forma sincrónica la ruta `/graphql` en una instancia de Express,
 * inicializando Apollo Server de manera perezosa y segura antes de la primera petición.
 */
export function registrarRutaGraphQL(
  app: Express,
  opciones: OpcionesServidorGraphQL = {}
): { obtenerServidor: () => Promise<ApolloServer<GraphQLContext>> } {
  let promesaHandler: Promise<{
    server: ApolloServer<GraphQLContext>;
    handler: RequestHandler;
  }> | null = null;

  const asegurarIniciado = () => {
    if (!promesaHandler) {
      promesaHandler = (async () => {
        const server = construirServidorGraphQL(opciones);
        await server.start();
        const handler = expressMiddleware(server, {
          context: async ({ req, res }) => crearContextoHttp(req, res),
        }) as unknown as RequestHandler;
        return { server, handler };
      })();
    }
    return promesaHandler;
  };

  const jsonParserGraphQL = express.json({ limit: LIMITE_BODY_GRAPHQL });

  app.all('/graphql', (req: Request, res: Response, next: NextFunction) => {
    const metodo = req.method.toUpperCase();

    if (metodo === 'GET') {
      const mensaje = contieneMutacionEnQuery(req.query?.query)
        ? 'Las mutaciones nunca se aceptan por GET; usá POST /graphql.'
        : 'Toda la API GraphQL vive exclusivamente en POST /graphql.';
      res.status(405).json({
        data: null,
        errors: [{ message: mensaje, extensions: { code: 'BAD_REQUEST' } }],
      });
      return;
    }

    if (metodo !== 'POST' && metodo !== 'OPTIONS') {
      res.status(405).json({
        data: null,
        errors: [
          {
            message: 'Método HTTP no permitido en /graphql.',
            extensions: { code: 'BAD_REQUEST' },
          },
        ],
      });
      return;
    }

    if (metodo === 'POST' && !origenPermitidoGraphQL(req)) {
      res.status(403).json({
        data: null,
        errors: [
          {
            message: 'Origen de petición no permitido.',
            extensions: { code: 'FORBIDDEN' },
          },
        ],
      });
      return;
    }

    jsonParserGraphQL(req, res, (err: unknown) => {
      if (err) {
        const status = (err as { status?: number }).status || 400;
        if (status === 413) {
          res.status(413).json({
            data: null,
            errors: [
              {
                message: 'El cuerpo de la petición supera el límite máximo permitido (100 KB).',
                extensions: { code: 'BAD_USER_INPUT' },
              },
            ],
          });
          return;
        }
        res.status(400).json({
          data: null,
          errors: [
            {
              message: 'Cuerpo JSON inválido en la petición GraphQL.',
              extensions: { code: 'BAD_REQUEST' },
            },
          ],
        });
        return;
      }

      const resultadoBatch = validarBatchingHttp(req.body);
      if (!resultadoBatch.ok) {
        res.status(429).json({
          data: null,
          errors: [
            {
              message: resultadoBatch.mensaje,
              extensions: { code: 'TOO_MANY_REQUESTS' },
            },
          ],
        });
        return;
      }

      asegurarIniciado()
        .then(({ handler }) => handler(req, res, next))
        .catch(next);
    });
  });

  return {
    obtenerServidor: async () => (await asegurarIniciado()).server,
  };
}
