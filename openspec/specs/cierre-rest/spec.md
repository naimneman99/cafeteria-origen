# cierre-rest Specification

## Purpose

Dejar GraphQL como única API de negocio, con las protecciones del TP4 cubiertas y recorridos E2E.

## Requirements

### Requirement: Superficie REST mínima
La aplicación MUST NOT responder las rutas REST del TP4 y MUST conservar solo `GET /api/salud`, `GET /api/csrf-token` y `POST /api/admin/imagenes`.

#### Scenario: CA-1 rutas eliminadas
- **GIVEN** (Dado) la aplicación levantada y un ADMIN con sesión y token CSRF
- **WHEN** (Cuando) llama, bajo `/api`, a `POST auth/login`, `GET auth/yo`, `GET productos`, `GET` y `POST pedidos`, `GET reportes/facturacion`, `GET` y `POST comentarios`, `GET admin/usuarios`, `POST admin/productos` y `GET _diagnostico`
- **THEN** (Entonces) todas responden 404

#### Scenario: CA-2 rutas conservadas
- **GIVEN** (Dado) la aplicación levantada
- **WHEN** (Cuando) se consulta la salud y se sube una imagen sin sesión y con otro rol (ambos con token válido), sin token, con token que no coincide, desde otro `Origin`, con extensión o firma inválidas, de más de 2 MB, de 3 MB o más, con nombre `../../x.png` y una válida de 1,9 MB
- **THEN** (Entonces) la salud responde 200; sin sesión 401; rol, token u `Origin` incorrectos 403; extensión, firma o tamaño inválidos 400; si el cuerpo supera el límite del parser (imágenes de 3 MB o más) 413; los dos con mensaje en castellano; `../../x.png` se guarda con nombre aleatorio dentro de `uploads`; y la de 1,9 MB responde 200

### Requirement: Verificación de seguridad sobre GraphQL
`check:security` MUST pasar todos sus controles críticos sin depender de las rutas eliminadas.

#### Scenario: CA-3 controles reapuntados
- **GIVEN** (Dado) el repositorio con `imagenes.routes.ts` como único router
- **WHEN** (Cuando) se corre `check:security`
- **THEN** (Entonces) termina bien y `src/routes/` no contiene otro archivo

### Requirement: Batería del TP4 migrada
Las protecciones del TP4 MUST tener un test contra `/graphql` o la superficie que quedó, y MUST NOT quedar tests `node:test`.

#### Scenario: CA-4 batería migrada
- **GIVEN** (Dado) la batería nueva
- **WHEN** (Cuando) se prueban inyección SQL (login, catálogo, filtro por mesa, fechas del reporte), bcrypt y ausencia de la contraseña en `usuarios`, que sin las variables `*_PASSWORD` no se crean cuentas, cookie `Secure` en producción, sesión aleatoria y con vencimiento, token CSRF aleatorio en cookie `HttpOnly` y `SameSite=Lax`, rechazo en `/graphql` de peticiones sin preflight, cabeceras helmet y CSP, errores sin stack ni entrada reflejada, front sin `innerHTML` ni `raw()`, `admin.js` validando `?vista=` contra una lista blanca, pedidos con 0 o 21 ítems y cantidades negativas o decimales, páginas públicas sin usuarios ni contraseñas de prueba, y catálogo con los precios del parcial
- **THEN** (Entonces) todo se cumple y ningún archivo de `tests/` importa `node:test`

### Requirement: Recorridos E2E
El proyecto MUST tener recorridos E2E con la API real, que reinicien y siembren los datos antes de cada test.

#### Scenario: CA-5 pedido y barra
- **GIVEN** (Dado) los datos sembrados
- **WHEN** (Cuando) un cliente arma y envía un pedido y la barista entra a la barra
- **THEN** (Entonces) ve el pedido en la cola y lo pasa a `EN_PREPARACION` y a `LISTO`

#### Scenario: CA-6 reseña con sesión
- **GIVEN** (Dado) un cliente con cuenta
- **WHEN** (Cuando) inicia sesión en el sitio y publica una reseña con etiquetas HTML
- **THEN** (Entonces) la ve en la lista como texto

#### Scenario: CA-7 panel solo para ADMIN
- **GIVEN** (Dado) el panel sin sesión
- **WHEN** (Cuando) intenta entrar una BARISTA y después un ADMIN
- **THEN** (Entonces) la primera recibe el aviso de rol y el segundo ve el panel

### Requirement: Unitarios pedidos por la consigna
Las validaciones de entrada y `formatError` MUST tener tests unitarios.

#### Scenario: CA-8 validaciones Zod
- **GIVEN** (Dado) los esquemas de las mutaciones
- **WHEN** (Cuando) se validan entradas válidas y en los bordes
- **THEN** (Entonces) aceptan las válidas y rechazan las demás con mensaje en castellano

#### Scenario: CA-9 formatError
- **GIVEN** (Dado) un error interno con stack y SQL
- **WHEN** (Cuando) pasa por `formatErrorSeguridad`
- **THEN** (Entonces) responde `INTERNAL_SERVER_ERROR` con mensaje genérico y sin stack
