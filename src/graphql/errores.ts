import { GraphQLError, type GraphQLFormattedError } from 'graphql';
import type { ZodType, ZodTypeDef } from 'zod';
import type { Rol, UsuarioSesion } from '../tipos';
import type { GraphQLContext } from './contexto';

export const CODIGOS_ERROR_ESPERADOS = [
  'BAD_USER_INPUT',
  'NOT_FOUND',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'TOO_MANY_REQUESTS',
] as const;

export type CodigoErrorEsperado = (typeof CODIGOS_ERROR_ESPERADOS)[number];
export type CodigoErrorGraphQL = CodigoErrorEsperado | 'INTERNAL_SERVER_ERROR';

export function crearErrorGraphQL(mensaje: string, code: CodigoErrorGraphQL): GraphQLError {
  return new GraphQLError(mensaje, {
    extensions: { code },
  });
}

export function errorEntradaInvalida(mensaje: string): GraphQLError {
  return crearErrorGraphQL(mensaje, 'BAD_USER_INPUT');
}

export function errorNoEncontrado(mensaje: string): GraphQLError {
  return crearErrorGraphQL(mensaje, 'NOT_FOUND');
}

export function errorNoAutenticado(mensaje = 'Necesitás iniciar sesión.'): GraphQLError {
  return crearErrorGraphQL(mensaje, 'UNAUTHENTICATED');
}

export function errorProhibido(mensaje = 'No tenés permisos para esta operación.'): GraphQLError {
  return crearErrorGraphQL(mensaje, 'FORBIDDEN');
}

export function errorDemasiadasPeticiones(
  mensaje = 'Superaste el límite de intentos permitido. Intentá nuevamente más tarde.'
): GraphQLError {
  return crearErrorGraphQL(mensaje, 'TOO_MANY_REQUESTS');
}

/**
 * Valida la entrada con un esquema Zod y traduce cualquier falla a BAD_USER_INPUT
 * con un mensaje legible en castellano apto para mostrarse con textContent.
 */
export function validarConZod<TOutput, TInput = unknown>(
  esquema: ZodType<TOutput, ZodTypeDef, TInput>,
  entrada: unknown
): TOutput {
  const resultado = esquema.safeParse(entrada);
  if (!resultado.success) {
    const primerMensaje = resultado.error.issues[0]?.message || 'Datos de entrada inválidos.';
    throw errorEntradaInvalida(primerMensaje);
  }
  return resultado.data;
}

export function exigirSesion(ctx: GraphQLContext): UsuarioSesion {
  if (!ctx.usuario) {
    throw errorNoAutenticado();
  }
  return ctx.usuario;
}

export function exigirRol(ctx: GraphQLContext, rolesPermitidos: readonly Rol[]): UsuarioSesion {
  const usuario = exigirSesion(ctx);
  if (!rolesPermitidos.includes(usuario.rol)) {
    throw errorProhibido();
  }
  return usuario;
}

const CODIGOS_NATIVOS_APOLLO = new Set([
  'GRAPHQL_VALIDATION_FAILED',
  'GRAPHQL_PARSE_FAILED',
  'BAD_REQUEST',
  'PERSISTED_QUERY_NOT_FOUND',
  'PERSISTED_QUERY_NOT_SUPPORTED',
]);

/**
 * Formatea todos los errores salientes de Apollo:
 * - Conserva únicamente errores esperados de negocio y errores de validación SDL.
 * - Oculta cualquier stack trace, detalle de SQL o ruta interna en errores no previstos.
 */
export function formatearErrorBase(
  formattedError: GraphQLFormattedError,
  limpiarSugerencias: (mensaje: string) => string
): GraphQLFormattedError {
  const codeOriginal = String(formattedError.extensions?.code || '');

  if ((CODIGOS_ERROR_ESPERADOS as readonly string[]).includes(codeOriginal)) {
    return {
      message: formattedError.message,
      ...(formattedError.locations ? { locations: formattedError.locations } : {}),
      ...(formattedError.path ? { path: formattedError.path } : {}),
      extensions: { code: codeOriginal },
    };
  }

  if (CODIGOS_NATIVOS_APOLLO.has(codeOriginal)) {
    const mensajeLimpio = limpiarSugerencias(formattedError.message);
    let codigoFinal = codeOriginal;
    if (/supera el (máximo de .* alias|costo máximo)/i.test(mensajeLimpio)) {
      codigoFinal = 'TOO_MANY_REQUESTS';
    } else if (/supera la profundidad máxima/i.test(mensajeLimpio)) {
      codigoFinal = 'BAD_USER_INPUT';
    }
    return {
      message: mensajeLimpio,
      ...(formattedError.locations ? { locations: formattedError.locations } : {}),
      ...(formattedError.path ? { path: formattedError.path } : {}),
      extensions: {
        code: codigoFinal,
      },
    };
  }

  return {
    message: 'Error interno del servidor.',
    ...(formattedError.path ? { path: formattedError.path } : {}),
    extensions: { code: 'INTERNAL_SERVER_ERROR' },
  };
}
