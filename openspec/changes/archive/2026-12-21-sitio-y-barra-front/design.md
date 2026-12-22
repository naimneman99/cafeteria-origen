# Diseño: Sitio público y pantalla de la barra sobre GraphQL

## Context

`graphql.js` (rama 01) es el único módulo que hace `fetch`. Los tests de esta rama cargan el HTML real en happy-dom, reemplazan `fetch` y verifican lo que el front envía y muestra: no buscan texto en el código fuente.

## Goals / Non-Goals

**Goals:**

- El menú no pide `gramosCafe`.
- Un pedido rechazado no vacía el carrito.
- Los valores del usuario viajan en `variables`, nunca concatenados en la operación.

**Non-Goals:**

- El panel `admin.html` (rama 11).
- Login de clientes con alta de cuenta (no está en el esquema).

## Casos de error

| Caso | `extensions.code` | Criterio |
| --- | --- | --- |
| Pedido rechazado por la API (mesa inexistente, cantidad) | `BAD_USER_INPUT (se muestra `message` con textContent)` | CA-3 |
| Sitio sin sesión (`yo` es `null`) | No es un error de la API: el sitio muestra el login y oculta el formulario de reseña | CA-5 |

## Decisions

### Cliente único

- Se usa `consultar(operacion, variables)` de la rama 01 (CA-8 de `api-graphql-base`): rechaza la promesa si `errors` viene con HTTP 200.

### Estado de pantalla

- El carrito vive en `estado.carrito` y en `localStorage`; solo se vacía en el `then` de `CrearPedido`.

### Barra

- Una consulta con alias (`pendientes`, `enPreparacion`) y `setInterval` de 10 000 ms; el botón envía el estado siguiente de la máquina de la rama 04.

### Validación

- El front valida la forma (mesa entera positiva, texto 1..500) para dar feedback rápido, pero la regla la impone la API.

## Risks / Trade-offs

- XSS (fallas 5–7): todo dato del servidor se pinta con `textContent`/`createTextNode`; `app.js` y `barra.js` no usan `innerHTML` (CA-1).
- Inyección GraphQL: los valores del usuario nunca se interpolan en el texto de la operación.
- Exposición de datos: el menú no pide `gramosCafe` (CA-2).
