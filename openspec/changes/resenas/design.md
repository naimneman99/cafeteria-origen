# Diseño: Reseñas con sesión

## Context

El servicio de comentarios del TP4 ya inserta con parámetros. El front (rama 05) muestra el texto con `textContent`.

## Goals / Non-Goals

**Goals:**

- Sesión obligatoria para publicar.
- El contenido del texto se guarda tal cual (sin escapar ni quitar etiquetas; solo se recortan los espacios de los bordes): escapar es responsabilidad de quien lo muestra.

**Non-Goals:**

- Moderación o edición de reseñas.

## Casos de error

| Caso | `extensions.code` | Criterio |
| --- | --- | --- |
| `crearResena` sin sesión | `UNAUTHENTICATED` | CA-1 |
| Texto vacío o de más de 500 caracteres | `BAD_USER_INPUT` | CA-2 |
| Puntaje fuera de 1..5 | `BAD_USER_INPUT` | CA-2 |

## Comportamiento que la spec no promete como criterio

Lo hace el código, pero ningún test lo verifica todavía; se documenta acá y no como `CA-N` (la trazabilidad exige un test por criterio):

- El orden de los chequeos es sesión primero, validación después: un anónimo con datos inválidos recibe `UNAUTHENTICATED`, y ante `UNAUTHENTICATED` o `BAD_USER_INPUT` no se inserta nada.
- `crearResena` aplica `trim` al texto antes de medir y de guardar: `"  hola  "` se guarda como `"hola"`, y un texto de solo espacios cuenta como vacío. El límite de 500 se mide en unidades UTF-16 (`String.length`), así que un emoji cuenta como 2.
- Los límites son inclusivos: texto de 1 a 500 y puntaje de 1 a 5 se aceptan; el test solo cubre los rechazos de espacios, 501 y puntaje 6 (faltan puntaje 0, texto de 500 y puntaje 1 o 5 como caso aceptado).
- Un puntaje no entero (por ejemplo 1.5) no llega al resolver: lo rechaza GraphQL al coercionar la variable `Int!`.
- Los mensajes de validación son fijos y en español («El texto de la reseña debe tener entre 1 y 500 caracteres.», «El puntaje debe estar entre 1 y 5.») y nunca incluyen el texto recibido.
- Autor: se toma de la sesión (`nombre`, o `username` si no hay nombre, o «Cliente»), se corta a 40 caracteres y, si queda de menos de 2, se le agrega `_`. Cualquier rol con sesión puede publicar. El test no verifica el autor.
- `resenas(limit)` es público, devuelve primero la reseña más nueva y usa `limit = 50` por defecto. Hoy `resolverLimitePaginacion` no impone un máximo (queda a cargo de la rama de límites de abuso); `limit` negativo o 0 no se valida acá.
- `creadaEn` se devuelve en ISO 8601.

## Decisions

### Resolvers

- `Query.resenas` y `Mutation.crearResena` en `resenas.resolver.ts`, con `exigirSesion`.

### Servicios

- `comentarios.service.ts` inserta autor (de la sesión), texto y puntaje con parámetros.

### Loaders

- No hacen falta: la lista no tiene relaciones.

### Validación con Zod

- `esquemaCrearResena`: `texto` con `trim` de 1 a 500 y `puntaje` entero de 1 a 5. El texto que se guarda es el ya recortado (`datos.texto`).

## Risks / Trade-offs

- XSS almacenado (falla 6): el contenido del texto se guarda sin escapar ni filtrar (solo se recortan los espacios de los bordes) y el front lo escapa; el mensaje de error nunca refleja el texto.
- Inyección SQL (fallas 1–4 del TP4): todo argumento llega como variable GraphQL y cada servicio lo pasa como parámetro posicional (`$1`, `$2`), nunca concatenado.
- Suplantación: el autor nunca viene del cliente.
