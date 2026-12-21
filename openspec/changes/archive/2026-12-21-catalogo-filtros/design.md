# Diseño: Catálogo con filtros y precio del dominio

## Context

El servicio de catálogo del TP4 ya usa consultas parametrizadas y `calcularPrecio()`. El resolver solo valida el filtro y delega.

## Goals / Non-Goals

**Goals:**

- Filtros combinables en una sola consulta.
- El precio nunca se recalcula fuera del dominio.

**Non-Goals:**

- Alta y edición de productos (no está en el esquema de referencia).

## Casos de error

| Caso | `extensions.code` | Criterio |
| --- | --- | --- |
| `producto(id)` con id que no es entero positivo | `BAD_USER_INPUT` | CA-3 |
| `producto(id)` inexistente | `(sin error: devuelve `null`)` | CA-3 |

## Decisions

### Resolvers

- `Query.productos` y `Query.producto` en `catalogo.resolver.ts`; `Producto.precio` como resolver de campo.

### Servicios

- `catalogo.service.ts` arma el `WHERE` con parámetros posicionales para cada filtro presente.

### Loaders

- `productoPorId` lo usan los ítems de pedido (rama 04); este cambio no agrega loaders.

### Validación con Zod

- `esquemaFiltro`: `tipo` enum, `origen`/`texto` string acotado, `precioMax` entero positivo; `esquemaIdPositivo` para `producto(id)`.

## Risks / Trade-offs

- Inyección SQL (fallas 1–4 del TP4): todo argumento llega como variable GraphQL y cada servicio lo pasa como parámetro posicional (`$1`, `$2`), nunca concatenado.
- Exposición de datos: `gramosCafe` existe en el esquema, pero el menú público no lo pide (rama 05).
