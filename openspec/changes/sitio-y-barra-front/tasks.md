# Tasks

## 1. Tests en rojo (commit `test`)

- [ ] 1.1 CA-1 → `tests/front-sitio-barra.test.ts`: análisis estático de ambos archivos
- [ ] 1.2 CA-2 → `tests/front-sitio-barra.test.ts`: inspecciona el body enviado
- [ ] 1.3 CA-3 → `tests/front-sitio-barra.test.ts`: fetch simulado que rechaza el pedido
- [ ] 1.4 CA-4 → `tests/front-sitio-barra.test.ts`: variables enviadas y atributos del formulario
- [ ] 1.5 CA-5 → `tests/front-sitio-barra.test.ts`: flujo anónimo → login
- [ ] 1.6 CA-6 → `tests/front-sitio-barra.test.ts`: intervalo de 10 s capturado y disparado a mano
- [ ] 1.7 CA-7 → `tests/front-sitio-barra.test.ts`: click en el botón del pedido

## 2. Implementación (commit `feat`)

- [ ] 2.1 Operaciones con nombre y feedback con textContent en `app.js` — cubre CA-1, CA-2 (`tests/front-sitio-barra.test.ts`)
- [ ] 2.2 Carrito conservado y mesa opcional en `app.js` e `index.html` — cubre CA-3, CA-4 (`tests/front-sitio-barra.test.ts`)
- [ ] 2.3 Login del sitio y formulario de reseña en `index.html` y `app.js` — cubre CA-5 (`tests/front-sitio-barra.test.ts`)
- [ ] 2.4 `barra.html` y `barra.js` con polling y botones — cubre CA-6, CA-7 (`tests/front-sitio-barra.test.ts`)

## 3. Cierre

- [ ] 3.1 `npm run verificar` en verde y `npx openspec archive sitio-y-barra-front --yes`
