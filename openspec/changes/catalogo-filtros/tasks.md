# Plan de Tareas (TDD): Catálogo con Filtros Parametrizados y Precio del Dominio (Funcionalidades 2 y 3)

- [ ] **Tarea 1 (CA-1):** implementar prueba en `tests/graphql-catalogo.test.ts` y código mínimo para cumplir: *Dado el catálogo inicial, cuando se consulta productos, devuelve los 20 productos y Espresso Mediano Colombia vale $7.360.*
- [ ] **Tarea 2 (CA-2):** implementar prueba en `tests/graphql-catalogo.test.ts` y código mínimo para cumplir: *Dado un FiltroProductos con tipo, origen, texto y precioMax, devuelve únicamente los productos que cumplen todas las condiciones.*
- [ ] **Tarea 3 (CA-3):** implementar prueba en `tests/graphql-catalogo.test.ts` y código mínimo para cumplir: *Dado un id inexistente en producto(id), devuelve null; y si el formato de id es inválido devuelve BAD_USER_INPUT.*
- [ ] **Tarea 4 (CA-4):** implementar prueba en `tests/graphql-catalogo.test.ts` y código mínimo para cumplir: *Dados payloads de inyección SQL en origen o texto, las consultas parametrizadas los tratan como texto literal sin error ni fuga.*
