# Propuesta: Catálogo con filtros y precio del dominio

## Why

El menú y el panel piden campos distintos del mismo catálogo. Con GraphQL cada pantalla elige los campos, pero los filtros tienen que seguir siendo seguros frente a inyección SQL y el precio tiene que salir de `calcularPrecio()`.

## What Changes

- Resolver `productos(filtro)` y `producto(id)` en `catalogo.resolver.ts`.
- Campo `Producto.precio` calculado con `calcularPrecio()` del dominio.

## Capabilities

### New Capabilities

- `catalogo`: consulta del menú con filtros combinables y precio calculado por el dominio.

### Modified Capabilities

Ninguna.

## Contrato SDL

Fragmento del esquema (`src/graphql/schema.graphql`) que agrega o usa este cambio:

```graphql
input FiltroProductos { tipo: TipoProducto  origen: String  texto: String  precioMax: Int  limit: Int }

type Query {
  productos(filtro: FiltroProductos): [Producto!]!
  producto(id: ID!): Producto
}

type Producto { id: ID!  tipo: TipoProducto!  nombre: String!  tamanio: String  gramosCafe: Int  variedad: Variedad  precio: Int! }
```

## Impact

- `src/graphql/resolvers/catalogo.resolver.ts`, `src/services/catalogo.service.ts`.
