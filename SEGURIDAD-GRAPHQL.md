# Seguridad en GraphQL — Análisis y Mitigación de las Fallas 25 a 32

Este documento continúa la numeración del TP4 (fallas 1 a 24) y registra, para cada falla, cómo observarla a mano en `http://localhost:8080/graphql` (siempre en localhost), lo que respondió el servidor antes y después de corregirla, la defensa aplicada en el servidor y la cobertura automatizada en `npm run test:seguridad`.

> **Cómo levantarlo:** `docker compose up -d --build` sirve la app en `http://localhost:8080` con `NODE_ENV: development`. Las consultas se mandan por `POST` con `curl`: `GET /graphql` responde `405` en cualquier entorno, así que Apollo Sandbox no se abre desde esa URL. Para observar el comportamiento de producción se cambia esa línea en `docker-compose.yml` a `production` y se vuelve a levantar.
>
> **De dónde salen las respuestas:** se obtuvieron el 2026-12-21 en localhost, con un script que mandó una vez cada petición con `curl` a la app corriendo con Node y una base PostgreSQL 16 vacía con la semilla de `inicializar.ts` y un pedido en la mesa 4. «Antes» es `develop` con el login de la rama 09 y las defensas todavía sin implementar; «después» es con las ramas 07 y 13, y se volvió a comprobar el 2026-12-22 sobre `develop` con todo mergeado. Las respuestas largas están recortadas con `…`.
>
> **Consultas con sesión:** hacer primero la mutación `login` con `curl -c cookies.txt …` y agregar `-b cookies.txt` a las siguientes.

---

## Falla 25 · Introspección abierta en producción

- **Qué es:** GraphQL incluye por defecto las meta-consultas `__schema` y `__type`. Si quedan habilitadas en producción (junto con Apollo Sandbox o Playground), cualquier visitante descarga el contrato completo, descubriendo mutaciones administrativas internas (`cambiarRol`, `probarConexion`) y sus argumentos exactos.
- **Cómo se observó (localhost):** con Docker en producción (poner `NODE_ENV: production` en `docker-compose.yml` y correr `docker compose up -d --build`), enviar a mano `curl -s http://localhost:8080/graphql -H "Content-Type: application/json" -d '{"query":"query Espiar { __schema { types { name } } }"}'` y abrir `http://localhost:8080/graphql` en el navegador para ver si aparece Sandbox. Volver a `NODE_ENV: development` (el valor del repo) y repetir para comparar.
  - **Antes de la corrección:** en producción, HTTP `200` con el esquema completo: `{"data":{"__schema":{"types":[{"name":"TipoProducto"},{"name":"EstadoPedido"},{"name":"Rol"},…]}}}`, igual que en desarrollo. En el navegador no aparece Sandbox: `GET /graphql` ya respondía `405`.
  - **Después de la corrección:** en producción, HTTP `400`: `GraphQL introspection is not allowed by Apollo Server, but the query contained __schema or __type…` (`GRAPHQL_VALIDATION_FAILED`). En desarrollo la introspección sigue respondiendo `200`. El navegador sigue recibiendo `405` en los dos entornos.
- **Cómo se corrigió:** en `src/graphql/seguridad-limites.ts` (`introspeccionHabilitada`) y `src/graphql/servidor.ts` se configuró `introspection: nodeEnv !== 'production'` y se registró `ApolloServerPluginLandingPageDisabled()` cuando `NODE_ENV=production`.
- **Qué test la cubre:** `tests/seguridad-limites.test.ts` → `CA-1 (Falla 25): introspección y landing page desactivadas cuando NODE_ENV=production`.
- **Qué cambiaría en un proyecto real:** en un entorno corporativo se complementa con *persisted queries* (listas blancas de hashes SHA-256 de operaciones conocidas del frontend), de modo que el servidor de producción ni siquiera acepte consultas arbitrarias escritas a mano.

---

## Falla 26 · Abuso de alias para esquivar el límite de intentos

- **Qué es:** en REST cada intento de login exige una petición HTTP distinta, por lo que `express-rate-limit` frena la fuerza bruta contando peticiones por IP. En GraphQL un atacante puede enviar una única petición `POST /graphql` con decenas de mutaciones `a1: login(...)`, `a2: login(...)` usando alias, de modo que un límite por petición HTTP no cuenta los intentos reales. En este esquema `login` devuelve `Usuario!`, así que el primer alias que falla corta el resto y el lote no llega a probar todas las contraseñas; la defensa no depende de ese detalle.
- **Cómo se observó (localhost):** con contraseñas incorrectas, mandar una mutación con seis alias (`a: login(...)` … `f: login(...)`), después una con dos alias y después intentos sueltos de a uno (`curl` o el formulario del sitio), hasta que aparezca `TOO_MANY_REQUESTS`.
  - **Antes de la corrección:** los seis intentos seguidos respondieron `Credenciales inválidas.` (`UNAUTHENTICATED`), sin ningún límite. Una operación con seis alias de `login` se ejecutó y devolvió ese mismo error en el alias `a`.
  - **Después de la corrección:** la operación con seis alias se rechazó sin ejecutarse, con HTTP `400`: `La operación supera el máximo de 5 alias permitidos.` (`TOO_MANY_REQUESTS`). La de dos alias falló en `a` y contó como un solo intento, porque `b` no llegó a ejecutarse. Después de ella, cuatro intentos sueltos respondieron `UNAUTHENTICATED` y el siguiente, el sexto en total, `Demasiados intentos de inicio de sesión. Intentá nuevamente más tarde.` (`TOO_MANY_REQUESTS`, con HTTP `200`).
- **Cómo se corrigió:** se aplicó doble defensa en `src/graphql/seguridad-abuso.ts`: (1) la regla AST `reglaLimitesAliasYCosto` bloquea cualquier documento con más de `5` alias antes de ejecutar resolvers (`TOO_MANY_REQUESTS`), y (2) `verificarCupoIntentoLogin` reserva un cupo en cada invocación del resolver `login`, antes de comparar con bcrypt, por IP y por nombre de usuario (máximo 5 intentos en 15 minutos; un login correcto devuelve el cupo).
- **Limitación conocida:** como también se cuenta por usuario, cinco intentos fallidos hechos por otra persona dejan a ese usuario sin poder entrar hasta 15 minutos.
- **Qué test la cubre:** `tests/seguridad-abuso.test.ts` → `CA-1 (Falla 26): limita la cantidad de alias por operación y cuenta el rate-limit por intento de login`.
- **Qué cambiaría en un proyecto real:** mover los contadores en memoria (`Map`) a Redis con `INCR` y `EXPIRE` atómicos para que el límite se comparta entre múltiples réplicas detrás de un balanceador de carga.

---

## Falla 27 · Consultas profundas cíclicas

- **Qué es:** como el esquema modela relaciones bidireccionales (`Pedido.mesa` → `Mesa.pedidos` → `Pedido.mesa`...), una consulta anidada de 15 o 20 niveles crece de forma exponencial y satura CPU, memoria y conexiones a PostgreSQL.
- **Cómo se observó (localhost):** con `curl` y sesión de barista, pedir `pedido(id: "1") { mesa { pedidos { mesa { pedidos { mesa { pedidos { id } } } } } } }` (8 niveles) y compararla con la misma consulta de 6 niveles.
  - **Antes de la corrección:** HTTP `200`: la consulta de 8 niveles se resolvió entera, `{"data":{"pedido":{"mesa":{"pedidos":[{"mesa":{"pedidos":[{"mesa":{"pedidos":[{"id":"1"}]}}]}}]}}}}`.
  - **Después de la corrección:** la de 8 niveles, HTTP `400`: `La consulta supera la profundidad máxima permitida (6).` (`BAD_USER_INPUT`). La de 6 niveles sigue respondiendo `200` con los datos.
- **Cómo se corrigió:** en `src/graphql/seguridad-limites.ts` se implementó la regla de validación AST `reglaLimiteProfundidad(6)`, que recorre selecciones y fragmentos (previniendo ciclos) y rechaza cualquier operación de profundidad mayor a 6 antes de tocar los resolvers ni la base de datos.
- **Corrección posterior (fragmentos repetidos):** en la revisión se vio que la regla volvía a recorrer cada fragmento en cada uso. Con 22 fragmentos encadenados, donde cada uno usa dos veces al siguiente (871 bytes), tardaba unos 3,5 s y bloqueaba el servidor. Ahora `calcularProfundidadSeleccion` recorre cada fragmento una sola vez y tarda menos de 1 ms. Lo cubre `tests/seguridad-limites.test.ts` → `CA-5 (Falla 27): recorre cada fragmento una sola vez aunque se use repetido`.
- **Qué test la cubre:** `tests/seguridad-limites.test.ts` → `CA-2 (Falla 27): rechaza consultas anidadas que superan la profundidad máxima 6`.
- **Qué cambiaría en un proyecto real:** ajustar presupuestos de profundidad diferenciados por perfil o cliente y registrar alertas en el APM cuando una IP dispara rechazos reiterados de validación AST.

---

## Falla 28 · Consultas costosas y listados sin tope

- **Qué es:** incluso con poca profundidad (nivel 2 o 3), pedir varias listas pesadas a la vez o pedir miles de registros sin paginación consume memoria y ancho de banda desproporcionados.
- **Cómo se observó (localhost):** pedir `productos(filtro: { limit: 500 }) { id }` y, con sesión de barista, una operación que junte varias listas: `{ pedidos { items { producto { nombre } } mesa { pedidos { items { producto { nombre } } } } } productos { id nombre precio } resenas { autor texto } }` (costo 124).
  - **Antes de la corrección:** las dos respondieron HTTP `200` con datos. `limit: 500` se aceptó y devolvió los 20 productos que hay en el catálogo.
  - **Después de la corrección:** `limit: 500` → `El límite de paginación debe estar entre 1 y 50.` (`BAD_USER_INPUT`, con HTTP `200`). La consulta costosa → HTTP `400`, `La operación supera el costo máximo permitido (120).` (`TOO_MANY_REQUESTS`). Sin `productos` ni `resenas`, la misma consulta cuesta 98 y se sigue aceptando.
- **Cómo se corrigió:** en `src/graphql/seguridad-abuso.ts` se incorporó el cálculo estático de complejidad en `reglaLimitesAliasYCosto` (ponderando por 8 cada campo de lista y multiplicando selecciones anidadas, con tope `120` → `TOO_MANY_REQUESTS`) y el validador `resolverLimitePaginacion` que exige `1 <= limit <= 50` (`BAD_USER_INPUT`) en `productos`, `pedidos`, `Mesa.pedidos` y `resenas`.
- **Corrección posterior (fragmentos repetidos):** en la revisión se vio que la regla volvía a recorrer cada fragmento en cada uso. Con 22 fragmentos encadenados, donde cada uno usa dos veces al siguiente (871 bytes), tardaba unos 3,5 s y bloqueaba el servidor. Ahora `analizarOperacionAst` recorre cada fragmento una sola vez y tarda menos de 1 ms. Lo cubre `tests/seguridad-abuso.test.ts` → `CA-5 (Falla 28): recorre cada fragmento una sola vez y suma su costo por cada uso`.
- **Qué test la cubre:** `tests/seguridad-abuso.test.ts` → `CA-2 (Falla 28): rechaza consultas que exceden el presupuesto de costo/complejidad o el limit máximo`.
- **Qué cambiaría en un proyecto real:** usar paginación basada en cursores (*Relay Connections*: `first`, `after`) respaldada por índices compuestos en PostgreSQL y multiplicar el costo estático por el argumento `first`/`limit` solicitado.

---

## Falla 29 · Batching HTTP sin límite

- **Qué es:** cuando el servidor acepta arreglos JSON `[{ query }, { query }, ...]` en un único `POST /graphql`, un atacante puede empaquetar 500 operaciones independientes en una sola petición HTTP para amplificar consumo o evadir controles perimetrales.
- **Cómo se observó (localhost):** enviar a mano un arreglo JSON de 6 operaciones en un solo POST: `curl -s http://localhost:8080/graphql -H "Content-Type: application/json" -d '[{"query":"query A { yo { id } }"}, … ×6]'` y comparar con uno de 5.
  - **Antes de la corrección:** HTTP `200`: el lote de 6 se ejecutó completo y devolvió seis resultados `{"data":{"yo":null}}`.
  - **Después de la corrección:** el lote de 6, HTTP `429`: `No se permiten más de 5 operaciones por petición.` (`TOO_MANY_REQUESTS`). El de 5 sigue respondiendo `200` con los cinco resultados.
- **Cómo se corrigió:** en `src/graphql/seguridad-abuso.ts` (`validarBatchingHttp`) y en el middleware previo de `src/graphql/servidor.ts` se inspecciona `Array.isArray(req.body)` y se rechaza inmediatamente con HTTP `429` y `extensions.code = "TOO_MANY_REQUESTS"` cualquier lote con más de `5` operaciones.
- **Qué test la cubre:** `tests/seguridad-abuso.test.ts` → `CA-3 (Falla 29): rechaza peticiones HTTP en batch con más de 5 operaciones`.
- **Qué cambiaría en un proyecto real:** si el frontend no utiliza *batching* de transporte, deshabilitarlo por completo con `allowBatchedHttpRequests: false`.

---

## Falla 30 · Autorización por campo ausente en relaciones

- **Qué es:** proteger únicamente la query raíz `Query.pedidos` no alcanza en un grafo conectado. Como `Query.pedido(id)` es pública (para que un cliente siga su pedido conociendo el ID), sin control en los nodos intermedios cualquiera podría pedir `pedido(id: "1") { mesa { pedidos { id total items { ... } } } }` y espiar todos los pedidos de esa mesa.
- **Cómo se observó (localhost):** sin sesión, pedir con `curl` `pedido(id: "1") { mesa { pedidos { id total } } }` (la query raíz es pública) y repetir con sesión de cliente y de barista.
  - **Antes de la corrección:** sin sesión, con cliente y con barista la respuesta fue la misma: `{"data":{"pedido":{"mesa":{"pedidos":[{"id":"1","total":5020}]}}}}`.
  - **Después de la corrección:** sin sesión, `Necesitás iniciar sesión.` (`UNAUTHENTICATED`); con cliente, `No tenés permisos para esta operación.` (`FORBIDDEN`). En los dos casos `data` quedó en `{"pedido":{"mesa":null}}`. Con barista se siguen viendo los pedidos.
- **Cómo se corrigió:** en `src/graphql/resolvers/cola.resolver.ts`, el resolver de campo `Mesa.pedidos` llama a `verificarAccesoCampoMesa` (`src/graphql/seguridad-abuso.ts`), que ejecuta `exigirRol(ctx, ['barista', 'mozo', 'admin'])` en cada resolución, devolviendo `UNAUTHENTICATED` a anónimos y `FORBIDDEN` a clientes aunque hayan entrado por `Query.pedido`.
- **Qué test la cubre:** `tests/seguridad-abuso.test.ts` → `CA-4 (Falla 30): impide llegar a Mesa.pedidos desde la query pública pedido(id) sin rol de personal`.
- **Qué cambiaría en un proyecto real:** centralizar políticas de autorización en la capa de dominio/políticas o mediante directivas declarativas `@auth(requires: ...)` compiladas sobre el esquema para evitar olvidos al sumar nuevas aristas al grafo.

---

## Falla 31 · Mensajes de validación que filtran nombres del esquema

- **Qué es:** con la introspección apagada en producción (falla 25), GraphQL igual sugiere nombres parecidos ante errores de tipeo (`Cannot query field "cambiarRo" on type "Mutation". Did you mean "cambiarRol"?`), permitiendo reconstruir el esquema por tanteo (*schema probing*).
- **Cómo se observó (localhost):** con Docker en `NODE_ENV: production`, enviar `curl -s http://localhost:8080/graphql -H "Content-Type: application/json" -d '{"query":"mutation M { cambiarRo(usuarioId: 1, rol: ADMIN) { id } }"}'` y comparar el mensaje con el de `NODE_ENV: development` (¿sugiere «Did you mean cambiarRol»?).
  - **Antes de la corrección:** en producción, HTTP `400` con `Cannot query field "cambiarRo" on type "Mutation". Did you mean "cambiarRol"?`, igual que en desarrollo.
  - **Después de la corrección:** en producción, HTTP `400` con `Cannot query field "cambiarRo" on type "Mutation".`, sin la sugerencia. En desarrollo la sugerencia se mantiene.
- **Cómo se corrigió:** en `src/graphql/seguridad-limites.ts` (`limpiarSugerenciasEsquema`), invocada desde `formatErrorSeguridad`, se eliminan los fragmentos `Did you mean ...?` cuando `NODE_ENV === 'production'`.
- **Qué test la cubre:** `tests/seguridad-limites.test.ts` → `CA-3 (Falla 31): oculta sugerencias "Did you mean" en producción para no filtrar operaciones ocultas`.
- **Qué cambiaría en un proyecto real:** en APIs críticas orientadas al público, reemplazar todos los errores de validación de sintaxis/esquema en producción por un mensaje uniforme `"Operación GraphQL no admitida"` registrando el detalle real solo en logs internos.

---

## Falla 32 · Tamaño de petición sin límite

- **Qué es:** un documento GraphQL o un objeto `variables` de varios megabytes satura la memoria y bloquea el *event loop* de Node.js durante el parseo JSON y el parseo léxico/sintáctico de `graphql`.
- **Cómo se observó (localhost):** generar un body de unos 200 KB a mano (una consulta chica precedida por un comentario `#` muy largo), guardarlo en un archivo y enviarlo con `curl --data-binary @archivo.json`.
  - **Antes de la corrección:** HTTP `200` con `{"data":{"yo":null}}`: el servidor aceptó y procesó el cuerpo de 200 KB (el límite era de 5 MB).
  - **Después de la corrección:** HTTP `413`: `El cuerpo de la petición supera el límite máximo permitido (100 KB).` (`BAD_USER_INPUT`).
- **Cómo se corrigió:** en `src/graphql/servidor.ts` se montó un parser dedicado `express.json({ limit: '100kb' })` exclusivamente sobre `/graphql` (independiente del límite de 4 MB reservado solo a `POST /api/admin/imagenes`), respondiendo HTTP `413` con `BAD_USER_INPUT` ante excesos.
- **Qué test la cubre:** `tests/seguridad-limites.test.ts` → `CA-4 (Falla 32): rechaza cuerpos GraphQL mayores a 100 KB con HTTP 413`.
- **Qué cambiaría en un proyecto real:** aplicar el tope `client_max_body_size 100k` directamente en el proxy inverso (Nginx / Cloudflare / ALB) para descartar el tráfico volumétrico antes de que llegue al proceso de Node.js.
