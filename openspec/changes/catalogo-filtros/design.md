# Diseño Técnico: Catálogo con Filtros Parametrizados y Precio del Dominio (Funcionalidades 2 y 3)

## Decisiones de Arquitectura y Seguridad
1. Validar FiltroProductos e id con Zod en src/graphql/resolvers/catalogo.resolver.ts.
2. Reutilizar catalogo.service.ts con consultas parametrizadas ($1, $2...) y calcularPrecio() de src/catalogo.ts.
