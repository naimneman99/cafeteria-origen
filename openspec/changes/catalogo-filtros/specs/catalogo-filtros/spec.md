# Especificación: Catálogo con Filtros Parametrizados y Precio del Dominio (Funcionalidades 2 y 3)

## Criterios de Aceptación (Dado / Cuando / Entonces)

### CA-1
- **Escenario:** Dado el catálogo inicial, cuando se consulta productos, devuelve los 20 productos y Espresso Mediano Colombia vale $7.360.
- **Test asociado:** `tests/graphql-catalogo.test.ts`

### CA-2
- **Escenario:** Dado un FiltroProductos con tipo, origen, texto y precioMax, devuelve únicamente los productos que cumplen todas las condiciones.
- **Test asociado:** `tests/graphql-catalogo.test.ts`

### CA-3
- **Escenario:** Dado un id inexistente en producto(id), devuelve null; y si el formato de id es inválido devuelve BAD_USER_INPUT.
- **Test asociado:** `tests/graphql-catalogo.test.ts`

### CA-4
- **Escenario:** Dados payloads de inyección SQL en origen o texto, las consultas parametrizadas los tratan como texto literal sin error ni fuga.
- **Test asociado:** `tests/graphql-catalogo.test.ts`
