# Especificación Vigente: Catálogo con Filtros Parametrizados y Precio del Dominio (Funcionalidades 2 y 3)

- **Origen:** archivada desde `openspec/changes/catalogo-filtros/`
- **SDL:** `Query.productos(filtro: FiltroProductos): [Producto!]! / Query.producto(id: ID!): Producto`
- **Errores:** `BAD_USER_INPUT`

## Criterios de Aceptación Verificados

- **CA-1** (`tests/graphql-catalogo.test.ts`): Dado el catálogo inicial, cuando se consulta productos, devuelve los 20 productos y Espresso Mediano Colombia vale $7.360.
- **CA-2** (`tests/graphql-catalogo.test.ts`): Dado un FiltroProductos con tipo, origen, texto y precioMax, devuelve únicamente los productos que cumplen todas las condiciones.
- **CA-3** (`tests/graphql-catalogo.test.ts`): Dado un id inexistente en producto(id), devuelve null; y si el formato de id es inválido devuelve BAD_USER_INPUT.
- **CA-4** (`tests/graphql-catalogo.test.ts`): Dados payloads de inyección SQL en origen o texto, las consultas parametrizadas los tratan como texto literal sin error ni fuga.
