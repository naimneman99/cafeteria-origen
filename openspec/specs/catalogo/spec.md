# catalogo Specification

## Purpose

Permitir que cada pantalla consulte el catálogo filtrando por tipo, origen, texto y precio máximo, con el precio que calcula el dominio.

## Requirements

### Requirement: Precio calculado por el dominio
El campo precio MUST ser el resultado de calcularPrecio() en pesos enteros.

#### Scenario: CA-1 catálogo completo con precio del dominio
- **GIVEN** (Dado) el catálogo semilla
- **WHEN** (Cuando) se consulta `productos` sin filtro
- **THEN** (Entonces) devuelve los 20 productos y el expreso mediano de Colombia vale 7360

### Requirement: Filtros combinables
productos(filtro) MUST devolver solo los productos que cumplen todas las condiciones presentes.

#### Scenario: CA-2 filtros combinados
- **GIVEN** (Dado) un `FiltroProductos` con tipo, origen, texto y precioMax
- **WHEN** (Cuando) se consulta `productos(filtro)`
- **THEN** (Entonces) devuelve únicamente los productos que cumplen todas las condiciones

### Requirement: Producto por id
producto(id) MUST devolver null si el producto no existe y BAD_USER_INPUT si el id es inválido.

#### Scenario: CA-3 producto inexistente o id inválido
- **GIVEN** (Dado) un id inexistente y un id con formato inválido
- **WHEN** (Cuando) se consulta `producto(id)`
- **THEN** (Entonces) devuelve `null` para el inexistente y `BAD_USER_INPUT` para el inválido

### Requirement: Filtros parametrizados
Los filtros de texto MUST tratarse como datos literales y nunca alterar la consulta SQL. `origen` admite hasta 40 caracteres y `texto` hasta 100; un valor más largo se rechaza con `BAD_USER_INPUT` en lugar de devolver una lista vacía.

#### Scenario: CA-4 payloads de inyección como texto literal
- **GIVEN** (Dado) los payloads `' OR 1=1 --` en `origen` y `'; DROP TABLE productos; --` en `texto`, ambos dentro de los límites de longitud
- **WHEN** (Cuando) se consulta `productos(filtro)`
- **THEN** (Entonces) responde una lista vacía, sin error ni fuga de datos
