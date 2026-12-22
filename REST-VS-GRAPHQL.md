# Comparativa Técnica: de API REST a GraphQL en Cafetería Origen

Al reemplazar los endpoints REST del TP4 por el esquema tipado en `POST /graphql` resolvimos los cuellos de botella de red y acoplamiento que sufría el negocio de Valentina, asumiendo a cambio compensaciones arquitectónicas concretas.

---

## 1. Qué ganó el proyecto

- **Selección exacta de campos (*sin over-fetching*):** en REST, `GET /api/productos` devolvía siempre todas las columnas de cada fila. Ahora el menú del celular (`ListarProductosMenu`) pide únicamente `id`, `tipo`, `nombre`, `tamanio`, `precio` y `variedad` (omitiendo `gramosCafe`), mientras que la tabla de pedidos del panel (`ListarPedidosPanel`) omite los `items` completos.
- **Pantallas nuevas sin crear endpoints a medida:** la nueva pantalla de trabajo de la barista (`barra.html`) trae en **una sola consulta** (`ObtenerColaBarra`) tanto los pedidos `PENDIENTE` como los `EN_PREPARACION`, incluyendo el número de mesa y el nombre/tamaño de cada producto. En REST habría exigido abrir otro endpoint específico o cruzar múltiples llamadas en el navegador.
- **Contrato único y tipado de punta a punta:** `src/graphql/schema.graphql` actúa como fuente única de verdad y `@graphql-codegen/typescript-resolvers` verifica en compilación que cada resolver respete tipos y nulabilidad sin `any`.
- **Resolución eficiente de relaciones con DataLoader:** al desacoplar `Pedido.mesa`, `Pedido.items` e `ItemPedido.producto` mediante `DataLoader` (una consulta `IN ($1, $2, …)` parametrizada por loader), traer 20 pedidos completos ejecuta como máximo **4 consultas SQL** en lugar de 61.

---

## 2. Qué perdió o se complejizó con el cambio

### A. Caché HTTP nativa
- **Antes (REST):** `GET /api/productos` y `GET /api/comentarios` eran cacheables de forma transparente por el navegador, proxies o CDNs usando URLs únicas y cabeceras estándar (`Cache-Control`, `ETag`, `304 Not Modified`).
- **Después (GraphQL):** como toda operación viaja por `POST /graphql` con cuerpo JSON variable, la caché HTTP estándar deja de aplicar automáticamente. Cachear requiere estrategias en capa de aplicación (caché normalizada por `id` en cliente o *Automatic Persisted Queries*).

### B. Códigos de estado HTTP y observabilidad
- **Antes (REST):** el resultado semántico viajaba en la línea de estado HTTP (`201 Created`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`), fácil de leer en logs de acceso o alertas de infraestructura.
- **Después (GraphQL):** salvo errores de transporte (como `405` por usar `GET` o `413` por superar 100 KB), las respuestas de negocio devuelven **`200 OK`** incluso cuando fallan, encapsulando el problema en `errors[].extensions.code` (`BAD_USER_INPUT`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `TOO_MANY_REQUESTS`). Tanto `public/js/graphql.js` como el monitoreo deben inspeccionar obligatoriamente `errors[]` aunque `res.ok` sea `true`.

### C. Subida de archivos binarios
- **Decisión mantenida en REST:** subir imágenes por GraphQL (mediante *multipart requests* o cadenas gigantes en Base64 dentro de variables) amplía innecesariamente la superficie de DoS y obliga a relajar el límite estricto de `100 KB` del parser de `/graphql`. Por eso conservamos `POST /api/admin/imagenes` como **única ruta REST**, protegida con sesión `admin`, token anti-CSRF, límite propio y verificación de extensión + firma mágica de bytes (PNG, JPEG y WebP).

### D. Nueva superficie de seguridad en el grafo
- En REST cada ruta acotaba naturalmente qué datos devolvía; en GraphQL fue indispensable agregar defensas explícitas contra introspección y sugerencias en producción, abuso de alias, profundidad cíclica (`<= 6`), complejidad/paginación (`limit <= 50`), batching (`<= 5`) y autorización en campos relacionales (`Mesa.pedidos`).

---

### E. Funciones del panel que se quitaron

El esquema de referencia de la consigna no tiene mutaciones para editar productos ni para cambiar la contraseña, y la falla 21–22 prohíbe cualquier consulta de diagnóstico. En el TP4 esas tres secciones del panel llamaban a rutas REST que ya no existen; dejarlas como botones que no hacen nada confunde al usuario. Por eso la rama `feature/migracion-admin-front` las quita de `admin.html` y `admin.js` (CA-4 de su spec):

| Sección del panel (TP4) | Ruta REST que usaba | Por qué no se migró |
| --- | --- | --- |
| Alta / edición de producto | `POST`, `PUT` y `DELETE /api/admin/productos` | No hay mutación en el esquema; el catálogo se carga desde la semilla. Sumarla implicaría validar precios y permisos nuevos fuera del alcance del TP. |
| Cambiar mi contraseña | `POST /api/admin/cambiar-contrasena` | No hay mutación en el esquema. Hacerlo bien exige pedir la contraseña actual y rotar la sesión. |
| Diagnóstico del servidor | `GET /api/_diagnostico` | Fallas 21–22: no existe ninguna query de diagnóstico. |

Es una pérdida funcional real del panel y la dejamos registrada acá.

### F. Otras rutas REST del TP4 y su reemplazo

Además de las del panel, `master` expone otras rutas de administración y reportes. Pasan a operaciones del esquema así:

| Ruta REST (TP4) | Operación GraphQL | Nota |
| --- | --- | --- |
| `GET /api/admin/usuarios` | `usuarios` | Solo ADMIN. |
| `PUT /api/admin/usuarios/:id` | `cambiarRol(usuarioId, rol)` | En REST también cambiaba usuario, nombre y contraseña; ahora solo el rol, y un admin no puede cambiar el suyo. |
| `POST /api/admin/probar-conexion` | `probarConexion(host)` | Lista blanca de hosts, sin shell. |
| `GET /api/reportes/ventas-por-variedad`, `/facturacion` y `/cantidad-vendida` | `reportePorOrigen(desde, hasta)` | Devuelve `unidades` y `facturado` por origen; el total y las unidades salen de sumar las filas. |
| `GET /api/reportes/mas-vendido` y `/ticket-promedio` | — | Sin operación en el esquema de la consigna: es otra pérdida respecto del TP4. |

---

## 3. Medición de peticiones (antes y después)

**Cómo se mide:** con `docs/mediciones/medir-peticiones.mjs`, que abre cada pantalla en Chromium (Playwright) con un contexto limpio y cuenta las peticiones *Fetch/XHR*, lo mismo que muestra DevTools → *Network* con ese filtro. Por cada pantalla guarda una captura (`<pantalla>-<api>.png`) y la lista de peticiones con método, ruta, estado y operación GraphQL (`<pantalla>-<api>.json`). El TP4 se mide en `master` (REST) y el TP final en `develop` (GraphQL).

```bash
# con la app levantada y los usuarios sembrados
BASE_URL=http://localhost:3000 API=rest ADMIN_USUARIO=admin ADMIN_CONTRASENA=... \
  node docs/mediciones/medir-peticiones.mjs panel menu pedido

# la barra solo existe en GraphQL y se mide después del login
BASE_URL=http://localhost:3000 API=graphql BARRA_USUARIO=barista BARRA_CONTRASENA=... \
  node docs/mediciones/medir-peticiones.mjs barra
```

Medido el 2026-12-21, con una base PostgreSQL 16 vacía y la semilla de `inicializar.ts`. El panel GraphQL se midió sobre `develop` con los PRs #29, #30, #31 y #33 mergeados en local (el panel necesita el `login` de la 09 y las operaciones de la 10). El menú y el pedido GraphQL se midieron sobre `develop` con la 05 (#26) ya mergeada, y la barra sobre ese mismo `develop` con el #29 mergeado en local, porque también necesita el `login`.

| Pantalla | REST (TP4) | GraphQL (TP final) | Captura y detalle |
| --- | --- | --- | --- |
| Pantalla de pedidos del panel (`admin.html` después del login) | **11**: token CSRF, login, `pedidos`, `productos`, `admin/usuarios` y 6 llamadas a `reportes/*` (dos repetidas) | **5**: `IniciarSesionPanel`, `ListarPedidosPanel`, `ListarUsuariosAdmin`, `ListarProductosPanel`, `ConsultarReportePorOrigen` | `panel-rest.png` / `.json`, `panel-graphql.png` / `.json` |
| Enviar un pedido desde el sitio | **2**: token CSRF + `POST /api/pedidos` (*) | **1**: `CrearPedido` | `pedido-rest.png` / `.json`, `pedido-graphql.png` / `.json` |
| Menú del sitio | **2**: `productos` + `comentarios` | **3**: `ListarProductosMenu`, `ListarResenasPublicas` y `SesionSitio` (**) | `menu-rest.png` / `.json`, `menu-graphql.png` / `.json` |
| Cola de la barra (`barra.html` después del login) | no existía | **2**: `LoginBarra` + `ObtenerColaBarra` (***) | `barra-graphql.png` / `.json` |

(*) En `master` el `POST /api/pedidos` que manda el sitio responde **400** ("El campo items[0].productoId tiene que ser un número entero."): `app.js` toma el id del atributo `data-id` como texto y la API REST exige un entero. La cantidad de peticiones no cambia, pero en el TP4 el pedido desde el sitio no se podía enviar.

(**) El menú hace una petición **más** que en REST: el sitio ahora consulta la sesión (`SesionSitio`) para decidir si muestra el login o el formulario de reseñas. Productos y reseñas siguen siendo dos operaciones separadas; se podrían pedir juntas en una sola consulta, pero el sitio no lo hace.

(***) La cola completa (pendientes y en preparación, con mesa e ítems) llega en una sola petición, `ObtenerColaBarra`, que se repite cada 10 segundos. Al abrir la página, antes del login, se hace además una consulta de sesión (`SesionBarra`).
