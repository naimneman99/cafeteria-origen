# Propuesta: Infraestructura Apollo Server 4, Esquema SDL, Codegen y Entorno de Test en Memoria

## Motivación
Montar el endpoint único POST /graphql sobre el Express existente conservando las cabeceras y cookies del TP4, establecer el esquema SDL tipado con GraphQL Code Generator y permitir correr toda la pirámide de tests con Vitest y pg-mem sin depender de Docker.

## Fragmento SDL involucrado
```graphql
type Query { yo: Usuario } / type Mutation { resetear: Boolean!, sembrar: Boolean! } (solo NODE_ENV=test)
```

## Códigos de error (`extensions.code`)
- `BAD_USER_INPUT`
- `UNAUTHENTICATED`
- `FORBIDDEN`
- `INTERNAL_SERVER_ERROR`
- `BAD_REQUEST`
