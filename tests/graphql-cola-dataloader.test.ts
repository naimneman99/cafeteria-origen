import { beforeAll, describe, expect, it } from 'vitest';
import * as catalogoService from '../src/services/catalogo.service';
import * as pedidosService from '../src/services/pedidos.service';
import {
  contextoPorRol,
  db,
  ejecutarOperacionTest,
  prepararSemillaTest,
} from './graphql-helpers';

describe('Cola de barra, transiciones de estado y DataLoader sin N+1 (Funcionalidades 6 y 10)', () => {
  let idExpreso = 0;
  let idMuffin = 0;

  beforeAll(async () => {
    await prepararSemillaTest();
    const productos = await catalogoService.listar();
    idExpreso = productos.find((p) => p.nombre === 'Espresso Mediano Colombia')!.id;
    idMuffin = productos.find((p) => p.nombre === 'Muffin de chocolate')!.id;
  });

  it('CA-1: pedidos(estado) exige personal (BARISTA, MOZO o ADMIN) y rechaza anónimo/CLIENTE', async () => {
    const query = 'query Cola($e: EstadoPedido) { pedidos(estado: $e) { id estado } }';

    const anon = await ejecutarOperacionTest(query, { e: 'PENDIENTE' }, contextoPorRol(null));
    expect(anon.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');

    const cli = await ejecutarOperacionTest(query, { e: 'PENDIENTE' }, contextoPorRol('cliente'));
    expect(cli.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');

    const barista = await ejecutarOperacionTest(query, { e: 'PENDIENTE' }, contextoPorRol('barista'));
    expect(barista.errors).toBeUndefined();
  });

  it('CA-2: cambiarEstadoPedido respeta PENDIENTE -> EN_PREPARACION -> LISTO -> ENTREGADO y CANCELADO solo desde PENDIENTE', async () => {
    const creado = await pedidosService.crearPedidoGraphQL({
      mesaId: 5,
      items: [{ productoId: idExpreso, cantidad: 1 }],
    });
    const id = String(creado.id);
    const ctxBarista = contextoPorRol('barista');

    // Salto inválido PENDIENTE -> LISTO
    const saltoInvalido = await ejecutarOperacionTest(
      'mutation Salto($id: ID!, $e: EstadoPedido!) { cambiarEstadoPedido(id: $id, estado: $e) { id } }',
      { id, e: 'LISTO' },
      ctxBarista
    );
    expect(saltoInvalido.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');

    // Avance válido PENDIENTE -> EN_PREPARACION
    const prep = await ejecutarOperacionTest<{ cambiarEstadoPedido: { estado: string } }>(
      'mutation APrep($id: ID!, $e: EstadoPedido!) { cambiarEstadoPedido(id: $id, estado: $e) { estado } }',
      { id, e: 'EN_PREPARACION' },
      ctxBarista
    );
    expect(prep.data?.cambiarEstadoPedido.estado).toBe('EN_PREPARACION');

    // Cancelación inválida desde EN_PREPARACION
    const cancelarTarde = await ejecutarOperacionTest(
      'mutation CancelarTarde($id: ID!, $e: EstadoPedido!) { cambiarEstadoPedido(id: $id, estado: $e) { id } }',
      { id, e: 'CANCELADO' },
      ctxBarista
    );
    expect(cancelarTarde.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');

    // Avance válido a LISTO y luego ENTREGADO
    const listo = await ejecutarOperacionTest<{ cambiarEstadoPedido: { estado: string } }>(
      'mutation AListo($id: ID!, $e: EstadoPedido!) { cambiarEstadoPedido(id: $id, estado: $e) { estado } }',
      { id, e: 'LISTO' },
      ctxBarista
    );
    expect(listo.data?.cambiarEstadoPedido.estado).toBe('LISTO');

    const entregado = await ejecutarOperacionTest<{ cambiarEstadoPedido: { estado: string } }>(
      'mutation AEntregado($id: ID!, $e: EstadoPedido!) { cambiarEstadoPedido(id: $id, estado: $e) { estado } }',
      { id, e: 'ENTREGADO' },
      ctxBarista
    );
    expect(entregado.data?.cambiarEstadoPedido.estado).toBe('ENTREGADO');
  });

  it('CA-3: consulta de 20 pedidos con sus ítems, productos y mesas se resuelve sin N+1 (<= 4 consultas SQL)', async () => {
    await prepararSemillaTest();

    for (let i = 0; i < 20; i += 1) {
      const mesaId = (i % 10) + 1;
      await pedidosService.crearPedidoGraphQL({
        mesaId,
        items: [
          { productoId: idExpreso, cantidad: 1 },
          { productoId: idMuffin, cantidad: 2 },
        ],
      });
    }

    db.reiniciarContadorConsultasSql();

    const { data, errors } = await ejecutarOperacionTest<{
      pedidos: Array<{
        id: string;
        mesa: { numero: number } | null;
        items: Array<{ cantidad: number; subtotal: number; producto: { nombre: string; precio: number } }>;
      }>;
    }>(
      `
      query VeintePedidosSinNMasUno {
        pedidos(limit: 20) {
          id
          mesa { id numero }
          items {
            cantidad
            subtotal
            producto { id nombre precio }
          }
        }
      }
    `,
      {},
      contextoPorRol('barista')
    );

    const consultasEjecutadas = db.obtenerContadorConsultasSql();

    expect(errors).toBeUndefined();
    expect(data?.pedidos).toHaveLength(20);
    expect(data?.pedidos[0]?.items).toHaveLength(2);
    // 1 query pedidos + 1 batch mesas + 1 batch pedido_items + 1 batch productos = 4 consultas SQL (nunca 20+)
    expect(consultasEjecutadas).toBeLessThanOrEqual(4);
  });
});
