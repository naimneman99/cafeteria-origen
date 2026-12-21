# Tasks

## 1. Tests en rojo (commit `test`)

- [x] 1.1 CA-1 → `tests/graphql-catalogo.test.ts`: lista completa y precio de referencia
- [x] 1.2 CA-2 → `tests/graphql-catalogo.test.ts`: un caso con los cuatro filtros combinados (tipo, origen, texto y precioMax); cada filtro por separado no tiene test propio
- [x] 1.3 CA-3 → `tests/graphql-catalogo.test.ts`: null e id inválido
- [x] 1.4 CA-4 → `tests/graphql-catalogo.test.ts`: payloads `' OR 1=1 --` (origen) y `'; DROP TABLE productos; --` (texto); los límites de longitud no tienen test propio

## 2. Implementación (commit `feat`)

- [x] 2.1 Resolvers `productos`/`producto` con Zod en `catalogo.resolver.ts` — cubre CA-1, CA-2, CA-3 (`tests/graphql-catalogo.test.ts`)
- [x] 2.2 Filtros parametrizados en `catalogo.service.ts` — cubre CA-2, CA-4 (`tests/graphql-catalogo.test.ts`)

## 3. Cierre

- [x] 3.1 `npm run verificar` en verde y `npx openspec archive catalogo-filtros --yes`
