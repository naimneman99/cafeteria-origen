# limites-graphql Specification

## Purpose

Cerrar las fallas 25, 27, 31 y 32: que en producción no se pueda descargar el esquema ni descubrir operaciones por sugerencias, y que en cualquier entorno no se pueda anidar sin límite ni saturar el parser con un body enorme.

## Requirements

### Requirement: Introspección cerrada en producción
Con NODE_ENV=production la API MUST rechazar la introspección (`__schema` y `__type`) con `extensions.code = GRAPHQL_VALIDATION_FAILED`. Con otro NODE_ENV la introspección MAY seguir disponible. Sandbox y landing page ya están desactivados en producción y `GET /graphql` ya responde 405; este requisito no los modifica.

#### Scenario: CA-1 falla 25
- **GIVEN** (Dado) el servidor construido con `NODE_ENV=production`
- **WHEN** (Cuando) se envía por POST una consulta `__schema { types { name } }`
- **THEN** (Entonces) responde HTTP 400 con `errors[0].extensions.code = GRAPHQL_VALIDATION_FAILED` y sin datos del esquema (la respuesta no trae `data`)

### Requirement: Profundidad máxima
La API MUST rechazar, en todos los entornos y antes de ejecutar resolvers, las operaciones con más de 6 niveles de campos (cada campo, hoja incluida, cuenta un nivel; los campos `__*` no cuentan).

#### Scenario: CA-2 falla 27
- **GIVEN** (Dado) la consulta `pedido { mesa { pedidos { mesa { pedidos { mesa { pedidos { id } } } } } } }` (8 niveles) enviada con `NODE_ENV=test`
- **WHEN** (Cuando) se valida el documento
- **THEN** (Entonces) responde HTTP 400 con `errors[0].extensions.code = BAD_USER_INPUT` y el mensaje «La consulta supera la profundidad máxima permitida (6).», sin ejecutar ningún resolver

### Requirement: Sin sugerencias en producción
Con NODE_ENV=production los mensajes de error MUST NOT sugerir nombres del esquema («Did you mean …?»). Con `development` y `test` el mensaje MAY conservar la sugerencia.

#### Scenario: CA-3 falla 31
- **GIVEN** (Dado) el servidor con `NODE_ENV=production` y una mutación con un campo mal escrito, `cambiarRo`
- **WHEN** (Cuando) se ejecuta
- **THEN** (Entonces) responde HTTP 400 con `extensions.code = GRAPHQL_VALIDATION_FAILED` y un mensaje sin «Did you mean» ni `cambiarRol` (queda `Cannot query field "cambiarRo" on type "Mutation".`)

### Requirement: Tamaño de petición
POST /graphql MUST rechazar, en todos los entornos, los cuerpos mayores a 100 KB (102 400 bytes) antes de parsearlos.

#### Scenario: CA-4 falla 32
- **GIVEN** (Dado) un body JSON de 120 KB enviado con `Content-Type: application/json`
- **WHEN** (Cuando) se envía a POST /graphql
- **THEN** (Entonces) responde HTTP 413 con `errors[0].extensions.code = BAD_USER_INPUT` y `data: null`

### Requirement: Profundidad con fragmentos en tiempo lineal
El cálculo de profundidad MUST recorrer cada fragmento una sola vez por documento, sin importar cuántas veces se use, y MUST seguir contando los niveles que aporta cada fragmento.

#### Scenario: CA-5 falla 27 con fragmentos encadenados
- **GIVEN** (Dado) un documento con 12 fragmentos en cadena, donde cada uno usa dos veces al siguiente
- **WHEN** (Cuando) se valida
- **THEN** (Entonces) la regla lee la selección de cada fragmento una cantidad fija de veces (no una por cada uso), y una consulta de 8 niveles armada con fragmentos se sigue rechazando con «La consulta supera la profundidad máxima permitida (6).»
