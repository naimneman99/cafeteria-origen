# Propuesta: Catálogo con Filtros Parametrizados y Precio del Dominio (Funcionalidades 2 y 3)

## Motivación
Exponer el catálogo en GraphQL filtrando por tipo, origen, texto y precio máximo de forma parametrizada y delegando siempre el precio a calcularPrecio().

## Fragmento SDL involucrado
```graphql
Query.productos(filtro: FiltroProductos): [Producto!]! / Query.producto(id: ID!): Producto
```

## Códigos de error (`extensions.code`)
- `BAD_USER_INPUT`
