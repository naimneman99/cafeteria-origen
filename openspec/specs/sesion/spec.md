# sesion Specification

## Purpose

Permitir iniciar y cerrar sesión por GraphQL con la misma cookie segura del TP4 y consultar el usuario actual.

## Requirements

### Requirement: Login con cookie
login MUST emitir la cookie de sesión HttpOnly y SameSite y yo MUST devolver el usuario autenticado.

#### Scenario: CA-1 login exitoso
- **GIVEN** (Dado) credenciales válidas
- **WHEN** (Cuando) se ejecuta `login` por HTTP y luego `yo` con la cookie
- **THEN** (Entonces) la cookie `sid` es HttpOnly y SameSite y `yo` devuelve el usuario

### Requirement: Logout
logout MUST destruir la sesión en el servidor.

#### Scenario: CA-2 logout invalida la sesión
- **GIVEN** (Dado) una sesión activa
- **WHEN** (Cuando) se ejecuta `logout` y luego `yo` con la misma cookie
- **THEN** (Entonces) `yo` devuelve `null`

### Requirement: Mensaje único de error
login MUST responder el mismo mensaje si falla el usuario o la contraseña.

#### Scenario: CA-3 falla 17
- **GIVEN** (Dado) un usuario inexistente y un usuario real con contraseña incorrecta
- **WHEN** (Cuando) se ejecuta `login`
- **THEN** (Entonces) ambos responden `UNAUTHENTICATED` con el mismo mensaje
