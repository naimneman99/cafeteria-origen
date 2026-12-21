# Tasks

## 1. Tests en rojo (commit `test`)

- [ ] 1.1 CA-1 → `tests/graphql-infra.test.ts`: POST /graphql con `query Yo` devuelve `data`
- [ ] 1.2 CA-2 → `tests/graphql-infra.test.ts`: GET con query y con mutation devuelve 405 y el mensaje menciona POST /graphql
- [ ] 1.3 CA-3 → `tests/graphql-infra.test.ts`: POST text/plain sin preflight responde con status mayor o igual a 400
- [ ] 1.4 CA-4 → `tests/graphql-infra.test.ts`: unitario de `validarConZod`
- [ ] 1.5 CA-5 → `tests/graphql-infra.test.ts`: unitario de `exigirRol` con anónimo y CLIENTE
- [ ] 1.6 CA-6 → `tests/graphql-infra.test.ts`: unitario de `formatearErrorBase`
- [ ] 1.7 CA-7 → `tests/graphql-infra.test.ts`: construye ambos servidores y compara
- [ ] 1.8 CA-8 → `tests/front-graphql-cliente.test.ts`: happy-dom con fetch simulado; cobertura retroactiva de código ya mergeado (PR #20 y #21), por eso da verde al agregarse

## 2. Implementación (commit `feat`)

- [ ] 2.1 Montar Apollo en `src/graphql/servidor.ts` y registrarlo en `src/app.ts` — cubre CA-1, CA-2, CA-3 (`tests/graphql-infra.test.ts`)
- [ ] 2.2 Helpers de error y rol en `src/graphql/errores.ts` — cubre CA-4, CA-5, CA-6 (`tests/graphql-infra.test.ts`)
- [ ] 2.3 Extensión de test `resetear`/`sembrar` en `servidor.ts` y `resolvers/index.ts` — cubre CA-7 (`tests/graphql-infra.test.ts`)
- [ ] 2.4 Cliente `src/public/js/graphql.js` con `consultar(operacion, variables)` — cubre CA-8 (`tests/front-graphql-cliente.test.ts`)

## 3. Cierre

- [ ] 3.1 `npm run verificar` en verde y `npx openspec archive infra-graphql --yes`
