# api-graphql-base Specification

## Purpose

Exponer toda la API de Cafetería Origen en un único endpoint POST /graphql, con errores tipados por extensions.code y un entorno de test reproducible sin Docker.

## Requirements

### Requirement: Endpoint único POST /graphql
La API MUST atender todas las operaciones en POST /graphql y MUST rechazar GET, incluso para consultas.

#### Scenario: CA-1 operación válida con nombre por POST
- **GIVEN** (Dado) el servidor Express iniciado
- **WHEN** (Cuando) se envía una operación válida con nombre a POST /graphql
- **THEN** (Entonces) responde HTTP 200 con el objeto `data`

#### Scenario: CA-2 GET /graphql se rechaza
- **GIVEN** (Dado) una consulta o una mutación
- **WHEN** (Cuando) se envía por GET /graphql
- **THEN** (Entonces) responde HTTP 405 con un mensaje que indica usar POST /graphql

### Requirement: Protección CSRF
La API MUST rechazar peticiones simples que un formulario de otro sitio podría enviar sin preflight.

#### Scenario: CA-3 csrfPrevention bloquea peticiones simples
- **GIVEN** (Dado) una petición POST /graphql con `Content-Type: text/plain` y sin cabecera de preflight
- **WHEN** (Cuando) llega a Apollo
- **THEN** (Entonces) responde con un código HTTP de error (mayor o igual a 400)

### Requirement: Errores tipados
Cada error esperado MUST llevar su extensions.code y un mensaje en castellano; ningún error MUST exponer stack ni SQL.

#### Scenario: CA-4 Zod se traduce a BAD_USER_INPUT
- **GIVEN** (Dado) un esquema Zod que no se cumple
- **WHEN** (Cuando) se invoca `validarConZod`
- **THEN** (Entonces) lanza un error con `extensions.code = BAD_USER_INPUT` y mensaje en castellano

#### Scenario: CA-5 exigirRol distingue sesión y rol
- **GIVEN** (Dado) un resolver protegido con `exigirRol`
- **WHEN** (Cuando) lo invoca un anónimo y luego un rol insuficiente
- **THEN** (Entonces) devuelve `UNAUTHENTICATED` y `FORBIDDEN` respectivamente

#### Scenario: CA-6 formatError oculta el detalle interno
- **GIVEN** (Dado) un error inesperado con texto SQL y stack
- **WHEN** (Cuando) pasa por `formatearErrorBase`, la función que usa el `formatError` del servidor
- **THEN** (Entonces) el cliente recibe `INTERNAL_SERVER_ERROR` con un mensaje genérico, sin stack ni SQL

### Requirement: Mutaciones de entorno de test
Las mutaciones resetear y sembrar MUST existir solo con NODE_ENV=test.

#### Scenario: CA-7 resetear y sembrar solo en test
- **GIVEN** (Dado) el servidor construido con `NODE_ENV=test` y con `NODE_ENV=production`
- **WHEN** (Cuando) se ejecuta `resetear`
- **THEN** (Entonces) funciona en test y en producción el campo no existe en el esquema

### Requirement: Cliente único del front
src/public/js/graphql.js MUST ser el único módulo del front que llama a /graphql (app.js y admin.js todavía llaman a REST con fetch y migran en las ramas 05 y 11) y MUST rechazar la promesa cuando la respuesta trae errors, aunque el HTTP sea 200.

#### Scenario: CA-8 errors con HTTP 200 (cobertura retroactiva)
- **GIVEN** (Dado) código ya mergeado en los PR #20 y #21, que este criterio cubre de forma retroactiva (por eso su test da verde al agregarse), y una respuesta HTTP 200 con `errors[0].message` y `extensions.code`
- **WHEN** (Cuando) se llama `consultar(operacion, variables)`
- **THEN** (Entonces) la promesa se rechaza con ese mensaje y con `err.code`; con `data` resuelve y envía operación y variables por separado
