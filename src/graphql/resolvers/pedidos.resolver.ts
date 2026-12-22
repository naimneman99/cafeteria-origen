import { z } from 'zod';
import * as pedidosService from '../../services/pedidos.service';
import type { Pedido } from '../../tipos';
import { ErrorValidacion } from '../../validacion';
import {
  errorEntradaInvalida,
  errorNoEncontrado,
  validarConZod,
} from '../errores';
import {
  EstadoPedido,
  type ItemPedidoResolvers,
  type MutationResolvers,
  type PedidoResolvers,
  type QueryResolvers,
} from '../generated/types';
import type { PedidoModel } from '../modelos';

const esquemaIdPositivo = z
  .string()
  .regex(/^\d{1,9}$/, 'El identificador debe ser un número entero positivo.')
  .transform((v) => Number(v))
  .refine((n) => n >= 1 && n <= 2_147_483_647, 'El identificador está fuera de rango.');

const esquemaItemInput = z.object({
  productoId: esquemaIdPositivo,
  cantidad: z
    .number({ required_error: 'La cantidad es obligatoria.' })
    .int('La cantidad debe ser un número entero.')
    .min(1, 'La cantidad debe estar entre 1 y 20')
    .max(20, 'La cantidad debe estar entre 1 y 20'),
});

export const esquemaNuevoPedido = z.object({
  mesaId: z
    .number({ invalid_type_error: 'El número de mesa debe ser un número.' })
    .int('El número de mesa debe ser entero.')
    .min(1, 'El número de mesa debe ser positivo.')
    .nullable()
    .optional(),
  items: z
    .array(esquemaItemInput)
    .min(1, 'El pedido debe incluir entre 1 y 20 ítems.')
    .max(20, 'El pedido debe incluir entre 1 y 20 ítems.'),
});

function mapearPedido(fila: Pedido): PedidoModel {
  const numMesa = fila.mesa !== null && fila.mesa !== '' ? Number(fila.mesa) : null;
  return {
    id: fila.id,
    mesaNumero: numMesa !== null && Number.isInteger(numMesa) ? numMesa : null,
    estado: pedidosService.normalizarEstadoGraphQL(fila.estado),
    total: Math.round(Number(fila.total)),
    creadoEn:
      fila.creado_en instanceof Date
        ? fila.creado_en.toISOString()
        : new Date(String(fila.creado_en)).toISOString(),
  };
}

function aEstadoEnum(estadoTexto: string): EstadoPedido {
  switch (pedidosService.normalizarEstadoGraphQL(estadoTexto)) {
    case 'EN_PREPARACION':
      return EstadoPedido.EnPreparacion;
    case 'LISTO':
      return EstadoPedido.Listo;
    case 'ENTREGADO':
      return EstadoPedido.Entregado;
    case 'CANCELADO':
      return EstadoPedido.Cancelado;
    default:
      return EstadoPedido.Pendiente;
  }
}

export const pedidosQueryResolvers: Pick<QueryResolvers, 'pedido'> = {
  pedido: async (_parent, args) => {
    const id = validarConZod(esquemaIdPositivo, args.id);
    const encontrado = await pedidosService.obtenerPedidoPorId(id);
    return encontrado ? mapearPedido(encontrado) : null;
  },
};

export const pedidosMutationResolvers: Pick<MutationResolvers, 'crearPedido'> = {
  crearPedido: async (_parent, args) => {
    const validado = validarConZod(esquemaNuevoPedido, args.input);
    try {
      const creado = await pedidosService.crearPedidoGraphQL({
        mesaId: validado.mesaId,
        items: validado.items,
      });
      return mapearPedido(creado);
    } catch (err) {
      if (err instanceof ErrorValidacion) {
        throw errorEntradaInvalida(err.message);
      }
      throw err;
    }
  },
};

export const pedidoTypeResolvers: PedidoResolvers = {
  id: (parent) => String(parent.id),
  mesa: async (parent, _args, ctx) => {
    if (parent.mesaNumero === null) return null;
    return ctx.loaders.mesaPorNumero.load(parent.mesaNumero);
  },
  estado: (parent) => aEstadoEnum(parent.estado),
  items: async (parent, _args, ctx) => {
    if (parent.items) return parent.items;
    return ctx.loaders.itemsPorPedidoId.load(parent.id);
  },
  total: (parent) => parent.total,
  creadoEn: (parent) => parent.creadoEn,
};

export const itemPedidoTypeResolvers: ItemPedidoResolvers = {
  producto: async (parent, _args, ctx) => {
    if (parent.producto) return parent.producto;
    const prod = await ctx.loaders.productoPorId.load(parent.productoId);
    if (!prod) {
      throw errorNoEncontrado('Producto asociado al ítem no encontrado.');
    }
    return prod;
  },
  cantidad: (parent) => parent.cantidad,
  subtotal: (parent) => Math.round(parent.precioUnitario * parent.cantidad),
};
