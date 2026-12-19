# Propuesta: Creación y Seguimiento Público de Pedidos en GraphQL (Funcionalidades 4 y 5)

## Motivación
Permitir que un cliente cree pedidos validando rangos estrictos con Zod (1..20 ítems y cantidades 1..20) calculando el total con calcularPrecio() del dominio, y que pueda consultar el estado de su pedido por ID en una sola llamada.

## Fragmento SDL involucrado
```graphql
input NuevoPedidoInput / Query.pedido(id: ID!): Pedido / Mutation.crearPedido(input: NuevoPedidoInput!): Pedido!
```

## Códigos de error (`extensions.code`)
- `BAD_USER_INPUT`
- `NOT_FOUND`
