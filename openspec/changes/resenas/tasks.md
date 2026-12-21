# Tasks

## 1. Tests en rojo (commit `test`)

- [ ] 1.1 CA-1 → `tests/graphql-resenas.test.ts`: contexto anónimo
- [ ] 1.2 CA-2 → `tests/graphql-resenas.test.ts`: cada caso límite
- [ ] 1.3 CA-3 → `tests/graphql-resenas.test.ts`: ida y vuelta del texto

## 2. Implementación (commit `feat`)

- [ ] 2.1 `crearResena` con `exigirSesion` y Zod en `resenas.resolver.ts` — cubre CA-1, CA-2 (`tests/graphql-resenas.test.ts`)
- [ ] 2.2 `resenas` y resolver de tipo — cubre CA-3 (`tests/graphql-resenas.test.ts`)

## 3. Cierre

- [ ] 3.1 `npm run verificar` en verde y `npx openspec archive resenas --yes`
