# Diseño: Alias y costo con fragmentos repetidos

## Context

`reglaLimitesAliasYCosto` corre en la validación, antes de los resolvers, de forma sincrónica. Un recorrido exponencial ahí bloquea el *event loop* aunque la operación después se rechace.

## Goals / Non-Goals

**Goals:**

- Que el trabajo de la regla crezca en proporción al tamaño del documento.

**Non-Goals:**

- Cambiar los límites o limitar la cantidad de fragmentos.

## Casos de error

| Caso | `extensions.code` | Criterio |
| --- | --- | --- |
| Fragmentos encadenados que se usan dos veces | el que corresponda por el límite; la validación termina enseguida | CA-5 |

## Decisions

### Memoización por fragmento

- Un `Map` por documento, del nombre del fragmento a su resultado, compartido entre las operaciones del documento.
- Los ciclos entre fragmentos se cortan guardando un valor neutro antes de recorrer. Esos documentos ya los rechaza la validación estándar de GraphQL (`NoFragmentCycles`).

### Test sin medir tiempo

- El test llama a la regla y cuenta cuántas veces se lee la selección de los fragmentos. Medir milisegundos daría un test inestable.

## Risks / Trade-offs

- El `Map` ocupa una entrada por fragmento, acotada por el límite de 100 KB del body.
