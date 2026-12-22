# Diseño: cierre REST y E2E

## Context

Los resolvers ya llaman a los mismos servicios que las rutas REST. El cierre es quitar la segunda puerta sin perder cobertura.

## Decisions

- Se desmontan los routers en `src/app.ts`; `express.urlencoded` y la exención CSRF de `/auth/login` quedan sin uso y se quitan.
- El parser global de 1 MB corre antes que el de imágenes y hoy rechaza con 413 archivos válidos de más de unos 750 KB: se corrige el orden de los parsers.
- `requiereSesion` y `requiereRol` pasan del router de imágenes a la ruta `/imagenes`, para que `/api/admin/*` eliminado responda 404 y no 401.
- `GET /api/csrf-token` se conserva como apoyo de la subida de imágenes; el PR lo justifica y ajusta `AGENTS.md`.
- Los mensajes de Zod que hoy salen en inglés (`mesaId`, `limit`, `rol`) pasan a castellano.
- `e2e/` y `playwright.config.ts` entran en `tsconfig.json`; Playwright corre con un solo worker porque `resetear` es global, y las subidas de test usan un `UPLOADS_DIR` temporal.
- `vitest.seguridad.config.ts` deja de usar `passWithNoTests`.
- E2E con la app real sobre `pg-mem` y `NODE_ENV=test`, sin Docker ni `.env`. Cada test llama a `resetear` y `sembrar` antes de empezar.
- Descartado: E2E contra Docker y PostgreSQL, porque agrega secretos locales y tiempo sin probar nada distinto de la interfaz.
- Para los unitarios se exportan los esquemas Zod existentes en el commit `test`, sin cambiar su comportamiento.

## Excepción a «rojo real»

CA-1, CA-2, CA-3, CA-4 y CA-8 fallan por aserción antes de implementar. CA-5, CA-6, CA-7 y CA-9 protegen comportamiento que ya existe y pueden nacer en verde. La aprobación de esta spec incluye esa excepción.

## Migración de los tests del TP4

| Archivo | Destino |
| --- | --- |
| `auth`, `pedidos`, `seguridad-login` | Cubiertos por `graphql-sesion`, `graphql-pedidos` y `graphql-cola-dataloader`; el bypass SQL en login pasa a `seguridad-tp4` |
| `productos` | `graphql-catalogo`; las cantidades y precios del parcial pasan a `seguridad-tp4` |
| `reportes` | `facturacion`, `cantidad-vendida` y `mas-vendido` se borran: no están en el esquema. `ticket-promedio` tampoco está en el esquema. Lo demás lo cubren `graphql-admin`, CA-2 y CA-4 (el sitio y el panel se sirven) |
| `extra-a`, `extra-b`, `extra-c`, `seguridad`, `seguridad-fuerza-bruta` | Lo que no cubren `graphql-*` ni `seguridad-abuso` pasa a `seguridad-tp4` (ver CA-4) |

El test de «no se conecta como superusuario» no se puede correr en `pg-mem`: se borra y queda el control `SQLI-05` de `check:security`.

Cambiar contraseña y el diagnóstico se borran junto con su función. El PR repite esta justificación.

## Imágenes demasiado grandes

Hasta donde alcanza el parser (cuerpo de 4 MB) la ruta responde 400. Por encima corta el parser y se responde 413. Los dos mensajes van en castellano.

## Controles de `check:security`

| Control | Pasa a mirar |
| --- | --- |
| `AUTH-04` | `verificarCupoIntentoLogin` en `src/graphql/seguridad-abuso.ts` |
| `CSRF-04` | además de `imagenes.routes.ts`, que `src/graphql/servidor.ts` rechace `GET /graphql` |
| `AUTH-11`, `AUTH-12` | `src/graphql/resolvers/sesion.resolver.ts` |
| `AUTH-14`, `AUTH-15` | `src/graphql/resolvers/admin.resolver.ts` |
| `VAL-04`, `VAL-05` | `src/routes/imagenes.routes.ts` |
| `CMD-02`, `CMD-03` | `src/services/conexion.service.ts` |
| `XSS-02`, `XSS-04` | además, los resolvers |
| `SQLI-01` | además, `src/graphql/loaders.ts` |
| `CFG-03`, `CFG-04` | pasan a exigir que no exista ninguna ruta ni query de diagnóstico |

Si un patrón no aplica al código nuevo, se cambia por uno igual de estricto y el PR lo explica.

## Casos de error

| Caso | Respuesta | Criterio |
| --- | --- | --- |
| Ruta REST eliminada | HTTP 404 con token CSRF; sin token, 403 en POST, PUT, PATCH y DELETE | CA-1 |
| Imagen sin sesión, sin rol, sin token o inválida | 401, 403, 403, 400 o 413, en ese orden | CA-2 |

## Risks / Trade-offs

- Al borrar rutas puede quedar código de servicios sin uso: se quita solo lo que `typecheck` y una búsqueda confirmen.
