# Plan de Tareas (TDD): Creación y Seguimiento Público de Pedidos en GraphQL (Funcionalidades 4 y 5)

- [ ] **Tarea 1 (CA-1):** implementar prueba en `tests/graphql-pedidos.test.ts` y código mínimo para cumplir: *Dado el catálogo semilla y la mesa 4, cuando se ejecuta crearPedido con 2 Espresso Mediano Colombia y 1 Muffin, entonces devuelve estado PENDIENTE, mesa 4 y total 17220.*
- [ ] **Tarea 2 (CA-2):** implementar prueba en `tests/graphql-pedidos.test.ts` y código mínimo para cumplir: *Dado un NuevoPedidoInput sin mesaId, cuando se ejecuta crearPedido, entonces el pedido queda con mesa = null para retirar en la barra.*
- [ ] **Tarea 3 (CA-3):** implementar prueba en `tests/graphql-pedidos.test.ts` y código mínimo para cumplir: *Dada una cantidad 0 o > 20, una mesa inexistente o un producto inexistente, cuando se ejecuta crearPedido, entonces devuelve BAD_USER_INPUT.*
- [ ] **Tarea 4 (CA-4):** implementar prueba en `tests/graphql-pedidos.test.ts` y código mínimo para cumplir: *Dado un pedido creado, cuando un cliente sin sesión consulta pedido(id), entonces obtiene estado, ítems y total.*
