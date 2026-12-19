# Diseño Técnico: Creación y Seguimiento Público de Pedidos en GraphQL (Funcionalidades 4 y 5)

## Decisiones de Arquitectura y Seguridad
1. Validar NuevoPedidoInput con Zod: mesaId entero positivo opcional y arreglo items de 1 a 20 elementos con cantidad 1 a 20.
2. Verificar existencia de mesa en tabla mesas y de cada producto activo en productos; si faltan, devolver BAD_USER_INPUT.
3. Delegar el cálculo del total a calcularPrecio() en pedidos.service.ts creando el pedido en estado PENDIENTE.
4. Resolver Pedido.mesa, Pedido.items e ItemPedido.producto mediante los loaders del contexto.
