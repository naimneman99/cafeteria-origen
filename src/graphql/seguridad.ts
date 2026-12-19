import type { GraphQLFormattedError, ValidationRule } from 'graphql';
import { formatearErrorBase } from './errores';
import {
  introspeccionHabilitada,
  LIMITE_BODY_GRAPHQL,
  limpiarSugerenciasEsquema,
  reglaLimiteProfundidad,
} from './seguridad-limites';
import { reglaLimitesAliasYCosto, validarBatchingHttp } from './seguridad-abuso';

export { LIMITE_BODY_GRAPHQL, introspeccionHabilitada, validarBatchingHttp };

export function obtenerReglasValidacionSeguridad(): ValidationRule[] {
  return [reglaLimiteProfundidad(), reglaLimitesAliasYCosto()];
}

export function formatErrorSeguridad(
  formattedError: GraphQLFormattedError,
  _error: unknown,
  nodeEnv = process.env.NODE_ENV
): GraphQLFormattedError {
  return formatearErrorBase(formattedError, (msg) => limpiarSugerenciasEsquema(msg, nodeEnv));
}
