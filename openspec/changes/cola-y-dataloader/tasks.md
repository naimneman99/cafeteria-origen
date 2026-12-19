# Plan de Tareas (TDD): Cola de Pedidos, Máquina de Estados y DataLoader sin N+1 (Funcionalidades 6 y 10)

- [x] **Tarea 1 (CA-1):** implementar prueba en `tests/graphql-cola-dataloader.test.ts` y código mínimo para cumplir: *Dado Query.pedidos, cuando consulta un anónimo devuelve UNAUTHENTICATED, un CLIENTE recibe FORBIDDEN y un BARISTA obtiene la lista.*
- [x] **Tarea 2 (CA-2):** implementar prueba en `tests/graphql-cola-dataloader.test.ts` y código mínimo para cumplir: *Dado un pedido PENDIENTE, cuando un BARISTA cambia su estado, solo acepta las transiciones válidas y rechaza saltos o cancelaciones tardías con BAD_USER_INPUT.*
- [x] **Tarea 3 (CA-3):** implementar prueba en `tests/graphql-cola-dataloader.test.ts` y código mínimo para cumplir: *Dados 20 pedidos con sus mesas, ítems y productos, cuando se consultan en una operación, se ejecutan como máximo 4 consultas SQL gracias a DataLoader.*
