# pedidos Specification

## Purpose

Permitir que un cliente cree un pedido para una mesa o para retirar en la barra, y lo siga por su id sin iniciar sesión.

## Requirements

### Requirement: Alta de pedido
crearPedido MUST crear el pedido en estado PENDIENTE con el total calculado por la API.

#### Scenario: CA-1 pedido de ejemplo del TP3
- **GIVEN** (Dado) el catálogo semilla y la mesa 4
- **WHEN** (Cuando) se crea un pedido con 2 expresos medianos de Colombia y 1 muffin
- **THEN** (Entonces) devuelve estado PENDIENTE, mesa 4 y total 17220

#### Scenario: CA-2 pedido para retirar en la barra
- **GIVEN** (Dado) un `NuevoPedidoInput` sin `mesaId`
- **WHEN** (Cuando) se ejecuta `crearPedido`
- **THEN** (Entonces) el pedido queda con `mesa = null`

### Requirement: Validación de ítems
crearPedido MUST rechazar con BAD_USER_INPUT cantidades fuera de rango y referencias inexistentes.

#### Scenario: CA-3 entrada inválida
- **GIVEN** (Dado) una cantidad 0, una mesa inexistente o un producto inexistente
- **WHEN** (Cuando) se ejecuta `crearPedido`
- **THEN** (Entonces) responde `BAD_USER_INPUT` en los tres casos (para la cantidad 0, con el mensaje «La cantidad debe estar entre 1 y 20»)

### Requirement: Seguimiento público
pedido(id) MUST poder consultarse sin sesión.

#### Scenario: CA-4 seguimiento sin sesión
- **GIVEN** (Dado) un pedido creado
- **WHEN** (Cuando) un anónimo consulta `pedido(id)`
- **THEN** (Entonces) obtiene estado, ítems y total
