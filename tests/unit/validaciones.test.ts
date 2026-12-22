import { describe, expect, it } from 'vitest';
import { esquemaCambiarRol, esquemaHost } from '../../src/graphql/resolvers/admin.resolver';
import { esquemaFiltro } from '../../src/graphql/resolvers/catalogo.resolver';
import {
  esquemaCambiarEstado,
  esquemaFiltroPedidos,
} from '../../src/graphql/resolvers/cola.resolver';
import { esquemaNuevoPedido } from '../../src/graphql/resolvers/pedidos.resolver';
import { esquemaCrearResena } from '../../src/graphql/resolvers/resenas.resolver';
import { esquemaLogin } from '../../src/graphql/resolvers/sesion.resolver';

interface Esquema {
  safeParse(entrada: unknown): {
    success: boolean;
    error?: { issues: { message: string }[] };
  };
}

const item = { productoId: '1', cantidad: 1 };
const items = (n: number) => Array.from({ length: n }, () => item);

const VALIDAS: [string, Esquema, unknown][] = [
  ['login', esquemaLogin, { usuario: 'a', contrasena: 'x'.repeat(200) }],
  ['pedido de 1 ítem', esquemaNuevoPedido, { items: items(1) }],
  ['pedido de 20 ítems', esquemaNuevoPedido, { mesaId: 1, items: items(20) }],
  ['cantidad 20', esquemaNuevoPedido, { items: [{ productoId: '1', cantidad: 20 }] }],
  ['reseña de 500', esquemaCrearResena, { texto: 'a'.repeat(500), puntaje: 5 }],
  ['cambio de estado', esquemaCambiarEstado, { id: '1', estado: 'LISTO' }],
  ['cambio de rol', esquemaCambiarRol, { usuarioId: '1', rol: 'MOZO' }],
  ['host', esquemaHost, { host: 'localhost' }],
  ['filtro de catálogo', esquemaFiltro, { limit: 10, precioMax: 0 }],
  ['filtro de pedidos', esquemaFiltroPedidos, { mesaId: 1, limit: 10 }],
];

const INVALIDAS: [string, Esquema, unknown][] = [
  ['usuario vacío', esquemaLogin, { usuario: ' ', contrasena: 'x' }],
  ['contraseña de 201', esquemaLogin, { usuario: 'a', contrasena: 'x'.repeat(201) }],
  ['0 ítems', esquemaNuevoPedido, { items: [] }],
  ['21 ítems', esquemaNuevoPedido, { items: items(21) }],
  ['cantidad 21', esquemaNuevoPedido, { items: [{ productoId: '1', cantidad: 21 }] }],
  ['mesa 0', esquemaNuevoPedido, { mesaId: 0, items: items(1) }],
  ['mesa como texto', esquemaNuevoPedido, { mesaId: 'cuatro', items: items(1) }],
  ['reseña de 501', esquemaCrearResena, { texto: 'a'.repeat(501), puntaje: 5 }],
  ['puntaje 6', esquemaCrearResena, { texto: 'a', puntaje: 6 }],
  ['id no numérico', esquemaCambiarEstado, { id: 'x', estado: 'LISTO' }],
  ['estado inexistente', esquemaCambiarEstado, { id: '1', estado: 'OTRO' }],
  ['rol inexistente', esquemaCambiarRol, { usuarioId: '1', rol: 'OTRO' }],
  ['host vacío', esquemaHost, { host: '' }],
  ['limit decimal en catálogo', esquemaFiltro, { limit: 1.5 }],
  ['limit decimal en pedidos', esquemaFiltroPedidos, { limit: 1.5 }],
  ['mesa decimal en pedidos', esquemaFiltroPedidos, { mesaId: 1.5 }],
];

// Mensajes por defecto de Zod, que salen en inglés.
const EN_INGLES = /expected|invalid|required|received|must|at least|at most/i;

describe('Esquemas Zod de entrada (unitario)', () => {
  it.each(VALIDAS)('CA-8: acepta %s', (_nombre, esquema, entrada) => {
    expect(esquema.safeParse(entrada).success).toBe(true);
  });

  it.each(INVALIDAS)('CA-8: rechaza %s con mensaje en castellano', (_nombre, esquema, entrada) => {
    const resultado = esquema.safeParse(entrada);

    expect(resultado.success).toBe(false);
    expect(resultado.error?.issues[0].message).not.toMatch(EN_INGLES);
  });
});
