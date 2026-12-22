import fs from 'fs';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  RAIZ_PUBLIC,
  cargarPagina,
  errorGraphQL,
  type PaginaSimulada,
  type RespuestaSimulada,
} from './helpers-dom';

const SCRIPTS_SITIO = ['js/graphql.js', 'js/app.js'];
const SCRIPTS_BARRA = ['js/graphql.js', 'js/barra.js'];

const EXPRESO = {
  id: '5',
  tipo: 'EXPRESO',
  nombre: 'Espresso',
  tamanio: 'Mediano',
  precio: 7360,
  variedad: { nombre: 'Colombia', descripcion: 'Notas a caramelo' },
};

function routerSitio(extra: Record<string, (v: Record<string, unknown>) => RespuestaSimulada> = {}) {
  return (operacion: string, variables: Record<string, unknown>): RespuestaSimulada => {
    if (extra[operacion]) return extra[operacion](variables);
    if (operacion === 'ListarProductosMenu') return { data: { productos: [EXPRESO] } };
    if (operacion === 'ListarResenasPublicas') return { data: { resenas: [] } };
    if (operacion === 'SesionSitio') return { data: { yo: null } };
    return errorGraphQL(`Operación no simulada: ${operacion}`, 'BAD_USER_INPUT');
  };
}

function enviarFormulario(pagina: PaginaSimulada, selector: string): void {
  const form = pagina.document.querySelector(selector);
  if (!form) throw new Error(`No existe ${selector}`);
  form.dispatchEvent(new pagina.window.Event('submit', { bubbles: true, cancelable: true }));
}

function escribir(pagina: PaginaSimulada, selector: string, valor: string): void {
  const campo = pagina.document.querySelector(selector) as unknown as { value: string } | null;
  if (!campo) throw new Error(`No existe ${selector}`);
  campo.value = valor;
}

function clic(pagina: PaginaSimulada, selector: string): void {
  const boton = pagina.document.querySelector(selector) as unknown as { click: () => void } | null;
  if (!boton) throw new Error(`No existe ${selector}`);
  boton.click();
}

function oculto(pagina: PaginaSimulada, selector: string): boolean {
  const nodo = pagina.document.querySelector(selector) as unknown as { hidden: boolean } | null;
  if (!nodo) throw new Error(`No existe ${selector}`);
  return nodo.hidden;
}

describe('Sitio público y pantalla de la barra sobre GraphQL', () => {
  let pagina: PaginaSimulada | null = null;
  afterEach(async () => {
    await pagina?.cerrar();
    pagina = null;
  });

  it('CA-1: app.js y barra.js no invocan fetch() ni usan innerHTML', () => {
    for (const archivo of ['app.js', 'barra.js']) {
      const codigo = fs.readFileSync(path.join(RAIZ_PUBLIC, 'js', archivo), 'utf8');
      expect(codigo, archivo).not.toMatch(/\bfetch\s*\(/);
      expect(codigo, archivo).not.toMatch(/\binnerHTML\b/);
    }
  });

  it('CA-2: el menú envía ListarProductosMenu sin gramosCafe y con el texto buscado solo en variables', async () => {
    pagina = await cargarPagina('index.html', SCRIPTS_SITIO, routerSitio());
    escribir(pagina, '#filtro-busqueda', 'Colombia');
    pagina.document.querySelector('#filtro-busqueda')?.dispatchEvent(new pagina.window.Event('input', { bubbles: true }));
    await pagina.esperar(400);

    const consultas = pagina.de('ListarProductosMenu');
    expect(consultas.length).toBeGreaterThanOrEqual(2);
    const ultima = consultas[consultas.length - 1];
    expect(ultima.query).not.toMatch(/gramosCafe/);
    expect(ultima.query).not.toMatch(/Colombia/);
    expect(ultima.variables).toEqual({ filtro: { texto: 'Colombia' } });
  });

  it('CA-3: si la API rechaza CrearPedido el carrito se conserva y se muestra el mensaje', async () => {
    pagina = await cargarPagina(
      'index.html',
      SCRIPTS_SITIO,
      routerSitio({ CrearPedido: () => errorGraphQL('La mesa 999 no existe', 'BAD_USER_INPUT') })
    );
    clic(pagina, '#productos-grid .btn-agregar');
    escribir(pagina, '#pedido-mesa', '999');
    enviarFormulario(pagina, '#form-pedido');
    await pagina.esperar();

    expect(pagina.de('CrearPedido')).toHaveLength(1);
    expect(pagina.document.querySelectorAll('#carrito .cart-item')).toHaveLength(1);
    expect(pagina.document.querySelector('#pedido-feedback')?.textContent).toContain('La mesa 999 no existe');
  });

  it('CA-4: con la mesa vacía el pedido viaja con mesaId null y el formulario no pide nombre', async () => {
    pagina = await cargarPagina(
      'index.html',
      SCRIPTS_SITIO,
      routerSitio({
        CrearPedido: () => ({ data: { crearPedido: { id: '31', estado: 'PENDIENTE', total: 7360, mesa: null } } }),
      })
    );
    expect(pagina.document.querySelector('#pedido-mesa')?.hasAttribute('required')).toBe(false);
    expect(pagina.document.querySelector('#pedido-cliente')).toBeNull();

    clic(pagina, '#productos-grid .btn-agregar');
    enviarFormulario(pagina, '#form-pedido');
    await pagina.esperar();

    expect(pagina.de('CrearPedido')[0]?.variables).toEqual({
      input: { mesaId: null, items: [{ productoId: '5', cantidad: 1 }] },
    });
    expect(pagina.document.querySelector('#pedido-feedback')?.textContent).toContain('la barra');
    expect(pagina.document.querySelectorAll('#carrito .cart-item')).toHaveLength(0);
  });

  it('CA-5: sin sesión se ve el login; tras LoginSitio aparece el formulario de reseña sin autor y hasta 500 caracteres', async () => {
    pagina = await cargarPagina(
      'index.html',
      SCRIPTS_SITIO,
      routerSitio({ LoginSitio: () => ({ data: { login: { id: '5', usuario: 'cliente', rol: 'CLIENTE' } } }) })
    );
    expect(pagina.de('SesionSitio')).toHaveLength(1);
    expect(oculto(pagina, '#form-resena')).toBe(true);
    expect(oculto(pagina, '#form-sitio-login')).toBe(false);

    escribir(pagina, '#sitio-login-usuario', 'cliente');
    escribir(pagina, '#sitio-login-password', 'secreta');
    enviarFormulario(pagina, '#form-sitio-login');
    await pagina.esperar();

    expect(pagina.de('LoginSitio')[0]?.variables).toEqual({ usuario: 'cliente', contrasena: 'secreta' });
    expect(pagina.de('LoginSitio')[0]?.query).not.toMatch(/secreta/);
    expect(oculto(pagina, '#form-resena')).toBe(false);
    expect(oculto(pagina, '#form-sitio-login')).toBe(true);
    expect(pagina.document.querySelector('#resena-usuario')?.textContent).toContain('cliente');
    expect(pagina.document.querySelector('#resena-autor')).toBeNull();
    const texto = pagina.document.querySelector('#resena-texto');
    expect(texto?.getAttribute('maxlength')).toBe('500');
    expect(texto?.getAttribute('minlength')).toBe('1');
  });

  it('CA-6: la barra trae PENDIENTE y EN_PREPARACION en una sola consulta y refresca cada 10 segundos', async () => {
    pagina = await cargarPagina('barra.html', SCRIPTS_BARRA, (operacion) => {
      if (operacion === 'SesionBarra') return { data: { yo: { id: '3', usuario: 'barista', rol: 'BARISTA' } } };
      if (operacion === 'ObtenerColaBarra') return { data: { pendientes: [], enPreparacion: [] } };
      return errorGraphQL('no simulada', 'BAD_USER_INPUT');
    });
    expect(pagina.de('ObtenerColaBarra')).toHaveLength(1);
    const consulta = pagina.de('ObtenerColaBarra')[0].query;
    expect(consulta).toMatch(/pendientes:\s*pedidos\(estado:\s*PENDIENTE\)/);
    expect(consulta).toMatch(/enPreparacion:\s*pedidos\(estado:\s*EN_PREPARACION\)/);
    expect(consulta).toMatch(/items\s*\{/);
    expect(consulta).toMatch(/mesa\s*\{\s*numero/);

    const refresco = pagina.intervalos.find((i) => i.ms === 10000);
    expect(refresco).toBeDefined();
    refresco?.callback();
    refresco?.callback();
    await pagina.esperar();
    expect(pagina.de('ObtenerColaBarra')).toHaveLength(3);
  });

  it('CA-7: el botón de un pedido PENDIENTE envía AvanzarEstadoBarra con EN_PREPARACION en variables', async () => {
    const pedido = {
      id: '7',
      estado: 'PENDIENTE',
      total: 7360,
      creadoEn: '2026-12-20T10:00:00.000Z',
      mesa: { numero: 4 },
      items: [{ cantidad: 1, subtotal: 7360, producto: { nombre: 'Espresso', tamanio: 'Mediano' } }],
    };
    pagina = await cargarPagina('barra.html', SCRIPTS_BARRA, (operacion) => {
      if (operacion === 'SesionBarra') return { data: { yo: { id: '3', usuario: 'barista', rol: 'BARISTA' } } };
      if (operacion === 'ObtenerColaBarra') return { data: { pendientes: [pedido], enPreparacion: [] } };
      if (operacion === 'AvanzarEstadoBarra') return { data: { cambiarEstadoPedido: { id: '7', estado: 'EN_PREPARACION' } } };
      return errorGraphQL('no simulada', 'BAD_USER_INPUT');
    });
    expect(pagina.document.querySelector('#cola-pendientes')?.textContent).toContain('Mesa 4');
    clic(pagina, '#cola-pendientes [data-estado="EN_PREPARACION"]');
    await pagina.esperar();

    expect(pagina.de('AvanzarEstadoBarra')[0]?.variables).toEqual({ id: '7', estado: 'EN_PREPARACION' });
  });
});
