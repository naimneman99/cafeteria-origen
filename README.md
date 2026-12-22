# Cafetería Origen — de REST a GraphQL

Sitio web y API de una cafetería de especialidad, trabajo final de **Programación IV**.
Parte del TP4 de seguridad (API REST) y lo migra a GraphQL, sumando las fallas 25 a 32.

## Levantar el proyecto

Requisitos: Docker (Compose v2). Para correr los tests, además, Node.js 20 o superior.

```bash
cp .env.example .env        # completar contraseñas y secretos
docker compose up -d --build
```

| Qué | Dónde |
|---|---|
| Sitio web | http://localhost:8080 |
| Barra | http://localhost:8080/barra.html |
| Panel de administración | http://localhost:8080/admin.html |
| API GraphQL | `POST http://localhost:8080/graphql` |
| Healthcheck | http://localhost:8080/api/salud |

Si el puerto 8080 está ocupado, definí `APP_PORT` antes de levantar. `docker compose down -v` borra también la base.

Las cuentas `admin`, `valentina`, `barista`, `mozo` y `cliente` se crean al arrancar con la
contraseña de su variable (`ADMIN_PASSWORD`, `VALENTINA_PASSWORD`, `BARISTA_PASSWORD`,
`MOZO_PASSWORD`, `CLIENTE_PASSWORD`). Sin variable, la cuenta no se crea.

Fuera de `/graphql` solo quedan `GET /api/salud`, `GET /api/csrf-token` y
`POST /api/admin/imagenes`: la subida de imágenes es un archivo binario y usa el token CSRF.

## Tests

No necesitan Docker ni `.env`: usan PostgreSQL en memoria (`pg-mem`).

```bash
npm ci
npx playwright install chromium   # una sola vez, para los E2E
```

| Nivel | Comando | Qué cubre |
|---|---|---|
| Unitarios, integración y front | `npm test` | Validaciones, transiciones, `formatError`, operaciones GraphQL y páginas |
| Seguridad | `npm run test:seguridad` | Fallas del TP4 y 25 a 32 |
| E2E | `npm run test:e2e` | Pedido y barra, reseña y panel, con navegador y API real |
| Checklist estático | `npm run check:security` | Controles sobre el código |
| Todo menos E2E | `npm run verificar` | Además, tipos, specs y trazabilidad |

Los E2E levantan la app en el puerto 3100 y reinician los datos antes de cada test.

## Especificaciones

Se trabajó con SDD y TDD usando **OpenSpec**: cada cambio tiene su especificación en
`openspec/` antes que sus tests y su código. El proceso está en [`AGENTS.md`](AGENTS.md).

## Esquema

Fuente de verdad: [`src/graphql/schema.graphql`](src/graphql/schema.graphql).

```graphql
enum TipoProducto {
  EXPRESO
  FILTRADO
  PASTELERIA
}

enum EstadoPedido {
  PENDIENTE
  EN_PREPARACION
  LISTO
  ENTREGADO
  CANCELADO
}

enum Rol {
  ADMIN
  BARISTA
  MOZO
  CLIENTE
}

type Variedad {
  nombre: String!
  descripcion: String!
}

type Producto {
  id: ID!
  tipo: TipoProducto!
  nombre: String!
  tamanio: String
  gramosCafe: Int
  variedad: Variedad
  precio: Int! # resultado de calcularPrecio(), en pesos
}

type ItemPedido {
  producto: Producto!
  cantidad: Int!
  subtotal: Int!
}

type Mesa {
  id: ID!
  numero: Int!
  pedidos(estado: EstadoPedido, limit: Int): [Pedido!]!
}

type Pedido {
  id: ID!
  mesa: Mesa # null = para retirar en la barra
  estado: EstadoPedido!
  items: [ItemPedido!]!
  total: Int!
  creadoEn: String! # ISO 8601
}

type Resena {
  id: ID!
  autor: String!
  texto: String!
  puntaje: Int!
  creadaEn: String!
}

type Usuario {
  id: ID!
  usuario: String!
  rol: Rol!
}

type ReporteOrigen {
  origen: String!
  unidades: Int!
  facturado: Int!
}

input FiltroProductos {
  tipo: TipoProducto
  origen: String
  texto: String
  precioMax: Int
  limit: Int
}

input ItemPedidoInput {
  productoId: ID!
  cantidad: Int!
}

input NuevoPedidoInput {
  mesaId: Int
  items: [ItemPedidoInput!]!
}

type Query {
  productos(filtro: FiltroProductos): [Producto!]!
  producto(id: ID!): Producto
  pedido(id: ID!): Pedido
  pedidos(mesaId: Int, estado: EstadoPedido, limit: Int): [Pedido!]! # BARISTA, MOZO, ADMIN
  resenas(limit: Int): [Resena!]!
  reportePorOrigen(desde: String, hasta: String): [ReporteOrigen!]! # ADMIN
  usuarios: [Usuario!]! # ADMIN
  yo: Usuario
}

type Mutation {
  login(usuario: String!, contrasena: String!): Usuario!
  logout: Boolean!
  crearPedido(input: NuevoPedidoInput!): Pedido!
  cambiarEstadoPedido(id: ID!, estado: EstadoPedido!): Pedido! # BARISTA, ADMIN
  crearResena(texto: String!, puntaje: Int!): Resena! # usuario logueado
  cambiarRol(usuarioId: ID!, rol: Rol!): Usuario! # ADMIN
  probarConexion(host: String!): Boolean! # ADMIN
}
```

## Ejemplos

Cada operación va en el cuerpo de un `POST /graphql`:

```bash
curl -s -c cookies.txt http://localhost:8080/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"mutation { login(usuario: \"admin\", contrasena: \"TU_CLAVE\") { rol } }"}'
```

Para las que piden sesión, agregar `-b cookies.txt`.

### Consultas

```graphql
query { productos(filtro: { tipo: EXPRESO, origen: "Brasil", limit: 5 }) { id nombre precio } }
query { producto(id: "1") { nombre gramosCafe variedad { nombre descripcion } } }
query { pedido(id: "1") { estado total items { cantidad subtotal producto { nombre } } } }
query { pedidos(estado: PENDIENTE, mesaId: 4) { id mesa { numero } total } }
query { resenas(limit: 10) { autor texto puntaje } }
query { reportePorOrigen(desde: "2026-01-01", hasta: "2026-12-31") { origen unidades facturado } }
query { usuarios { id usuario rol } }
query { yo { usuario rol } }
```

### Mutaciones

```graphql
mutation { login(usuario: "cliente", contrasena: "TU_CLAVE") { id usuario rol } }
mutation { logout }
mutation { crearPedido(input: { mesaId: 4, items: [{ productoId: "1", cantidad: 2 }] }) { id total estado } }
mutation { cambiarEstadoPedido(id: "1", estado: EN_PREPARACION) { id estado } }
mutation { crearResena(texto: "Muy rico", puntaje: 5) { id autor } }
mutation { cambiarRol(usuarioId: "3", rol: MOZO) { usuario rol } }
mutation { probarConexion(host: "example.com") }
```

## Documentos

- [`SEGURIDAD-GRAPHQL.md`](SEGURIDAD-GRAPHQL.md): fallas 25 a 32.
- [`REST-VS-GRAPHQL.md`](REST-VS-GRAPHQL.md): medición comparativa.
- [`VULNERABILIDADES.md`](VULNERABILIDADES.md) y [`GUIA-PRACTICA.md`](GUIA-PRACTICA.md): fallas 1 a 24
  del TP4. Describen la versión REST, anterior a la migración.

## Entrega

Copiar el link del repositorio en el
[documento de Google Sheets](https://docs.google.com/spreadsheets/d/1pDqMmQXn5BgECrv8xF_jXD2uE_Iyz9xq38HmnOxnvBU/edit?gid=0#gid=0).
