# Tasks

## 1. Tests en rojo (commit `test`)

- [x] 1.1 CA-1 → `tests/graphql-resenas.test.ts`: contexto anónimo
- [x] 1.2 CA-2 → `tests/graphql-resenas.test.ts`: cada caso límite
- [x] 1.3 CA-3 → `tests/graphql-resenas.test.ts`: ida y vuelta del texto

## 2. Implementación (commit `feat`)

- [x] 2.1 `crearResena` con `exigirSesion` y Zod en `resenas.resolver.ts` — cubre CA-1, CA-2 (`tests/graphql-resenas.test.ts`)
- [x] 2.2 `resenas` y resolver de tipo — cubre CA-3 (`tests/graphql-resenas.test.ts`)

## 3. Cierre

- [x] 3.1 `npm run verificar` en verde y `npx openspec archive resenas --yes`
