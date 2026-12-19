# Diseño Técnico: Infraestructura Apollo Server 4, Esquema SDL, Codegen y Entorno de Test en Memoria

## Decisiones de Arquitectura y Seguridad
1. Montar ApolloServer 4 con expressMiddleware en POST /graphql y rechazar GET con HTTP 405.
2. Activar csrfPrevention: true y validación de cabecera Origin/Referer.
3. Centralizar validarConZod, exigirSesion, exigirRol y formatearErrorBase sin filtrar stack traces ni SQL.
4. Exponer mutaciones resetear y sembrar exclusivamente cuando NODE_ENV=test.
