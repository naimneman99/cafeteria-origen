# Tasks

## 1. Tests (commit `test`)

- [ ] 1.1 CA-1, CA-2, CA-3 → `tests/seguridad-cierre-rest.test.ts`
- [ ] 1.2 CA-4 → `tests/seguridad-tp4.test.ts`
- [ ] 1.3 CA-5 → `e2e/pedido-barra.spec.ts`, con `playwright.config.ts`
- [ ] 1.4 CA-6 → `e2e/resena.spec.ts`
- [ ] 1.5 CA-7 → `e2e/panel.spec.ts`
- [ ] 1.6 CA-8 → `tests/unit/validaciones.test.ts`
- [ ] 1.7 CA-9 → `tests/unit/format-error.test.ts`

## 2. Implementación (commit `feat`)

- [ ] 2.1 Quitar routers y lo que quede sin uso — cubre CA-1, CA-2 (`tests/seguridad-cierre-rest.test.ts`)
- [ ] 2.5 Parser de imágenes y permisos a nivel de ruta — cubre CA-2 (`tests/seguridad-cierre-rest.test.ts`)
- [ ] 2.6 Mensajes de Zod en castellano — cubre CA-8 (`tests/unit/validaciones.test.ts`)
- [ ] 2.7 `tsconfig.json`, `AGENTS.md` y `vitest.seguridad.config.ts` sin `passWithNoTests`
- [ ] 2.2 Reapuntar `scripts/check-security.ts` — cubre CA-3 (`tests/seguridad-cierre-rest.test.ts`)
- [ ] 2.3 Borrar los tests `node:test` y sus helpers, y limpiar las exclusiones de Vitest — cubre CA-4 (`tests/seguridad-tp4.test.ts`)
- [ ] 2.4 README: cómo levantar y probar, esquema, ejemplos y OpenSpec

## 3. Cierre

- [ ] 3.1 `npm run verificar` y `npm run test:e2e` en verde, y `npx openspec archive cierre-rest-e2e --yes`
