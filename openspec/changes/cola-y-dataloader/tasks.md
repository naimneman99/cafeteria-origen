# Tasks

## 1. Tests en rojo (commit `test`)

- [ ] 1.1 CA-1 → `tests/graphql-cola-dataloader.test.ts`: contextos anónimo, cliente y barista
- [ ] 1.2 CA-2 → `tests/graphql-cola-dataloader.test.ts`: camino feliz, salto inválido y cancelación tardía por GraphQL (CANCELADO desde PENDIENTE se prueba solo en el unitario de 1.3)
- [ ] 1.3 CA-4 → `tests/unit/transiciones.test.ts`: unitario de los 25 pares y de un estado desconocido
- [ ] 1.4 CA-3 → `tests/graphql-cola-dataloader.test.ts`: cuenta las consultas de `db.query`

## 2. Implementación (commit `feat`)

- [ ] 2.1 Resolvers de cola con `exigirRol` en `cola.resolver.ts` — cubre CA-1, CA-2 (`tests/graphql-cola-dataloader.test.ts`); la regla «MOZO no puede cambiar estados» no tiene test propio
- [ ] 2.2 Máquina de estados en `pedidos.service.ts`, que rechaza estados actuales desconocidos y mantiene como conocidos los valores de BD de REST — cubre CA-2, CA-4 (`tests/unit/transiciones.test.ts`; los valores de BD no tienen test propio)
- [ ] 2.3 DataLoader en `loaders.ts` — cubre CA-3 (`tests/graphql-cola-dataloader.test.ts`)

## 3. Cierre

- [ ] 3.1 `npm run verificar` en verde y `npx openspec archive cola-y-dataloader --yes`
