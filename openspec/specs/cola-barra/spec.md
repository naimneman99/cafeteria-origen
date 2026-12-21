# cola-barra Specification

## Purpose

Dar al personal la cola de pedidos por estado, permitir solo las transiciones válidas y resolver listas de pedidos sin consultas N+1.

## Requirements

### Requirement: Cola reservada al personal
pedidos MUST exigir rol BARISTA, MOZO o ADMIN.

#### Scenario: CA-1 control de rol de la cola
- **GIVEN** (Dado) la query `pedidos`
- **WHEN** (Cuando) la consultan un anónimo, un CLIENTE y una BARISTA
- **THEN** (Entonces) responde `UNAUTHENTICATED`, `FORBIDDEN` y la lista, respectivamente

### Requirement: Transiciones válidas
cambiarEstadoPedido MUST aceptar solo las transiciones de la máquina de estados y rechazar el resto con BAD_USER_INPUT. Solo pueden invocarlo BARISTA y ADMIN: un MOZO recibe `FORBIDDEN` (a diferencia de la query `pedidos`, que también admite MOZO). Los valores que REST dejó en la base de datos (`abierto`, `preparando`, `listo`, `entregado`, `cancelado`) son estados conocidos y equivalen a PENDIENTE, EN_PREPARACION, LISTO, ENTREGADO y CANCELADO.

#### Scenario: CA-2 transiciones por API
- **GIVEN** (Dado) un pedido PENDIENTE
- **WHEN** (Cuando) una BARISTA lo avanza y luego intenta saltos o cancelaciones tardías
- **THEN** (Entonces) acepta el camino válido y rechaza el salto y la cancelación tardía con `BAD_USER_INPUT`

#### Scenario: CA-4 tabla completa de transiciones
- **GIVEN** (Dado) cada par (estado actual, estado siguiente) de los cinco estados
- **WHEN** (Cuando) se evalúa `esTransicionEstadoValida`
- **THEN** (Entonces) solo devuelve verdadero para PENDIENTE→EN_PREPARACION, EN_PREPARACION→LISTO, LISTO→ENTREGADO y PENDIENTE→CANCELADO, y un estado actual desconocido no permite ninguna transición

### Requirement: Sin N+1
Una consulta de 20 pedidos con ítems, productos y mesas MUST resolverse con un número constante de consultas SQL.

#### Scenario: CA-3 20 pedidos en 4 consultas
- **GIVEN** (Dado) 20 pedidos con mesas, ítems y productos
- **WHEN** (Cuando) se consultan en una sola operación
- **THEN** (Entonces) se ejecutan como máximo 4 consultas SQL
