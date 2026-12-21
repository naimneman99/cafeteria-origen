# abuso-graphql Specification

## Purpose

Cerrar las fallas 26, 28, 29 y 30: que una sola petición no pueda multiplicar intentos de login, costo u operaciones, ni llegar a datos privados por una relación.

## Requirements

### Requirement: Alias y rate limit por intento
La API MUST rechazar operaciones con más de 5 alias y MUST contar el rate limit por intento de login.

#### Scenario: CA-1 falla 26
- **GIVEN** (Dado) una operación con más de 5 alias de `login`, o más de 5 intentos fallidos repartidos en peticiones
- **WHEN** (Cuando) se envían
- **THEN** (Entonces) responde `TOO_MANY_REQUESTS`

### Requirement: Costo y paginación
La API MUST rechazar operaciones con costo mayor a 120 y limit mayor a 50.

#### Scenario: CA-2 falla 28
- **GIVEN** (Dado) una operación con muchas listas anidadas o `limit: 500`
- **WHEN** (Cuando) se valida
- **THEN** (Entonces) responde `TOO_MANY_REQUESTS` por costo o `BAD_USER_INPUT` por limit

### Requirement: Batching acotado
POST /graphql MUST rechazar arreglos de más de 5 operaciones.

#### Scenario: CA-3 falla 29
- **GIVEN** (Dado) un POST con un arreglo de 6 operaciones
- **WHEN** (Cuando) llega al servidor
- **THEN** (Entonces) responde HTTP 429 con `TOO_MANY_REQUESTS` sin ejecutar ninguna

### Requirement: Autorización por campo
Mesa.pedidos MUST exigir rol de personal también cuando se llega desde una query pública.

#### Scenario: CA-4 falla 30
- **GIVEN** (Dado) la query pública `pedido(id) { mesa { pedidos { id } } }`
- **WHEN** (Cuando) la ejecutan un anónimo y un CLIENTE
- **THEN** (Entonces) responde `UNAUTHENTICATED` y `FORBIDDEN` en `mesa.pedidos`
