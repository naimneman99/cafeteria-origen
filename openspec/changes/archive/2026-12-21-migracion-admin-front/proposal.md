# Propuesta: Panel de administración sobre GraphQL

## Why

El panel del TP4 llama a once rutas REST. Además tenía secciones (alta de producto, cambio de contraseña, diagnóstico) que no existen en el esquema de referencia: dejarlas como botones que no hacen nada confunde y el diagnóstico contradice las fallas 21–22.

## What Changes

- `admin.js` usa operaciones con nombre y `subirImagenRest` para la única ruta REST.
- La lista de pedidos no pide `items`.
- Se quitan las secciones sin operación en la API: alta/edición de producto, cambio de contraseña y diagnóstico (se justifica en `REST-VS-GRAPHQL.md`).
- Un login con rol distinto de ADMIN cierra la sesión y no muestra el panel.

## Capabilities

### New Capabilities

- `front-panel`: admin.html consumiendo solo /graphql (salvo la subida de imágenes) y sin secciones sin respaldo en la API.

### Modified Capabilities

Ninguna.

## Contrato SDL

No cambia el esquema. Operaciones del panel (constantes en `admin.js`):

```graphql
query ObtenerSesionActual { yo { id usuario rol } }
mutation IniciarSesionPanel($usuario: String!, $contrasena: String!) { login(usuario: $usuario, contrasena: $contrasena) { id usuario rol } }
mutation CerrarSesionPanel { logout }
query ListarPedidosPanel { pedidos { id estado total creadoEn mesa { numero } } }
query ConsultarReportePorOrigen($desde: String, $hasta: String) { reportePorOrigen(desde: $desde, hasta: $hasta) { origen unidades facturado } }
mutation CambiarRolUsuario($usuarioId: ID!, $rol: Rol!) { cambiarRol(usuarioId: $usuarioId, rol: $rol) { id usuario rol } }
mutation ProbarConexionProveedor($host: String!) { probarConexion(host: $host) }
```

## Impact

- `src/public/admin.html`, `src/public/js/admin.js`, `tests/front-admin.test.ts` (happy-dom).
