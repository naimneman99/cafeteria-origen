# Tasks

## 1. Tests en rojo (commit `test`)

- [ ] 1.1 CA-1 → `tests/seguridad-limites.test.ts`: servidor de producción
- [ ] 1.2 CA-2 → `tests/seguridad-limites.test.ts`: consulta de 7 niveles
- [ ] 1.3 CA-3 → `tests/seguridad-limites.test.ts`: mensaje de validación
- [ ] 1.4 CA-4 → `tests/seguridad-limites.test.ts`: body de 120 KB

## 2. Implementación (commit `feat`)

- [ ] 2.1 Introspección y landing en `seguridad-limites.ts` — cubre CA-1 (`tests/seguridad-limites.test.ts`)
- [ ] 2.2 Regla de profundidad — cubre CA-2 (`tests/seguridad-limites.test.ts`)
- [ ] 2.3 Limpieza de sugerencias en `formatError` — cubre CA-3 (`tests/seguridad-limites.test.ts`)
- [ ] 2.4 Límite de body — cubre CA-4 (`tests/seguridad-limites.test.ts`)

## 3. Cierre

- [ ] 3.1 `npm run verificar` en verde y `npx openspec archive seguridad-limites --yes`
