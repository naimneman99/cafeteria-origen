# Tasks

## 1. Tests en rojo (commit `test`)

- [x] 1.1 CA-1 → `tests/graphql-pedidos.test.ts`: pedido de referencia de la consigna
- [x] 1.2 CA-2 → `tests/graphql-pedidos.test.ts`: mesaId omitido
- [x] 1.3 CA-3 → `tests/graphql-pedidos.test.ts`: cantidad 0 (con mensaje), mesa inexistente y producto inexistente; la cantidad mayor a 20 la rechaza el código pero no tiene test propio
- [x] 1.4 CA-4 → `tests/graphql-pedidos.test.ts`: contexto anónimo

## 2. Implementación (commit `feat`)

- [x] 2.1 `crearPedido` con Zod en `pedidos.resolver.ts` — cubre CA-1, CA-2, CA-3 (`tests/graphql-pedidos.test.ts`)
- [x] 2.2 `pedido(id)` y resolvers de campo — cubre CA-4 (`tests/graphql-pedidos.test.ts`)

## 3. Cierre

- [x] 3.1 `npm run verificar` en verde y `npx openspec archive crear-seguir-pedido --yes`
