/**
 * Helpers para probar el front real (HTML + JS de src/public) con happy-dom.
 * Se carga la página, se reemplaza fetch por un router de operaciones GraphQL
 * y se registra cada petición para verificar qué envía el front.
 */
import fs from 'fs';
import path from 'path';
import { Window } from 'happy-dom';

export const RAIZ_PUBLIC = path.join(__dirname, '..', 'src', 'public');

export interface ErrorGraphQLSimulado {
  message: string;
  extensions?: { code: string };
}

export interface RespuestaSimulada {
  data?: Record<string, unknown> | null;
  errors?: ErrorGraphQLSimulado[];
  status?: number;
}

export interface PeticionRegistrada {
  operacion: string;
  query: string;
  variables: Record<string, unknown>;
}

export type RouterGraphQL = (operacion: string, variables: Record<string, unknown>) => RespuestaSimulada;

export interface Intervalo {
  callback: () => void;
  ms: number;
}

export interface PaginaSimulada {
  window: Window;
  document: Window['document'];
  peticiones: PeticionRegistrada[];
  intervalos: Intervalo[];
  de(operacion: string): PeticionRegistrada[];
  esperar(ms?: number): Promise<void>;
  cerrar(): Promise<void>;
}

interface InitFetch {
  body?: string;
}

function nombreOperacion(query: string): string {
  const m = query.match(/^\s*(?:query|mutation)\s+(\w+)/);
  return m ? m[1] : '(anónima)';
}

function leer(relativo: string): string {
  return fs.readFileSync(path.join(RAIZ_PUBLIC, relativo), 'utf8');
}

/**
 * Carga `pagina` (p. ej. 'index.html') sin sus <script>, instala el fetch simulado
 * y ejecuta los scripts indicados en orden, como lo haría el navegador.
 */
export async function cargarPagina(
  pagina: string,
  scripts: string[],
  router: RouterGraphQL
): Promise<PaginaSimulada> {
  const window = new Window({ url: 'http://localhost/' + pagina });
  const html = leer(pagina).replace(/<script\b[^>]*\bsrc=[^>]*><\/script>/g, '');
  window.document.write(html);

  const peticiones: PeticionRegistrada[] = [];
  const intervalos: Intervalo[] = [];

  const fetchSimulado = async (_url: string, init?: InitFetch) => {
    const cuerpo = JSON.parse(init?.body ?? '{}') as { query?: string; variables?: Record<string, unknown> };
    const query = cuerpo.query ?? '';
    const variables = cuerpo.variables ?? {};
    const operacion = nombreOperacion(query);
    peticiones.push({ operacion, query, variables });
    const respuesta = router(operacion, variables);
    return {
      ok: (respuesta.status ?? 200) < 400,
      status: respuesta.status ?? 200,
      json: async () => ({ data: respuesta.data ?? null, errors: respuesta.errors }),
    };
  };

  const global = window as unknown as Record<string, unknown>;
  global.fetch = fetchSimulado;
  global.setInterval = (callback: () => void, ms: number) => {
    intervalos.push({ callback, ms });
    return intervalos.length;
  };
  global.clearInterval = () => undefined;

  for (const script of scripts) {
    window.eval(leer(script));
  }

  const esperar = (ms = 30) => new Promise<void>((resolver) => setTimeout(resolver, ms));
  await esperar();

  return {
    window,
    document: window.document,
    peticiones,
    intervalos,
    de: (operacion) => peticiones.filter((p) => p.operacion === operacion),
    esperar,
    cerrar: () => window.happyDOM.close(),
  };
}

export function errorGraphQL(message: string, code: string): RespuestaSimulada {
  return { data: null, errors: [{ message, extensions: { code } }] };
}
