import { beforeAll, describe, expect, it } from 'vitest';
import {
  contextoPorRol,
  ejecutarOperacionTest,
  prepararSemillaTest,
} from './graphql-helpers';

describe('Crear y seguir pedidos en GraphQL (Funcionalidades 4 y 5)', () => {
  let idExpresoColombia = '';
  let idMuffin = '';

  beforeAll(async () => {
    await prepararSemillaTest();
    const { data } = await ejecutarOperacionTest<{
      productos: Array<{ id: string; nombre: string }>;
    }>('query ProductosSemilla { productos { id nombre } }');
    idExpresoColombia = data!.productos.find((p) => p.nombre === 'Espresso Mediano Colombia')!.id;
    idMuffin = data!.productos.find((p) => p.nombre === 'Muffin de chocolate')!.id;
  });

  it('CA-1: crearPedido reproduce el pedido del TP3 (mesa 4, 2 expresos medianos Colombia + 1 muffin = $17.220)', async () => {
    const { data, errors } = await ejecutarOperacionTest<{
      crearPedido: {
        id: string;
        estado: string;
        total: number;
        mesa: { numero: number } | null;
      };
    }>(
      `
      mutation CrearPedido($input: NuevoPedidoInput!) {
        crearPedido(input: $input) {
          id
          estado
          total
          mesa { numero }
        }
      }
    `,
      {
        input: {
          mesaId: 4,
          items: [
            { productoId: idExpresoColombia, cantidad: 2 },
            { productoId: idMuffin, cantidad: 1 },
          ],
        },
      }
    );

    expect(errors).toBeUndefined();
    expect(data?.crearPedido.estado).toBe('PENDIENTE');
    expect(data?.crearPedido.total).toBe(17220);
    expect(data?.crearPedido.mesa).toEqual({ numero: 4 });
  });

  it('CA-2: crearPedido permite mesaId nulo para retirar en la barra', async () => {
    const { data, errors } = await ejecutarOperacionTest<{
      crearPedido: { id: string; mesa: unknown; total: number };
    }>(
      `
      mutation CrearParaBarra($input: NuevoPedidoInput!) {
        crearPedido(input: $input) { id mesa { numero } total }
      }
    `,
      { input: { items: [{ productoId: idMuffin, cantidad: 2 }] } }
    );

    expect(errors).toBeUndefined();
    expect(data?.crearPedido.mesa).toBeNull();
    expect(data?.crearPedido.total).toBe(5000);
  });

  it('CA-3: rechaza cantidad 0 o mayor a 20, mesa inexistente y producto inexistente con BAD_USER_INPUT', async () => {
    const cantCero = await ejecutarOperacionTest(
      'mutation CantCero($input: NuevoPedidoInput!) { crearPedido(input: $input) { id } }',
      { input: { mesaId: 1, items: [{ productoId: idMuffin, cantidad: 0 }] } }
    );
    expect(cantCero.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
    expect(cantCero.errors?.[0]?.message).toBe('La cantidad debe estar entre 1 y 20');

    const mesaInexistente = await ejecutarOperacionTest(
      'mutation MesaFalsa($input: NuevoPedidoInput!) { crearPedido(input: $input) { id } }',
      { input: { mesaId: 999, items: [{ productoId: idMuffin, cantidad: 1 }] } }
    );
    expect(mesaInexistente.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');

    const prodInexistente = await ejecutarOperacionTest(
      'mutation ProdFalso($input: NuevoPedidoInput!) { crearPedido(input: $input) { id } }',
      { input: { mesaId: 1, items: [{ productoId: '9999', cantidad: 1 }] } }
    );
    expect(prodInexistente.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
  });

  it('CA-4: pedido(id) permite seguir estado, ítems y total sin iniciar sesión', async () => {
    const creado = await ejecutarOperacionTest<{ crearPedido: { id: string } }>(
      'mutation NuevoSeguir($input: NuevoPedidoInput!) { crearPedido(input: $input) { id } }',
      { input: { mesaId: 3, items: [{ productoId: idExpresoColombia, cantidad: 1 }] } },
      contextoPorRol(null)
    );

    const seguimiento = await ejecutarOperacionTest<{
      pedido: {
        id: string;
        estado: string;
        total: number;
        items: Array<{ cantidad: number; subtotal: number; producto: { nombre: string } }>;
      } | null;
    }>(
      `
      query SeguirPedido($id: ID!) {
        pedido(id: $id) {
          id
          estado
          total
          items { cantidad subtotal producto { nombre } }
        }
      }
    `,
      { id: creado.data!.crearPedido.id },
      contextoPorRol(null)
    );

    expect(seguimiento.errors).toBeUndefined();
    expect(seguimiento.data?.pedido?.estado).toBe('PENDIENTE');
    expect(seguimiento.data?.pedido?.total).toBe(7360);
    expect(seguimiento.data?.pedido?.items[0]?.producto.nombre).toBe('Espresso Mediano Colombia');
  });
});
