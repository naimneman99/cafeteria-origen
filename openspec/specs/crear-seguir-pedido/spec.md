# Especificación Vigente: Creación y Seguimiento Público de Pedidos en GraphQL (Funcionalidades 4 y 5)

- **Origen:** archivada desde `openspec/changes/crear-seguir-pedido/`
- **SDL:** `input NuevoPedidoInput / Query.pedido(id: ID!): Pedido / Mutation.crearPedido(input: NuevoPedidoInput!): Pedido!`
- **Errores:** `BAD_USER_INPUT`, `NOT_FOUND`

## Criterios de Aceptación Verificados

- **CA-1** (`tests/graphql-pedidos.test.ts`): Dado el catálogo semilla y la mesa 4, cuando se ejecuta crearPedido con 2 Espresso Mediano Colombia y 1 Muffin, entonces devuelve estado PENDIENTE, mesa 4 y total 17220.
- **CA-2** (`tests/graphql-pedidos.test.ts`): Dado un NuevoPedidoInput sin mesaId, cuando se ejecuta crearPedido, entonces el pedido queda con mesa = null para retirar en la barra.
- **CA-3** (`tests/graphql-pedidos.test.ts`): Dada una cantidad 0 o > 20, una mesa inexistente o un producto inexistente, cuando se ejecuta crearPedido, entonces devuelve BAD_USER_INPUT.
- **CA-4** (`tests/graphql-pedidos.test.ts`): Dado un pedido creado, cuando un cliente sin sesión consulta pedido(id), entonces obtiene estado, ítems y total.
