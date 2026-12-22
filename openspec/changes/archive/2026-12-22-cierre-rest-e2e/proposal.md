# Propuesta: cierre de la API REST y pruebas E2E

## Why

La consigna pide que las rutas REST del TP4 se eliminen y que toda la funcionalidad pase por `POST /graphql`. Hoy `src/app.ts` todavía las monta: cada operación tiene dos puertas y la vieja no tiene los límites nuevos. Además faltan los recorridos E2E y parte de la batería del TP4 sigue escrita contra REST.

## What Changes

- Se eliminan `src/routes/{auth,productos,pedidos,reportes,comentarios,admin,debug}.routes.ts`.
- Quedan `GET /api/salud`, `POST /api/admin/imagenes` y `GET /api/csrf-token`. Esta última se conserva porque la subida de imágenes exige el token anti-CSRF del TP4.
- Los tests `node:test` del TP4 se migran a Vitest contra `/graphql` y se borran los originales.
- `check:security` pasa a revisar los resolvers y la ruta de imágenes, sin aflojar ningún patrón.
- Se agregan recorridos E2E con Playwright y los unitarios de validaciones Zod y `formatError`.
- README: cómo levantar y probar, esquema y un ejemplo de cada operación.

## Capabilities

### New Capabilities

- `cierre-rest`: superficie HTTP final, batería del TP4 sobre GraphQL y recorridos E2E.

### Modified Capabilities

Ninguna.

## Contrato SDL

El esquema no cambia. Los E2E usan las mutaciones que ya existen solo con `NODE_ENV=test`:

```graphql
extend type Mutation {
  resetear: Boolean!
  sembrar: Boolean!
}
```

## Impact

- `src/app.ts`, `src/routes/`, `src/middleware/csrf.ts`, `scripts/check-security.ts`, `vitest*.config.ts`, `playwright.config.ts`, `tests/`, `e2e/`, `README.md`.
- Se pierden respecto del TP4 las funciones que la consigna no incluye en el esquema (ya registradas en `REST-VS-GRAPHQL.md`).
