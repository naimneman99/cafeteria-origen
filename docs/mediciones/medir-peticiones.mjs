// Cuenta las peticiones Fetch/XHR de cada pantalla y guarda captura + lista en docs/mediciones/.
//
// Uso (con la app ya levantada y los usuarios sembrados):
//   BASE_URL=http://localhost:3000 API=rest ADMIN_USUARIO=admin ADMIN_CONTRASENA=... \
//     node docs/mediciones/medir-peticiones.mjs panel menu pedido
//
// API es "rest" (master, TP4) o "graphql" (develop, TP final) y solo se usa para nombrar los archivos.
// Escenarios: panel (admin.html después del login), menu (index.html), pedido (enviar un pedido),
// barra (barra.html después del login; usa BARRA_USUARIO y BARRA_CONTRASENA).
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000';
const API = process.env.API ?? 'rest';
const SALIDA = process.env.SALIDA ?? path.dirname(fileURLToPath(import.meta.url));
const ESPERA_FINAL_MS = 1500;

function requerida(nombre) {
  const valor = process.env[nombre];
  if (!valor) throw new Error(`Falta la variable de entorno ${nombre}.`);
  return valor;
}

async function nombreOperacion(req) {
  const cuerpo = req.postData();
  if (!cuerpo) return null;
  try {
    const json = JSON.parse(cuerpo);
    const lista = Array.isArray(json) ? json : [json];
    return lista
      .map((op) => op.operationName ?? /(?:query|mutation)\s+(\w+)/.exec(op.query ?? '')?.[1] ?? '(anónima)')
      .join(', ');
  } catch {
    return null;
  }
}

/** Registra las peticiones fetch/xhr desde que se llama a `empezar()`. */
function registrar(page) {
  const peticiones = [];
  let activo = false;
  page.on('requestfinished', async (req) => {
    if (!activo || !['fetch', 'xhr'].includes(req.resourceType())) return;
    const res = await req.response();
    const url = new URL(req.url());
    peticiones.push({
      metodo: req.method(),
      ruta: url.pathname + url.search,
      estado: res?.status() ?? null,
      operacion: url.pathname === '/graphql' ? await nombreOperacion(req) : null,
    });
  });
  return {
    empezar: () => {
      activo = true;
    },
    peticiones,
  };
}

const ESCENARIOS = {
  async panel(page, reg) {
    await page.goto(`${BASE_URL}/admin.html`, { waitUntil: 'networkidle' });
    await page.fill('#login-usuario', requerida('ADMIN_USUARIO'));
    await page.fill('#login-password', requerida('ADMIN_CONTRASENA'));
    reg.empezar();
    await page.click('#form-login button[type="submit"]');
    await page.waitForLoadState('networkidle');
  },
  async menu(page, reg) {
    reg.empezar();
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
  },
  async pedido(page, reg) {
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await page.locator('.btn-agregar').first().click();
    await page.fill('#pedido-mesa', process.env.MESA ?? '4');
    const cliente = page.locator('#pedido-cliente');
    if (await cliente.count()) await cliente.fill('Medición');
    reg.empezar();
    await page.click('#form-pedido button[type="submit"]');
    await page.waitForLoadState('networkidle');
  },
  async barra(page, reg) {
    await page.goto(`${BASE_URL}/barra.html`, { waitUntil: 'networkidle' });
    await page.fill('#barra-login-usuario', requerida('BARRA_USUARIO'));
    await page.fill('#barra-login-password', requerida('BARRA_CONTRASENA'));
    reg.empezar();
    await page.click('#form-barra-login button[type="submit"]');
    await page.waitForLoadState('networkidle');
  },
};

const pedidos = process.argv.slice(2);
if (pedidos.length === 0 || pedidos.some((e) => !(e in ESCENARIOS))) {
  console.error(`Escenarios válidos: ${Object.keys(ESCENARIOS).join(', ')}`);
  process.exit(1);
}

await mkdir(SALIDA, { recursive: true });
const navegador = await chromium.launch();
try {
  for (const escenario of pedidos) {
    const contexto = await navegador.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await contexto.newPage();
    const reg = registrar(page);
    await ESCENARIOS[escenario](page, reg);
    await page.waitForTimeout(ESPERA_FINAL_MS);
    const base = path.join(SALIDA, `${escenario}-${API}`);
    await page.screenshot({ path: `${base}.png`, fullPage: true });
    const informe = {
      escenario,
      api: API,
      fecha: new Date().toISOString(),
      cantidad: reg.peticiones.length,
      peticiones: reg.peticiones,
    };
    await writeFile(`${base}.json`, JSON.stringify(informe, null, 2) + '\n');
    console.log(`${escenario} (${API}): ${reg.peticiones.length} peticiones`);
    for (const p of reg.peticiones) {
      console.log(`  ${p.metodo} ${p.ruta} ${p.estado}${p.operacion ? ` ${p.operacion}` : ''}`);
    }
    await contexto.close();
  }
} finally {
  await navegador.close();
}
