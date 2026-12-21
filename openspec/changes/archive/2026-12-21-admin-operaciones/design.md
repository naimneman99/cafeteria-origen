# Diseño: Operaciones de administración

## Context

Los servicios del TP4 ya parametrizan el reporte y ejecutan el ping con `execFile`. Falta el control de rol por campo y la validación de fechas.

## Goals / Non-Goals

**Goals:**

- Todas las operaciones exigen ADMIN en el resolver.
- Ninguna entrada esperada termina en `INTERNAL_SERVER_ERROR`.

**Non-Goals:**

- Alta y baja de usuarios.

## Casos de error

| Caso | `extensions.code` | Criterio |
| --- | --- | --- |
| Sin sesión | `UNAUTHENTICATED` | CA-1 |
| Rol distinto de ADMIN | `FORBIDDEN` | CA-1 |
| Cambiar el propio rol | `FORBIDDEN` | CA-2 |
| Host fuera de la lista blanca o con metacaracteres | `BAD_USER_INPUT` | CA-3 |
| Fecha inexistente o mal formada | `BAD_USER_INPUT` | CA-5 |

## Decisions

### Resolvers

- `admin.resolver.ts` con `exigirRol(ctx, ['admin'])` como primera línea de cada resolver.

### Servicios

- `reportes.service.ts` agrupa con parámetros; `conexion.service.ts` valida el host contra la lista blanca y usa `execFile` sin shell.

### Loaders

- No aplica.

### Validación con Zod

- `esquemaCambiarRol`, `esquemaHost` y `esquemaRangoFechas` (AAAA-MM-DD real, opcionalmente con hora ISO 8601).

## Risks / Trade-offs

- Escalada de privilegios (falla 19): un admin no puede cambiarse el rol.
- Inyección de comandos (falla 20): lista blanca y `execFile`, nunca un shell.
- Inyección SQL (fallas 1–4 del TP4): todo argumento llega como variable GraphQL y cada servicio lo pasa como parámetro posicional (`$1`, `$2`), nunca concatenado.
