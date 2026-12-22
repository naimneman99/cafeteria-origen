# Tasks

## 1. Tests en rojo (commit `test`)

- [x] 1.1 CA-1 → `tests/front-admin.test.ts`: orden de las etiquetas script
- [x] 1.2 CA-2 → `tests/front-admin.test.ts`: análisis estático
- [x] 1.3 CA-3 → `tests/front-admin.test.ts`: happy-dom con fetch simulado
- [x] 1.4 CA-4 → `tests/front-admin.test.ts`: análisis del HTML y del JS

## 2. Implementación (commit `feat`)

- [x] 2.1 Migrar operaciones de `admin.js` — cubre CA-1, CA-2 (`tests/front-admin.test.ts`)
- [x] 2.2 Cerrar sesión de roles no ADMIN — cubre CA-3 (`tests/front-admin.test.ts`)
- [x] 2.3 Quitar secciones sin API de `admin.html` y `admin.js` — cubre CA-4 (`tests/front-admin.test.ts`)

## 3. Cierre

- [x] 3.1 `npm run verificar` en verde y `npx openspec archive migracion-admin-front --yes`
