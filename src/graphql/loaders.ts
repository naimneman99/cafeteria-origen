import DataLoader from 'dataloader';
import * as db from '../db';
import { calcularPrecio } from '../catalogo';
import type { Pedido, PedidoItem, Producto } from '../tipos';
import type { ItemPedidoModel, MesaModel, PedidoModel, ProductoModel } from './modelos';

export interface Loaders {
  productoPorId: DataLoader<number, ProductoModel | null>;
  mesaPorNumero: DataLoader<number, MesaModel | null>;
  itemsPorPedidoId: DataLoader<number, ItemPedidoModel[]>;
  pedidosPorMesaNumero: DataLoader<number, PedidoModel[]>;
}

// Stub inicial sin agrupación SQL (genera N+1 consultas hasta que la rama cola-y-dataloader activa el batching real).
export function crearLoaders(): Loaders {
  return {
    productoPorId: new DataLoader<number, ProductoModel | null>(
      async (ids) => {
        const salida: Array<ProductoModel | null> = [];
        for (const id of ids) {
          const { rows } = await db.query<Producto>('SELECT * FROM productos WHERE id = $1', [id]);
          salida.push(rows[0] ? { ...rows[0], precio: calcularPrecio(rows[0]) } : null);
        }
        return salida;
      },
      { batch: false }
    ),
    mesaPorNumero: new DataLoader<number, MesaModel | null>(
      async (numeros) => {
        const salida: Array<MesaModel | null> = [];
        for (const n of numeros) {
          const { rows } = await db.query<MesaModel>('SELECT id, numero FROM mesas WHERE numero = $1', [n]);
          salida.push(rows[0] ?? null);
        }
        return salida;
      },
      { batch: false }
    ),
    itemsPorPedidoId: new DataLoader<number, ItemPedidoModel[]>(
      async (pedidoIds) => {
        const salida: ItemPedidoModel[][] = [];
        for (const pid of pedidoIds) {
          const { rows } = await db.query<Omit<PedidoItem, 'producto_nombre'>>(
            'SELECT id, pedido_id, producto_id, cantidad, precio_unitario FROM pedido_items WHERE pedido_id = $1 ORDER BY id',
            [pid]
          );
          salida.push(
            rows.map((f) => ({
              productoId: f.producto_id,
              cantidad: f.cantidad,
              precioUnitario: Math.round(Number(f.precio_unitario)),
            }))
          );
        }
        return salida;
      },
      { batch: false }
    ),
    pedidosPorMesaNumero: new DataLoader<number, PedidoModel[]>(
      async (numeros) => {
        const salida: PedidoModel[][] = [];
        for (const n of numeros) {
          const { rows } = await db.query<Pedido>('SELECT * FROM pedidos WHERE mesa = $1 ORDER BY id DESC', [String(n)]);
          salida.push(
            rows.map((fila) => ({
              id: fila.id,
              mesaNumero: n,
              estado: fila.estado,
              total: Math.round(Number(fila.total)),
              creadoEn: new Date(String(fila.creado_en)).toISOString(),
            }))
          );
        }
        return salida;
      },
      { batch: false }
    ),
  };
}
