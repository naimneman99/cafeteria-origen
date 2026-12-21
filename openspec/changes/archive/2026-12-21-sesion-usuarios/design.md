# Diseño: Sesión con cookie: login, logout y yo

## Context

El contexto de GraphQL ya expone `req` y `res`. El resolver usa los helpers de sesión del TP4 para emitir y borrar la cookie.

## Goals / Non-Goals

**Goals:**

- El mismo mensaje si falla el usuario o la contraseña (falla 17).
- El id de sesión se regenera en cada login (falla 16).

**Non-Goals:**

- Registro de usuarios y cambio de contraseña (no están en el esquema).

## Casos de error

| Caso | `extensions.code` | Criterio |
| --- | --- | --- |
| Credenciales inválidas | `UNAUTHENTICATED (mensaje único)` | CA-3 |
| Usuario o contraseña vacíos | `BAD_USER_INPUT` | CA-3 |
| Demasiados intentos | `TOO_MANY_REQUESTS` | rama 13 |

## Decisions

### Resolvers

- `Mutation.login`, `Mutation.logout` y `Query.yo` en `sesion.resolver.ts`.

### Servicios

- `usuarios.service.ts` verifica con bcrypt; el resolver no compara contraseñas.

### Loaders

- No aplica.

### Validación con Zod

- `esquemaLogin`: usuario y contraseña string no vacíos y acotados.

## Risks / Trade-offs

- Enumeración de usuarios (falla 17): mensaje y tiempo de respuesta iguales para usuario inexistente y contraseña incorrecta.
- Fijación de sesión (falla 16): `login` regenera el id.
- Fuerza bruta (falla 12 / 26): el contador es por intento de login, no por petición HTTP.
