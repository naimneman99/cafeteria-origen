import type { ValidationRule } from 'graphql';
import type { GraphQLContext } from './contexto';

export const MAX_ALIAS_POR_OPERACION = 999;
export const MAX_COMPLEJIDAD_OPERACION = 9999;
export const MAX_BATCH_OPERACIONES = 999;
export const MAX_LIMITE_PAGINACION = 50;

export function limpiarIntentosLogin(): void {}
export function verificarCupoIntentoLogin(_ip: string, _usuario: string): void {}
export function registrarFalloLogin(_ip: string, _usuario: string): void {}
export function limpiarFallosLoginUsuario(_usuario: string, _ip?: string): void {}

export function verificarAccesoCampoMesa(_ctx: GraphQLContext): void {}

export function resolverLimitePaginacion(limit: number | null | undefined, porDefecto = 50): number {
  return limit ?? porDefecto;
}

export function validarBatchingHttp(_cuerpo: unknown): { ok: true } | { ok: false; mensaje: string } {
  return { ok: true };
}

export function reglaLimitesAliasYCosto(): ValidationRule {
  return () => ({});
}
