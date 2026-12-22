# Tasks

## 1. Tests en rojo (commit `test`)

- [x] 1.1 CA-1 → `tests/seguridad-abuso.test.ts`: alias y reintentos
- [x] 1.2 CA-2 → `tests/seguridad-abuso.test.ts`: costo y limit
- [x] 1.3 CA-3 → `tests/seguridad-abuso.test.ts`: batch de 6
- [x] 1.4 CA-4 → `tests/seguridad-abuso.test.ts`: anónimo y cliente

## 2. Implementación (commit `feat`)

- [x] 2.1 Regla de alias y costo en `seguridad-abuso.ts` — cubre CA-1, CA-2 (`tests/seguridad-abuso.test.ts`)
- [x] 2.2 `validarBatchingHttp` — cubre CA-3 (`tests/seguridad-abuso.test.ts`)
- [x] 2.3 `verificarAccesoCampoMesa` en `Mesa.pedidos` — cubre CA-4 (`tests/seguridad-abuso.test.ts`)

## 3. Cierre

- [x] 3.1 `npm run verificar` en verde y `npx openspec archive seguridad-abuso --yes`
