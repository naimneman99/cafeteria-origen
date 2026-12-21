# front-sitio-barra Specification

## Purpose

Migrar el sitio público y crear la pantalla de la barra para que hablen solo con /graphql, no pidan `gramosCafe` y conserven el carrito ante errores.

## Requirements

### Requirement: Sin fetch ni innerHTML fuera del cliente
app.js y barra.js MUST NOT invocar fetch ni usar innerHTML.

#### Scenario: CA-1 código del front sin fetch ni innerHTML
- **GIVEN** (Dado) `app.js` y `barra.js`
- **WHEN** (Cuando) se analiza su código
- **THEN** (Entonces) ninguno contiene `fetch(` ni `innerHTML`

### Requirement: Menú con los campos necesarios
El menú MUST NOT pedir `gramosCafe` y MUST enviar los filtros en variables.

#### Scenario: CA-2 menú sin gramosCafe y filtros en variables
- **GIVEN** (Dado) el sitio cargado con el texto de búsqueda «Colombia»
- **WHEN** (Cuando) el menú consulta el catálogo
- **THEN** (Entonces) la última `ListarProductosMenu` enviada no contiene `gramosCafe` ni el texto «Colombia» dentro de la operación, y sus variables son exactamente `{ filtro: { texto: "Colombia" } }`

### Requirement: Carrito conservado ante errores
Si la API rechaza un pedido, el sitio MUST conservar el carrito y mostrar el mensaje con textContent.

#### Scenario: CA-3 pedido rechazado conserva el carrito
- **GIVEN** (Dado) un carrito con un producto y la mesa 999
- **WHEN** (Cuando) se envía el pedido y la API lo rechaza con `BAD_USER_INPUT` y el mensaje «La mesa 999 no existe»
- **THEN** (Entonces) se envió un solo `CrearPedido`, el carrito sigue con el producto y el feedback incluye el mensaje de la API

#### Scenario: CA-4 mesa opcional
- **GIVEN** (Dado) un carrito con un producto y el campo mesa vacío
- **WHEN** (Cuando) se envía el pedido
- **THEN** (Entonces) el campo mesa no es `required` y no existe un campo de nombre; `CrearPedido` viaja con variables exactamente `{ input: { mesaId: null, items: [{ productoId, cantidad: 1 }] } }`, el feedback menciona «la barra» y el carrito queda vacío

### Requirement: Reseñas con sesión
El sitio MUST pedir sesión para publicar una reseña y su formulario MUST limitar el texto a 1–500 caracteres sin pedir autor.

#### Scenario: CA-5 login para reseñar
- **GIVEN** (Dado) el sitio sin sesión
- **WHEN** (Cuando) se carga la sección de reseñas e inicia sesión
- **THEN** (Entonces) tras una sola `SesionSitio` se ve el login y el formulario de reseña está oculto; `LoginSitio` viaja con variables `{ usuario, contrasena }` y sin la contraseña dentro de la operación; después se oculta el login, se muestra el formulario con el nombre de usuario, sin campo autor y con el texto `minlength=1` y `maxlength=500`

### Requirement: Pantalla de cola de la barra
barra.html MUST traer PENDIENTE y EN_PREPARACION en una sola consulta, refrescar cada 10 segundos y permitir avanzar el estado.

#### Scenario: CA-6 cola en una consulta cada 10 segundos
- **GIVEN** (Dado) una barista con sesión en `barra.html`
- **WHEN** (Cuando) la página carga y se dispara dos veces el callback del intervalo registrado
- **THEN** (Entonces) se envió una sola `ObtenerColaBarra` al entrar, con `pendientes: pedidos(estado: PENDIENTE)`, `enPreparacion: pedidos(estado: EN_PREPARACION)`, `items` y `mesa { numero }`; se registró un intervalo de 10000 ms y tras dispararlo dos veces hay 3 envíos en total

#### Scenario: CA-7 avanzar estado desde la barra
- **GIVEN** (Dado) un pedido PENDIENTE de la mesa 4 en la cola, que se muestra como «Mesa 4»
- **WHEN** (Cuando) la barista toca su botón para pasarlo a EN_PREPARACION
- **THEN** (Entonces) se envía `AvanzarEstadoBarra` con variables exactamente `{ id: "7", estado: "EN_PREPARACION" }`
