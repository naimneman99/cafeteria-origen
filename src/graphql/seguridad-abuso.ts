import {
  GraphQLError,
  Kind,
  type ASTNode,
  type ValidationContext,
  type ValidationRule,
} from 'graphql';
import {
  errorDemasiadasPeticiones,
  errorEntradaInvalida,
  exigirRol,
} from './errores';
import type { GraphQLContext } from './contexto';

export const MAX_ALIAS_POR_OPERACION = 5;
export const MAX_COMPLEJIDAD_OPERACION = 120;
export const MAX_BATCH_OPERACIONES = 5;
export const MAX_LIMITE_PAGINACION = 50;
export const LIMITE_INTENTOS_LOGIN = 5;
const VENTANA_LOGIN_MS = 15 * 60 * 1000;

interface RegistroIntentos {
  cantidad: number;
  venceEn: number;
}

const intentosLoginPorClave = new Map<string, RegistroIntentos>();

export function limpiarIntentosLogin(): void {
  intentosLoginPorClave.clear();
}

/**
 * Reserva atómicamente un intento de login ANTES del await de bcrypt (evita TOCTOU
 * frente a peticiones concurrentes o en batch, fallas 12 y 26).
 */
export function verificarCupoIntentoLogin(ip: string, usuario: string): void {
  const ahora = Date.now();
  const claves = [`ip:${ip}`, `usr:${usuario.toLowerCase()}`];

  for (const clave of claves) {
    const reg = intentosLoginPorClave.get(clave);
    if (reg && ahora < reg.venceEn && reg.cantidad >= LIMITE_INTENTOS_LOGIN) {
      throw errorDemasiadasPeticiones(
        'Demasiados intentos de inicio de sesión. Intentá nuevamente más tarde.'
      );
    }
  }

  for (const clave of claves) {
    const actual = intentosLoginPorClave.get(clave);
    if (!actual || ahora >= actual.venceEn) {
      intentosLoginPorClave.set(clave, { cantidad: 1, venceEn: ahora + VENTANA_LOGIN_MS });
    } else {
      actual.cantidad += 1;
    }
  }
}

export function registrarFalloLogin(_ip: string, _usuario: string): void {
  // El cupo ya fue reservado de forma sincrónica en verificarCupoIntentoLogin.
}

export function limpiarFallosLoginUsuario(usuario: string, ip?: string): void {
  intentosLoginPorClave.delete(`usr:${usuario.toLowerCase()}`);
  if (ip) {
    const regIp = intentosLoginPorClave.get(`ip:${ip}`);
    if (regIp && regIp.cantidad > 0) {
      regIp.cantidad -= 1;
    }
  }
}

/**
 * Falla 30: autorización explícita en el resolver del campo relacional Mesa.pedidos
 * para impedir que una consulta pública escale hacia pedidos de otros clientes.
 */
export function verificarAccesoCampoMesa(ctx: GraphQLContext): void {
  exigirRol(ctx, ['barista', 'mozo', 'admin']);
}

/**
 * Valida y acota el parámetro `limit` de cualquier listado (falla 28).
 */
export function resolverLimitePaginacion(
  limit: number | null | undefined,
  porDefecto = MAX_LIMITE_PAGINACION
): number {
  if (limit === undefined || limit === null) {
    return porDefecto;
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMITE_PAGINACION) {
    throw errorEntradaInvalida(
      `El límite de paginación debe estar entre 1 y ${MAX_LIMITE_PAGINACION}.`
    );
  }
  return limit;
}

/**
 * Verifica que un arreglo de operaciones GraphQL por batch no supere el tope (falla 29).
 */
export function validarBatchingHttp(cuerpo: unknown): { ok: true } | { ok: false; mensaje: string } {
  if (Array.isArray(cuerpo) && cuerpo.length > MAX_BATCH_OPERACIONES) {
    return {
      ok: false,
      mensaje: `No se permiten más de ${MAX_BATCH_OPERACIONES} operaciones por petición.`,
    };
  }
  return { ok: true };
}

const CAMPOS_LISTA_COSTOSOS = new Set(['productos', 'pedidos', 'resenas', 'items', 'reportePorOrigen', 'usuarios']);

interface PesoSeleccion {
  alias: number;
  costo: number;
}

/**
 * Suma alias y costo de la selección de `nodo`. Cada uso de un fragmento suma completo,
 * pero el fragmento se recorre una sola vez (`porFragmento`): sin eso, fragmentos que se
 * usan dos veces en cadena duplican el trabajo en cada eslabón.
 */
function analizarOperacionAst(
  nodo: ASTNode,
  fragmentos: Record<string, ASTNode>,
  porFragmento: Map<string, PesoSeleccion>
): PesoSeleccion {
  if (!('selectionSet' in nodo) || !nodo.selectionSet) {
    return { alias: 0, costo: 0 };
  }

  let alias = 0;
  let costo = 0;

  for (const sel of nodo.selectionSet.selections) {
    if (sel.kind === Kind.FIELD) {
      if (sel.alias) alias += 1;
      const nombreCampo = sel.name.value;
      const pesoBase = CAMPOS_LISTA_COSTOSOS.has(nombreCampo) ? 8 : 1;
      const hijos = analizarOperacionAst(sel, fragmentos, porFragmento);
      alias += hijos.alias;
      costo += pesoBase + (CAMPOS_LISTA_COSTOSOS.has(nombreCampo) ? hijos.costo * 2 : hijos.costo);
    } else if (sel.kind === Kind.INLINE_FRAGMENT) {
      const hijos = analizarOperacionAst(sel, fragmentos, porFragmento);
      alias += hijos.alias;
      costo += hijos.costo;
    } else if (sel.kind === Kind.FRAGMENT_SPREAD) {
      const nombre = sel.name.value;
      const frag = fragmentos[nombre];
      if (!frag) continue;
      let hijos = porFragmento.get(nombre);
      if (!hijos) {
        porFragmento.set(nombre, { alias: 0, costo: 0 }); // corta los ciclos, que rechaza la validación estándar
        hijos = analizarOperacionAst(frag, fragmentos, porFragmento);
        porFragmento.set(nombre, hijos);
      }
      alias += hijos.alias;
      costo += hijos.costo;
    }
  }

  return { alias, costo };
}

/**
 * Reglas AST contra abuso de alias (falla 26) y consultas excesivamente costosas (falla 28).
 */
export function reglaLimitesAliasYCosto(
  maxAlias = MAX_ALIAS_POR_OPERACION,
  maxCosto = MAX_COMPLEJIDAD_OPERACION
): ValidationRule {
  return (context: ValidationContext) => ({
    Document(documento) {
      const fragmentos: Record<string, ASTNode> = {};
      for (const def of documento.definitions) {
        if (def.kind === Kind.FRAGMENT_DEFINITION) {
          fragmentos[def.name.value] = def;
        }
      }

      const porFragmento = new Map<string, PesoSeleccion>();
      for (const def of documento.definitions) {
        if (def.kind === Kind.OPERATION_DEFINITION) {
          const { alias, costo } = analizarOperacionAst(def, fragmentos, porFragmento);
          if (alias > maxAlias) {
            context.reportError(
              new GraphQLError(
                `La operación supera el máximo de ${maxAlias} alias permitidos.`,
                {
                  nodes: [def],
                  extensions: { code: 'TOO_MANY_REQUESTS' },
                }
              )
            );
          }
          if (costo > maxCosto) {
            context.reportError(
              new GraphQLError(
                `La operación supera el costo máximo permitido (${maxCosto}).`,
                {
                  nodes: [def],
                  extensions: { code: 'TOO_MANY_REQUESTS' },
                }
              )
            );
          }
        }
      }
    },
  });
}
