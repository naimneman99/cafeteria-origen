# administracion Specification

## Purpose

Dar al rol ADMIN la gestión de usuarios, el reporte de ventas por origen y la prueba de conexión con el proveedor, sin reabrir las fallas 19 y 20.

## Requirements

### Requirement: Solo ADMIN
usuarios, cambiarRol, reportePorOrigen y probarConexion MUST exigir el rol ADMIN.

#### Scenario: CA-1 control de rol
- **GIVEN** (Dado) las cuatro operaciones de administración
- **WHEN** (Cuando) las invocan un anónimo y una BARISTA
- **THEN** (Entonces) responden `UNAUTHENTICATED` y `FORBIDDEN`

### Requirement: Cambio de rol
cambiarRol MUST cambiar el rol de otro usuario y MUST NOT permitir cambiar el propio.

#### Scenario: CA-2 falla 19
- **GIVEN** (Dado) un ADMIN con sesión
- **WHEN** (Cuando) cambia el rol de otro usuario y luego el suyo
- **THEN** (Entonces) el primero se aplica y el segundo responde `FORBIDDEN`

### Requirement: Prueba de conexión segura
probarConexion MUST aceptar solo hosts de la lista blanca y MUST NOT invocar un shell.

#### Scenario: CA-3 falla 20
- **GIVEN** (Dado) hosts fuera de la lista blanca o con `;`, `|` o `$()`
- **WHEN** (Cuando) se invoca `probarConexion`
- **THEN** (Entonces) responde `BAD_USER_INPUT` sin ejecutar nada

### Requirement: Reporte por origen
reportePorOrigen MUST agrupar unidades y facturación por origen con consultas parametrizadas y MUST validar las fechas.

#### Scenario: CA-4 reporte agrupado
- **GIVEN** (Dado) pedidos de varios orígenes
- **WHEN** (Cuando) un ADMIN consulta `reportePorOrigen`
- **THEN** (Entonces) recibe unidades y facturado por origen

#### Scenario: CA-5 fechas inválidas
- **GIVEN** (Dado) `desde` o `hasta` con una fecha inexistente (2026-02-30) o mal formada (2026/03/01)
- **WHEN** (Cuando) se consulta `reportePorOrigen`
- **THEN** (Entonces) responde `BAD_USER_INPUT` y nunca `INTERNAL_SERVER_ERROR`
