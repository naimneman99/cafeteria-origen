# Propuesta: Sitio público y pantalla de la barra sobre GraphQL

## Why

El front del TP4 hace varias llamadas REST y recibe objetos completos. La migración tiene que aprovechar GraphQL (un pedido, una llamada; solo los campos necesarios) sin perder las defensas XSS del TP4. Además falta la pantalla de cola de la barra.

## What Changes

- `app.js` usa operaciones con nombre (`ListarProductosMenu`, `CrearPedido`, `ListarResenasPublicas`, `PublicarResena`, `SesionSitio`, `LoginSitio`, `LogoutSitio`) y pasa los valores del usuario en variables.
- El formulario de pedido deja la mesa opcional (vacía = retirar en la barra) y saca el campo «Tu nombre», que la API no recibe.
- Las reseñas piden sesión: el sitio muestra un login, el formulario no pide autor (sale de la sesión) y acepta textos de 1 a 500 caracteres.
- Nueva `barra.html` + `barra.js`: una sola consulta con PENDIENTE y EN_PREPARACION, botones para avanzar y refresco cada 10 segundos.

## Capabilities

### New Capabilities

- `front-sitio-barra`: menú, carrito, reseñas con sesión y cola de la barra consumiendo solo /graphql.

### Modified Capabilities

Ninguna.

## Contrato SDL

No cambia el esquema. Operaciones del cliente (constantes en `app.js` y `barra.js`):

```graphql
query ListarProductosMenu($filtro: FiltroProductos) {
  productos(filtro: $filtro) { id tipo nombre tamanio precio variedad { nombre descripcion } }
}
mutation CrearPedido($input: NuevoPedidoInput!) { crearPedido(input: $input) { id estado total mesa { numero } } }
query SesionSitio { yo { id usuario rol } }
mutation LoginSitio($usuario: String!, $contrasena: String!) { login(usuario: $usuario, contrasena: $contrasena) { id usuario rol } }
mutation PublicarResena($texto: String!, $puntaje: Int!) { crearResena(texto: $texto, puntaje: $puntaje) { id } }
query ObtenerColaBarra {
  pendientes: pedidos(estado: PENDIENTE) { id estado total creadoEn mesa { numero } items { cantidad subtotal producto { nombre tamanio } } }
  enPreparacion: pedidos(estado: EN_PREPARACION) { id estado total creadoEn mesa { numero } items { cantidad subtotal producto { nombre tamanio } } }
}
mutation AvanzarEstadoBarra($id: ID!, $estado: EstadoPedido!) { cambiarEstadoPedido(id: $id, estado: $estado) { id estado } }
```

## Impact

- `src/public/index.html`, `src/public/js/app.js`, `src/public/barra.html`, `src/public/js/barra.js`, `tests/front-sitio-barra.test.ts` (happy-dom).
