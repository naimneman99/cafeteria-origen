# Propuesta: Infraestructura GraphQL: Apollo Server 4 en POST /graphql

## Why

La API REST obliga a varias llamadas por pantalla y devuelve siempre el objeto completo. Antes de migrar cada funcionalidad hace falta la base común: el endpoint, el formato de errores, el control de rol y un entorno de test en memoria.

## What Changes

- Montar Apollo Server 4 (`@apollo/server`, `expressMiddleware`) sobre el Express del TP4 en `POST /graphql`; `GET /graphql` responde 405.
- Escribir el esquema de referencia en `src/graphql/schema.graphql` y generar los tipos con `npm run codegen`.
- Agregar los helpers `validarConZod`, `exigirSesion`, `exigirRol` y `formatError` en `src/graphql/errores.ts`.
- Agregar `resetear` y `sembrar`, que existen solo con `NODE_ENV=test`, y la base en memoria con pg-mem para `npm test`.
- Agregar el cliente único `public/js/graphql.js` con `consultar(operacion, variables)`.

## Capabilities

### New Capabilities

- `api-graphql-base`: endpoint único, manejo de errores tipados, control de rol reutilizable y entorno de test sin Docker.

### Modified Capabilities

Ninguna.

## Contrato SDL

Fragmento del esquema (`src/graphql/schema.graphql`) que agrega o usa este cambio:

```graphql
type Query { yo: Usuario }

# Solo con NODE_ENV=test (extensión que no está en el esquema de producción)
extend type Mutation {
  resetear: Boolean!
  sembrar: Boolean!
}
```

## Impact

- `src/app.ts`, `src/graphql/*`, `src/inicializar.ts`, `codegen.ts`, `vitest*.config.ts`, `package.json` (Apollo 4.13.0, graphql 16.15.0, DataLoader, Zod, pg-mem).
