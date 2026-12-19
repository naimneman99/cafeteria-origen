# Especificación: Cola de Pedidos, Máquina de Estados y DataLoader sin N+1 (Funcionalidades 6 y 10)

## Criterios de Aceptación (Dado / Cuando / Entonces)

### CA-1
- **Escenario:** Dado Query.pedidos, cuando consulta un anónimo devuelve UNAUTHENTICATED, un CLIENTE recibe FORBIDDEN y un BARISTA obtiene la lista.
- **Test asociado:** `tests/graphql-cola-dataloader.test.ts`

### CA-2
- **Escenario:** Dado un pedido PENDIENTE, cuando un BARISTA cambia su estado, solo acepta las transiciones válidas y rechaza saltos o cancelaciones tardías con BAD_USER_INPUT.
- **Test asociado:** `tests/graphql-cola-dataloader.test.ts`

### CA-3
- **Escenario:** Dados 20 pedidos con sus mesas, ítems y productos, cuando se consultan en una operación, se ejecutan como máximo 4 consultas SQL gracias a DataLoader.
- **Test asociado:** `tests/graphql-cola-dataloader.test.ts`
