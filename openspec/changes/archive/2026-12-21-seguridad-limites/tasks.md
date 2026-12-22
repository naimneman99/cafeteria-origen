# Tasks

## 1. Tests en rojo (commit `test`)

- [x] 1.1 CA-1 → `tests/seguridad-limites.test.ts`: servidor de producción
- [x] 1.2 CA-2 → `tests/seguridad-limites.test.ts`: consulta de 7 niveles
- [x] 1.3 CA-3 → `tests/seguridad-limites.test.ts`: mensaje de validación
- [x] 1.4 CA-4 → `tests/seguridad-limites.test.ts`: body de 120 KB

## 2. Implementación (commit `feat`)

- [x] 2.1 Introspección y landing en `seguridad-limites.ts` — cubre CA-1 (`tests/seguridad-limites.test.ts`)
- [x] 2.2 Regla de profundidad — cubre CA-2 (`tests/seguridad-limites.test.ts`)
- [x] 2.3 Limpieza de sugerencias en `formatError` — cubre CA-3 (`tests/seguridad-limites.test.ts`)
- [x] 2.4 Límite de body — cubre CA-4 (`tests/seguridad-limites.test.ts`)

## 3. Cierre

- [x] 3.1 `npm run verificar` en verde y `npx openspec archive seguridad-limites --yes`
