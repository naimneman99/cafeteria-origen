# Tasks

## 1. Tests en rojo (commit `test`)

- [ ] 1.1 CA-1 → `tests/graphql-admin.test.ts`: las cuatro operaciones con cada contexto
- [ ] 1.2 CA-2 → `tests/graphql-admin.test.ts`: otro usuario y el propio
- [ ] 1.3 CA-3 → `tests/graphql-admin.test.ts`: hosts maliciosos
- [ ] 1.4 CA-4 → `tests/graphql-admin.test.ts`: totales por origen
- [ ] 1.5 CA-5 → `tests/graphql-admin.test.ts`: fechas inválidas

## 2. Implementación (commit `feat`)

- [ ] 2.1 Resolvers con `exigirRol` en `admin.resolver.ts` — cubre CA-1, CA-2 (`tests/graphql-admin.test.ts`)
- [ ] 2.2 `probarConexion` con lista blanca — cubre CA-3 (`tests/graphql-admin.test.ts`)
- [ ] 2.3 `reportePorOrigen` con `esquemaRangoFechas` — cubre CA-4, CA-5 (`tests/graphql-admin.test.ts`)

## 3. Cierre

- [ ] 3.1 `npm run verificar` en verde y `npx openspec archive admin-operaciones --yes`
