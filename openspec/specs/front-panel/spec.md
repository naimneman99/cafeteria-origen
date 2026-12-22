# front-panel Specification

## Purpose

Migrar admin.html para que use solo /graphql (más la ruta REST de imágenes), pida los campos que muestra y no ofrezca acciones que la API ya no tiene.

## Requirements

### Requirement: Carga del cliente único
admin.html MUST cargar graphql.js antes de admin.js.

#### Scenario: CA-1 orden de scripts
- **GIVEN** (Dado) `admin.html`
- **WHEN** (Cuando) se analiza
- **THEN** (Entonces) `/js/graphql.js` aparece antes que `/js/admin.js`

### Requirement: Operaciones con nombre y campos necesarios
admin.js MUST usar operaciones con nombre, MUST NOT usar fetch ni innerHTML y la lista de pedidos MUST NOT pedir items.

#### Scenario: CA-2 operaciones del panel
- **GIVEN** (Dado) `admin.js`
- **WHEN** (Cuando) se analiza su código
- **THEN** (Entonces) usa `ListarPedidosPanel` sin `items`, `CambiarRolUsuario`, `ProbarConexionProveedor` y `subirImagenRest`, sin `fetch(` ni `innerHTML`

### Requirement: Panel solo para ADMIN
Si el login devuelve un rol distinto de ADMIN, el panel MUST cerrar esa sesión y seguir oculto.

#### Scenario: CA-3 login de barista en el panel
- **GIVEN** (Dado) el panel sin sesión
- **WHEN** (Cuando) una BARISTA inicia sesión
- **THEN** (Entonces) se envía `CerrarSesionPanel`, el panel sigue oculto y el feedback avisa que exige ADMIN

### Requirement: Sin secciones huérfanas
El panel MUST NOT ofrecer acciones sin operación en la API.

#### Scenario: CA-4 secciones quitadas
- **GIVEN** (Dado) `admin.html` y `admin.js`
- **WHEN** (Cuando) se analizan
- **THEN** (Entonces) no existen `form-producto`, `form-password` ni `btn-diagnostico`
