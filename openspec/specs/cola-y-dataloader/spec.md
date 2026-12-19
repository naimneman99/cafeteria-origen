# Especificación Vigente: Cola de Pedidos, Máquina de Estados y DataLoader sin N+1 (Funcionalidades 6 y 10)

- **Origen:** archivada desde `openspec/changes/cola-y-dataloader/`
- **SDL:** `Query.pedidos(mesaId: Int, estado: EstadoPedido, limit: Int): [Pedido!]! / Mutation.cambiarEstadoPedido(id: ID!, estado: EstadoPedido!): Pedido! / Mesa.pedidos`
- **Errores:** `UNAUTHENTICATED`, `FORBIDDEN`, `BAD_USER_INPUT`, `NOT_FOUND`

## Criterios de Aceptación Verificados

- **CA-1** (`tests/graphql-cola-dataloader.test.ts`): Dado Query.pedidos, cuando consulta un anónimo devuelve UNAUTHENTICATED, un CLIENTE recibe FORBIDDEN y un BARISTA obtiene la lista.
- **CA-2** (`tests/graphql-cola-dataloader.test.ts`): Dado un pedido PENDIENTE, cuando un BARISTA cambia su estado, solo acepta las transiciones válidas y rechaza saltos o cancelaciones tardías con BAD_USER_INPUT.
- **CA-3** (`tests/graphql-cola-dataloader.test.ts`): Dados 20 pedidos con sus mesas, ítems y productos, cuando se consultan en una operación, se ejecutan como máximo 4 consultas SQL gracias a DataLoader.
