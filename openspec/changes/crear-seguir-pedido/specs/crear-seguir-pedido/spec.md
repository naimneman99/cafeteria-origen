# Especificación: Creación y Seguimiento Público de Pedidos en GraphQL (Funcionalidades 4 y 5)

## Criterios de Aceptación (Dado / Cuando / Entonces)

### CA-1
- **Escenario:** Dado el catálogo semilla y la mesa 4, cuando se ejecuta crearPedido con 2 Espresso Mediano Colombia y 1 Muffin, entonces devuelve estado PENDIENTE, mesa 4 y total 17220.
- **Test asociado:** `tests/graphql-pedidos.test.ts`

### CA-2
- **Escenario:** Dado un NuevoPedidoInput sin mesaId, cuando se ejecuta crearPedido, entonces el pedido queda con mesa = null para retirar en la barra.
- **Test asociado:** `tests/graphql-pedidos.test.ts`

### CA-3
- **Escenario:** Dada una cantidad 0 o > 20, una mesa inexistente o un producto inexistente, cuando se ejecuta crearPedido, entonces devuelve BAD_USER_INPUT.
- **Test asociado:** `tests/graphql-pedidos.test.ts`

### CA-4
- **Escenario:** Dado un pedido creado, cuando un cliente sin sesión consulta pedido(id), entonces obtiene estado, ítems y total.
- **Test asociado:** `tests/graphql-pedidos.test.ts`
