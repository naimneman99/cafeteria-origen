import * as pedidosService from '../../services/pedidos.service';
import { errorNoEncontrado } from '../errores';
import {
  EstadoPedido,
  type ItemPedidoResolvers,
  type MutationResolvers,
  type PedidoResolvers,
  type QueryResolvers,
} from '../generated/types';

export const pedidosQueryResolvers: Pick<QueryResolvers, 'pedido'> = {
  pedido: async (_parent, args) => {
    const id = Number(args.id);
    if (!Number.isInteger(id) || id <= 0) return null;
    const fila = await pedidosService.obtenerPedidoPorId(id);
    if (!fila) return null;
    return {
      id: fila.id,
      mesaNumero: fila.mesa ? Number(fila.mesa) : null,
      estado: fila.estado,
      total: 0,
      creadoEn: new Date(String(fila.creado_en)).toISOString(),
    };
  },
};

export const pedidosMutationResolvers: Pick<MutationResolvers, 'crearPedido'> = {
  crearPedido: async () => {
    throw errorNoEncontrado('crearPedido pendiente de implementar.');
  },
};

export const pedidoTypeResolvers: PedidoResolvers = {
  id: (parent) => String(parent.id),
  mesa: async (parent, _args, ctx) =>
    parent.mesaNumero !== null ? ctx.loaders.mesaPorNumero.load(parent.mesaNumero) : null,
  estado: () => EstadoPedido.Pendiente,
  items: async (parent, _args, ctx) => ctx.loaders.itemsPorPedidoId.load(parent.id),
  total: (parent) => parent.total,
  creadoEn: (parent) => parent.creadoEn,
};

export const itemPedidoTypeResolvers: ItemPedidoResolvers = {
  producto: async (parent, _args, ctx) => {
    const p = await ctx.loaders.productoPorId.load(parent.productoId);
    if (!p) throw errorNoEncontrado('Producto no encontrado.');
    return p;
  },
  cantidad: (parent) => parent.cantidad,
  subtotal: (parent) => Math.round(parent.precioUnitario * parent.cantidad),
};
