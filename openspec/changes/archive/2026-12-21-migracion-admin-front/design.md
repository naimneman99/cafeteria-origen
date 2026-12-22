# Diseño: Panel de administración sobre GraphQL

## Context

La subida de imágenes queda en `POST /api/admin/imagenes` (consigna); `graphql.js` expone `subirImagenRest` para que `admin.js` no haga `fetch`.

## Goals / Non-Goals

**Goals:**

- Panel admin después del login: de 11 peticiones REST a 5 de GraphQL.
- Ningún botón sin respaldo en la API.

**Non-Goals:**

- Agregar mutaciones de productos o contraseñas al esquema.

## Casos de error

| Caso | `extensions.code` | Criterio |
| --- | --- | --- |
| Login con rol no ADMIN | `(sin error de API: el panel cierra la sesión y avisa)` | CA-3 |
| Operación rechazada | `FORBIDDEN / BAD_USER_INPUT (se muestra `message`)` | CA-2 |

## Decisions

### Operaciones

- Constantes con nombre; valores del usuario en variables.

### Secciones quitadas

- Producto, contraseña y diagnóstico se sacan del HTML y del JS; `REST-VS-GRAPHQL.md` registra la pérdida.

### Rol

- El front oculta el panel a quien no es ADMIN por usabilidad; la seguridad real está en los resolvers (rama 10).

### Validación

- `?vista=` se valida contra la lista blanca de pestañas (XSS del TP4).

## Risks / Trade-offs

- XSS (fallas 5–7): todo se pinta con `textContent`.
- Autorización solo en el front: no se confía en el panel; los resolvers exigen ADMIN.
- Diagnóstico (fallas 21–22): se elimina hasta el botón.
