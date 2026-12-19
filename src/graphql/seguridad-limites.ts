import type { ValidationRule } from 'graphql';

export const MAX_PROFUNDIDAD_GRAPHQL = 99;
export const LIMITE_BODY_GRAPHQL = '5mb';

export function reglaLimiteProfundidad(): ValidationRule {
  return () => ({});
}

export function introspeccionHabilitada(_nodeEnv = process.env.NODE_ENV): boolean {
  return true;
}

export function limpiarSugerenciasEsquema(mensaje: string, _nodeEnv = process.env.NODE_ENV): string {
  return mensaje;
}
