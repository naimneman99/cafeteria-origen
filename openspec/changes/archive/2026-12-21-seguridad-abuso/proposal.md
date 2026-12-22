# Propuesta: Abuso de GraphQL (fallas 26, 28, 29 y 30)

## Why

Una petición GraphQL puede traer cien alias de `login`, listas enormes o un arreglo de 500 operaciones, y una query pública puede alcanzar datos privados navegando relaciones.

## What Changes

- Máximo 5 alias por operación y rate limit contado por intento de login (falla 26).
- Costo máximo 120 por operación y `limit` máximo 50 en listas (falla 28).
- Batching de hasta 5 operaciones por petición (falla 29).
- `Mesa.pedidos` exige rol de personal aunque se llegue desde `pedido(id)` (falla 30).

## Capabilities

### New Capabilities

- `abuso-graphql`: alias, costo, batching y autorización por campo.

### Modified Capabilities

Ninguna.

## Contrato SDL

Fragmento del esquema (`src/graphql/schema.graphql`) que agrega o usa este cambio:

```graphql
type Mesa { id: ID!  numero: Int!  pedidos(estado: EstadoPedido, limit: Int): [Pedido!]! }   # BARISTA, MOZO, ADMIN
type Query {
  pedidos(mesaId: Int, estado: EstadoPedido, limit: Int): [Pedido!]!   # limit máximo 50
  resenas(limit: Int): [Resena!]!
}
input FiltroProductos { tipo: TipoProducto  origen: String  texto: String  precioMax: Int  limit: Int }
```

## Impact

- `src/graphql/seguridad-abuso.ts`, `src/graphql/resolvers/cola.resolver.ts` (control en `Mesa.pedidos`).
