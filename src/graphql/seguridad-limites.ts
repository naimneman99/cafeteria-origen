import {
  GraphQLError,
  Kind,
  type ASTNode,
  type ValidationContext,
  type ValidationRule,
} from 'graphql';

export const MAX_PROFUNDIDAD_GRAPHQL = 6;
export const LIMITE_BODY_GRAPHQL = '100kb';

/**
 * Niveles que suma la selección de `nodo`. `porFragmento` guarda el resultado de cada
 * fragmento para recorrerlo una sola vez: sin eso, fragmentos que se usan dos veces en
 * cadena duplican el trabajo en cada eslabón.
 */
function calcularProfundidadSeleccion(
  nodo: ASTNode,
  fragmentos: Record<string, ASTNode>,
  porFragmento: Map<string, number>
): number {
  if (!('selectionSet' in nodo) || !nodo.selectionSet) {
    return 0;
  }

  let max = 0;
  for (const seleccion of nodo.selectionSet.selections) {
    if (seleccion.kind === Kind.FIELD) {
      if (seleccion.name.value.startsWith('__')) continue;
      const sub = 1 + calcularProfundidadSeleccion(seleccion, fragmentos, porFragmento);
      if (sub > max) max = sub;
    } else if (seleccion.kind === Kind.INLINE_FRAGMENT) {
      const sub = calcularProfundidadSeleccion(seleccion, fragmentos, porFragmento);
      if (sub > max) max = sub;
    } else if (seleccion.kind === Kind.FRAGMENT_SPREAD) {
      const nombre = seleccion.name.value;
      const frag = fragmentos[nombre];
      if (!frag) continue;
      let sub = porFragmento.get(nombre);
      if (sub === undefined) {
        porFragmento.set(nombre, 0); // corta los ciclos, que rechaza la validación estándar
        sub = calcularProfundidadSeleccion(frag, fragmentos, porFragmento);
        porFragmento.set(nombre, sub);
      }
      if (sub > max) max = sub;
    }
  }
  return max;
}

/**
 * Regla de validación AST que bloquea consultas con profundidad mayor a `maxProfundidad` (falla 27).
 */
export function reglaLimiteProfundidad(maxProfundidad = MAX_PROFUNDIDAD_GRAPHQL): ValidationRule {
  return (context: ValidationContext) => ({
    Document(documento) {
      const fragmentos: Record<string, ASTNode> = {};
      for (const def of documento.definitions) {
        if (def.kind === Kind.FRAGMENT_DEFINITION) {
          fragmentos[def.name.value] = def;
        }
      }

      const porFragmento = new Map<string, number>();
      for (const def of documento.definitions) {
        if (def.kind === Kind.OPERATION_DEFINITION) {
          const profundidad = calcularProfundidadSeleccion(def, fragmentos, porFragmento);
          if (profundidad > maxProfundidad) {
            context.reportError(
              new GraphQLError(
                `La consulta supera la profundidad máxima permitida (${maxProfundidad}).`,
                {
                  nodes: [def],
                  extensions: { code: 'BAD_USER_INPUT' },
                }
              )
            );
          }
        }
      }
    },
  });
}

/**
 * En producción se desactiva la introspección (falla 25) y se ocultan las
 * sugerencias de nombres del esquema ("Did you mean...?", falla 31).
 */
export function introspeccionHabilitada(nodeEnv = process.env.NODE_ENV): boolean {
  return nodeEnv !== 'production';
}

export function limpiarSugerenciasEsquema(
  mensaje: string,
  nodeEnv = process.env.NODE_ENV
): string {
  if (nodeEnv !== 'production') {
    return mensaje;
  }
  return mensaje.replace(/\s*Did you mean[^?]*\?/gi, '').trim();
}
