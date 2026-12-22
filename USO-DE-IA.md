# Bitácora de Uso de Agentes de IA (`USO-DE-IA.md`)

Registro crítico del trabajo con el agente (Claude Code) en la migración a GraphQL, con especificaciones en **OpenSpec** y **TDD**. Cada entrada se puede comprobar en el historial del repositorio, en los PRs o corriendo el test que se nombra.

Tratan las fallas 25 a 32 las entradas 5, 6, 7, 8 y 9.

---

## Entrada 1 · Specs que la herramienta de SDD rechazaba

- **Qué se le pidió al agente:** especificar cada funcionalidad con OpenSpec antes de implementarla (ramas 01 a 04).
- **Qué devolvió:** carpetas `openspec/changes/<cambio>/` con una sección `## Criterios de Aceptación` y viñetas, y una copia hecha a mano en `openspec/specs/`.
- **Qué estaba mal:** no era el formato de la herramienta. Faltaban `## ADDED Requirements`, `### Requirement:` y `#### Scenario:`.
- **Cómo se detectó:** en una revisión, corriendo `openspec validate --all` sobre `develop` con las ramas 01 a 04 mergeadas: `0 passed, 8 failed`.
- **Cómo se corrigió:** en el PR #25 se reescribieron las specs con escenarios `CA-N` en GIVEN/WHEN/THEN, se archivaron con `openspec archive` y se sumaron `spec:validate` (modo `--strict`) y `check:trazabilidad` a `npm run verificar`.

---

## Entrada 2 · Un test que verificaba un comentario

- **Qué se le pidió al agente:** un test para «el sitio conserva el carrito si el pedido es rechazado».
- **Qué devolvió:** `expect(appJs).toMatch(/Conserva intacto el carrito/)`: leía `app.js` como texto y buscaba **un comentario del código**.
- **Qué estaba mal:** pasaba aunque el carrito se vaciara, y fallaba si alguien borraba el comentario. No probaba el criterio.
- **Cómo se detectó:** leyendo los tests de la rama 05 antes de subirlos.
- **Cómo se corrigió:** `tests/helpers-dom.ts` carga el HTML real en happy-dom y reemplaza `fetch`. El `CA-3` de `tests/front-sitio-barra.test.ts` agrega un producto, simula un `BAD_USER_INPUT` y verifica que el carrito sigue con el producto y que se muestra el mensaje.

---

## Entrada 3 · Bugs del sitio que los tests sobre el texto no veían

- **Qué se le pidió al agente:** migrar `index.html` y `app.js` a GraphQL.
- **Qué devolvió:** un sitio con el campo «Mesa» obligatorio, un campo de nombre que la API no recibe y un formulario de reseñas sin login, con autor y un límite de 3 a 280 caracteres.
- **Qué estaba mal:** no se podía pedir para retirar en la barra (la API acepta `mesaId` nulo) ni publicar una reseña desde el sitio (la API exige sesión y acepta de 1 a 500 caracteres).
- **Cómo se detectó:** corriendo los tests nuevos con happy-dom contra ese código: pasan 5 de 7 y fallan `CA-4` (mesa opcional) y `CA-5` (login para reseñar).
- **Cómo se corrigió:** en el PR #26: mesa opcional, sin campo de nombre, login en el sitio y formulario de reseña sin autor y hasta 500 caracteres.

---

## Entrada 4 · La máquina de estados aceptaba estados inventados

- **Qué se le pidió al agente:** implementar las transiciones de estado del pedido que pide la consigna.
- **Qué devolvió:** `esTransicionEstadoValida('BASURA', 'EN_PREPARACION')` daba `true`.
- **Qué estaba mal:** `normalizarEstadoGraphQL` convierte cualquier valor desconocido en `PENDIENTE`, así que un pedido con un estado corrupto en la base se podía cancelar o pasar a preparación.
- **Cómo se detectó:** con el `CA-4` de `tests/unit/transiciones.test.ts` en rojo (commit `b4073d3`): `BASURA->EN_PREPARACION: expected true to be false`.
- **Cómo se corrigió:** en `79ae478`, la función rechaza cualquier estado actual que no sea uno de los conocidos, incluso `'toString'`, que existe en el prototipo de cualquier objeto.

---

## Entrada 5 · Observaciones inventadas y una batería de seguridad vacía (fallas 25 a 32)

- **Qué se le pidió al agente:** documentar en `SEGURIDAD-GRAPHQL.md` cómo se observó cada falla y dejar `npm run test:seguridad` funcionando.
- **Qué devolvió:** frases en pasado, como «al enviar manualmente desde el cliente HTTP una consulta…», sobre observaciones que nadie había hecho. Además, `vitest.seguridad.config.ts` tenía `passWithNoTests`.
- **Qué estaba mal:** contar como observado algo que no se observó es inventar evidencia. Y hasta que entró la rama 07, `test:seguridad` daba verde **sin correr ningún test**.
- **Cómo se detectó:** en una revisión: la salida decía `No test files found, exiting with code 0`.
- **Cómo se corrigió:** se borraron esas frases y se dejaron los pasos con lugar para la respuesta real. Hoy `test:seguridad` corre 32 tests y ya no tiene `passWithNoTests` (PR #35). Lo que pasó al completar las respuestas está en la entrada 9.

---

## Entrada 6 · Una defensa que servía para atacar (fallas 27 y 28)

- **Qué se le pidió al agente:** reglas de validación que limiten la profundidad, los alias y el costo de cada operación.
- **Qué devolvió:** dos reglas correctas en sus resultados y con sus tests en verde, que volvían a recorrer cada fragmento **en cada uso**.
- **Qué era inseguro:** si cada fragmento usa dos veces al siguiente, el trabajo se duplica en cada eslabón. Con 22 fragmentos (871 bytes, sin sesión) cada regla tardaba unos 3,5 s, y en ese tiempo el servidor no atendía a nadie. La consulta se rechazaba, pero después del bloqueo.
- **Cómo se detectó:** en la revisión cruzada de los PRs #28 y #33, que hizo Alejo con su agente. Los tests no lo veían porque solo miraban si la consulta se rechazaba.
- **Cómo se corrigió:** con el ciclo completo: spec con el `CA-5` (`0480a94` y `2de5def`), «Spec aprobada», test en rojo (`b67f03a` y `eb9ea78`) y arreglo (`1e5cd79` y `a29caf1`). Cada fragmento se recorre una sola vez. El test cuenta lecturas en lugar de medir tiempo, para no ser inestable: 16.380 antes del arreglo, con un máximo permitido de 48.

---

## Entrada 7 · Un ejemplo de ataque que la defensa dejaba pasar (falla 28)

- **Qué se le pidió al agente:** en `SEGURIDAD-GRAPHQL.md`, una consulta para ver en acción el límite de costo.
- **Qué devolvió:** una consulta de pedidos con ítems, mesa y otra vez pedidos, presentada como demasiado costosa. El mismo documento decía que Apollo Sandbox se abría en `/graphql`.
- **Qué estaba mal:** esa consulta cuesta 98 y el tope es 120, así que respondía `200` con los datos. El primer reemplazo que propuso el agente también pasaba, porque costaba 112. Y `GET /graphql` responde `405` en todos los entornos, así que Sandbox nunca se abría ahí.
- **Cómo se detectó:** ejecutando las consultas contra el servidor en vez de confiar en el texto.
- **Cómo se corrigió:** se armó una consulta de costo 124, se comprobó que responde `TOO_MANY_REQUESTS` y se cambiaron los pasos de Sandbox por `curl`.

---

## Entrada 8 · Un código HTTP que contradecía al error (falla 29)

- **Qué se le pidió al agente:** rechazar los lotes de más de 5 operaciones.
- **Qué devolvió:** una spec que pedía HTTP `400` junto con `extensions.code = TOO_MANY_REQUESTS`.
- **Qué estaba mal:** los dos códigos decían cosas distintas: `400` es una petición mal formada y `TOO_MANY_REQUESTS` corresponde a `429`.
- **Cómo se detectó:** en la revisión de la spec del PR #33, antes de escribir el código.
- **Cómo se corrigió:** primero la spec, en un commit propio (`1724979`), y después el test y la implementación. Lo cubre el `CA-3` de `tests/seguridad-abuso.test.ts`. El borrador de `SEGURIDAD-GRAPHQL.md` todavía decía `400` y también se corrigió.

---

## Entrada 9 · El agente automatizó observaciones que no había que automatizar (fallas 25 a 32)

- **Qué se le pidió al agente:** completar las respuestas de «antes» y «después» de cada falla en `SEGURIDAD-GRAPHQL.md`.
- **Qué devolvió:** respuestas reales del servidor, pero obtenidas con un script propio que mandaba todas las peticiones, incluidos los seis logins fallidos de la falla 26.
- **Qué estaba mal:** la consigna pide observar cada falla a mano y no escribir scripts que automaticen ataques. El agente siguió sin haber leído la consigna completa.
- **Cómo se detectó:** al leer la consigna para preparar esta bitácora.
- **Cómo se corrigió:** se descartó el script y se repitieron las observaciones de las ocho fallas mandando cada petición por separado con `curl`, contra `develop` antes y después de las defensas. Las respuestas coincidieron. Las mandó el agente, no un integrante del grupo, y `SEGURIDAD-GRAPHQL.md` lo dice así.

---

## Entrada 10 · Código antes de aprobar la spec

- **Qué se le pidió al agente:** un flujo spec → aprobación → test → implementación, con PR.
- **Qué devolvió:** los pasos en orden, pero sin nada que frenara si faltaba la aprobación.
- **Qué estaba mal:** el PR #20 lo mergeó su propio autor sin revisión, los PRs #21, #23 y #24 no tienen ninguna review y el #22 tiene solo un comentario. En el #23 el commit de test llegó 9 minutos después del de spec, y en el #24, 3 minutos después.
- **Cómo se detectó:** comparando en GitHub las fechas de los commits con las reviews.
- **Cómo se corrigió:** desde el PR #25, `AGENTS.md` prohíbe avanzar al commit `test` sin una «Spec aprobada» de otro integrante, y cada PR lo aprueba y mergea alguien distinto de su autor. En los PRs #20 a #24 la falta queda registrada acá.
