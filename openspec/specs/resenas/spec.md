# resenas Specification

## Purpose

Permitir que cualquiera lea las reseñas y que solo un usuario con sesión publique una, con texto y puntaje validados.

## Requirements

### Requirement: Sesión obligatoria
crearResena MUST exigir sesión.

#### Scenario: CA-1 anónimo no publica
- **GIVEN** (Dado) un usuario sin sesión
- **WHEN** (Cuando) invoca `crearResena`
- **THEN** (Entonces) recibe `UNAUTHENTICATED`

### Requirement: Validación de texto y puntaje
crearResena MUST rechazar con `BAD_USER_INPUT` textos vacíos o de solo espacios, textos de más de 500 caracteres (contados sin los espacios de los bordes) y puntajes fuera de 1..5.

#### Scenario: CA-2 texto y puntaje fuera de rango
- **GIVEN** (Dado) un usuario con sesión
- **WHEN** (Cuando) envía un texto de solo espacios, un texto de 501 caracteres o puntaje 6
- **THEN** (Entonces) cada caso responde `BAD_USER_INPUT`

### Requirement: Texto guardado tal cual
crearResena MUST guardar el texto sin transformar su contenido (no escapa ni quita etiquetas; solo se recortan los espacios de los bordes) y resenas MUST devolverlo igual, con la reseña más nueva primero y sin exigir sesión.

#### Scenario: CA-3 texto con HTML
- **GIVEN** (Dado) un usuario con sesión y un texto con etiquetas HTML sin espacios en los bordes
- **WHEN** (Cuando) publica la reseña con puntaje 5 y un anónimo consulta `resenas`
- **THEN** (Entonces) `crearResena` y la primera reseña de `resenas` devuelven el texto idéntico y el puntaje 5, para que el front lo muestre con textContent
