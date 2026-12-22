# Diseño: Crear y seguir pedidos

## Context

El servicio del TP4 ya calcula subtotales y total con los precios del dominio y valida cantidades (falla 9).

## Goals / Non-Goals

**Goals:**

- El total lo calcula la API, nunca el front.
- Una mesa o un producto inexistente es un error de entrada, no un error interno.

**Non-Goals:**

- La cola de la barra y los cambios de estado (rama 04).

## Casos de error

| Caso | `extensions.code` | Criterio |
| --- | --- | --- |
| Cantidad fuera de 1..20, o más de 20 ítems | `BAD_USER_INPUT` | CA-3 |
| Mesa inexistente | `BAD_USER_INPUT` | CA-3 |
| Producto inexistente | `BAD_USER_INPUT` | CA-3 |
| `pedido(id)` inexistente | `(sin error: devuelve `null`)` | CA-4 |

## Decisions

### Resolvers

- `Mutation.crearPedido` y `Query.pedido` en `pedidos.resolver.ts`; `Pedido.mesa` y `Pedido.items` se resuelven aparte para poder pedirlos o no.

### Servicios

- `pedidos.service.ts` crea el pedido en estado PENDIENTE y calcula el total con `calcularPrecio()`.

### Loaders

- `Pedido.items` usa `itemsPorPedidoId` e `ItemPedido.producto` usa `productoPorId` (rama 04 los optimiza).

### Validación con Zod

- `esquemaNuevoPedido`: `mesaId` entero positivo opcional, `items` de 1 a 20, `cantidad` entera de 1 a 20.

## Risks / Trade-offs

- Inyección SQL (fallas 1–4 del TP4): todo argumento llega como variable GraphQL y cada servicio lo pasa como parámetro posicional (`$1`, `$2`), nunca concatenado.
- Falla 9 del TP4: cantidades negativas, decimales o enormes se rechazan en el resolver y en el servicio.
- Enumeración de ids: `pedido(id)` es público por diseño (conocer el id alcanza), pero no expone la mesa con sus otros pedidos (falla 30, rama 13).
