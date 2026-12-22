# Diseño: Cola de la barra, transiciones de estado y DataLoader

## Context

Los resolvers de campo de la rama 03 resuelven ítems y productos uno por uno. Con 20 pedidos eso es N+1.

## Goals / Non-Goals

**Goals:**

- Como máximo 4 consultas SQL para 20 pedidos con ítems, productos y mesas.
- Transiciones: PENDIENTE → EN_PREPARACION → LISTO → ENTREGADO, y CANCELADO solo desde PENDIENTE.

**Non-Goals:**

- La pantalla `barra.html` (rama 05).

## Casos de error

| Caso | `extensions.code` | Criterio |
| --- | --- | --- |
| `pedidos` sin sesión | `UNAUTHENTICATED` | CA-1 |
| `pedidos` con rol CLIENTE | `FORBIDDEN` | CA-1 |
| Transición inválida | `BAD_USER_INPUT` | CA-2 |

## Decisions

### Resolvers

- `Query.pedidos`, `Mutation.cambiarEstadoPedido` y `Mesa.pedidos` en `cola.resolver.ts`, con `exigirRol`.

### Servicios

- `esTransicionEstadoValida(actual, siguiente)` en `pedidos.service.ts` es la única fuente de las transiciones; el resolver no las duplica.

### Loaders

- `productoPorId`, `mesaPorNumero`, `itemsPorPedidoId` y `pedidosPorMesaNumero` en `loaders.ts`, con `IN (...)` parametrizado y loaders nuevos por petición.

### Validación con Zod

- `esquemaCambiarEstado` (id positivo y estado enum) y `esquemaFiltroPedidos`.

## Risks / Trade-offs

- Inyección SQL (fallas 1–4 del TP4): todo argumento llega como variable GraphQL y cada servicio lo pasa como parámetro posicional (`$1`, `$2`), nunca concatenado.
- Autorización (fallas 18–19): el rol se controla en cada resolver, no en el front.
- Caché de DataLoader compartida entre usuarios: se evita creando los loaders en el contexto de cada petición.
