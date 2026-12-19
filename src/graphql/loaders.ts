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

function marcadoresPosicionales(cantidad: number, offset = 0): string[] {
  return Array.from({ length: cantidad }, (_, i) => `$${offset + i + 1}`);
}

function mapearPedidoFila(fila: Pedido): PedidoModel {
  const numMesa = fila.mesa !== null && fila.mesa !== '' ? Number(fila.mesa) : null;
  return {
    id: fila.id,
    mesaNumero: numMesa !== null && Number.isInteger(numMesa) ? numMesa : null,
    estado: fila.estado,
    total: Math.round(Number(fila.total)),
    creadoEn:
      fila.creado_en instanceof Date
        ? fila.creado_en.toISOString()
        : new Date(String(fila.creado_en)).toISOString(),
  };
}

/**
 * Crea los DataLoaders por petición HTTP para resolver relaciones sin N+1.
 * Cada loader agrupa todas las claves solicitadas en el mismo tick en una única
 * consulta SQL parametrizada con marcadores posicionales ($1, $2, ...).
 */
export function crearLoaders(): Loaders {
  const productoPorId = new DataLoader<number, ProductoModel | null>(async (ids) => {
    const unicos = Array.from(new Set(ids));
    if (unicos.length === 0) return [];
    const marcadores = marcadoresPosicionales(unicos.length);
    const { rows } = await db.query<Producto>(
      `SELECT * FROM productos WHERE id IN (${marcadores.join(', ')})`,
      unicos
    );
    const mapa = new Map<number, ProductoModel>();
    for (const p of rows) {
      mapa.set(p.id, { ...p, precio: calcularPrecio(p) });
    }
    return ids.map((id) => mapa.get(id) ?? null);
  });

  const mesaPorNumero = new DataLoader<number, MesaModel | null>(async (numeros) => {
    const unicos = Array.from(new Set(numeros));
    if (unicos.length === 0) return [];
    const marcadores = marcadoresPosicionales(unicos.length);
    const { rows } = await db.query<MesaModel>(
      `SELECT id, numero FROM mesas WHERE numero IN (${marcadores.join(', ')})`,
      unicos
    );
    const mapa = new Map<number, MesaModel>();
    for (const m of rows) {
      mapa.set(m.numero, { id: m.id, numero: m.numero });
    }
    return numeros.map((num) => mapa.get(num) ?? null);
  });

  const itemsPorPedidoId = new DataLoader<number, ItemPedidoModel[]>(async (pedidoIds) => {
    const unicos = Array.from(new Set(pedidoIds));
    if (unicos.length === 0) return [];
    const marcadores = marcadoresPosicionales(unicos.length);
    const { rows } = await db.query<Omit<PedidoItem, 'producto_nombre'>>(
      `SELECT id, pedido_id, producto_id, cantidad, precio_unitario FROM pedido_items WHERE pedido_id IN (${marcadores.join(', ')}) ORDER BY id`,
      unicos
    );
    const agrupados = new Map<number, ItemPedidoModel[]>();
    for (const id of unicos) {
      agrupados.set(id, []);
    }
    for (const fila of rows) {
      const lista = agrupados.get(fila.pedido_id);
      if (lista) {
        lista.push({
          productoId: fila.producto_id,
          cantidad: fila.cantidad,
          precioUnitario: Math.round(Number(fila.precio_unitario)),
        });
      }
    }
    return pedidoIds.map((id) => agrupados.get(id) ?? []);
  });

  const pedidosPorMesaNumero = new DataLoader<number, PedidoModel[]>(async (numeros) => {
    const textos = Array.from(new Set(numeros.map((n) => String(n))));
    if (textos.length === 0) return [];
    const marcadores = marcadoresPosicionales(textos.length);
    const { rows } = await db.query<Pedido>(
      `SELECT * FROM pedidos WHERE mesa IN (${marcadores.join(', ')}) ORDER BY id DESC`,
      textos
    );
    const agrupados = new Map<string, PedidoModel[]>();
    for (const t of textos) {
      agrupados.set(t, []);
    }
    for (const fila of rows) {
      if (fila.mesa) {
        const lista = agrupados.get(fila.mesa);
        if (lista) lista.push(mapearPedidoFila(fila));
      }
    }
    return numeros.map((n) => agrupados.get(String(n)) ?? []);
  });

  return {
    productoPorId,
    mesaPorNumero,
    itemsPorPedidoId,
    pedidosPorMesaNumero,
  };
}
