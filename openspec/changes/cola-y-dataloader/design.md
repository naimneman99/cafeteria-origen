# Diseño Técnico: Cola de Pedidos, Máquina de Estados y DataLoader sin N+1 (Funcionalidades 6 y 10)

## Decisiones de Arquitectura y Seguridad
1. Exigir rol BARISTA, MOZO o ADMIN en Query.pedidos y en Mesa.pedidos, y rol BARISTA o ADMIN en Mutation.cambiarEstadoPedido.
2. Validar transiciones permitidas: PENDIENTE -> EN_PREPARACION -> LISTO -> ENTREGADO, y CANCELADO únicamente desde PENDIENTE.
3. Implementar DataLoaders por petición en src/graphql/loaders.ts agrupando claves con consultas parametrizadas IN ($1, $2, ...).
