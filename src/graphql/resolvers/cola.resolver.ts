import { z } from 'zod';
import * as pedidosService from '../../services/pedidos.service';
import type { Pedido } from '../../tipos';
import {
  errorEntradaInvalida,
  errorNoEncontrado,
  exigirRol,
  validarConZod,
} from '../errores';
import {
  EstadoPedido,
  type MesaResolvers,
  type MutationResolvers,
  type QueryResolvers,
} from '../generated/types';
import type { PedidoModel } from '../modelos';
import { resolverLimitePaginacion, verificarAccesoCampoMesa } from '../seguridad-abuso';

const ROLES_PERSONAL = ['barista', 'mozo', 'admin'] as const;
const ROLES_CAMBIO_ESTADO = ['barista', 'admin'] as const;

const esquemaIdPositivo = z
  .string()
  .regex(/^\d{1,9}$/, 'El identificador debe ser un número entero positivo.')
  .transform((v) => Number(v))
  .refine((n) => n >= 1 && n <= 2_147_483_647, 'El identificador está fuera de rango.');

export const esquemaCambiarEstado = z.object({
  id: esquemaIdPositivo,
  estado: z.nativeEnum(EstadoPedido, {
    errorMap: () => ({ message: 'El estado del pedido no es válido.' }),
  }),
});

export const esquemaFiltroPedidos = z.object({
  mesaId: z
    .number()
    .int('El número de mesa debe ser entero.')
    .min(1, 'El número de mesa debe ser positivo.')
    .nullable()
    .optional(),
  estado: z
    .nativeEnum(EstadoPedido, {
      errorMap: () => ({ message: 'El estado del pedido no es válido.' }),
    })
    .nullable()
    .optional(),
  limit: z.number().int('El límite debe ser un número entero.').nullable().optional(),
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

export const colaQueryResolvers: Pick<QueryResolvers, 'pedidos'> = {
  pedidos: async (_parent, args, ctx) => {
    exigirRol(ctx, ROLES_PERSONAL);
    const filtro = validarConZod(esquemaFiltroPedidos, args);
    const limit = resolverLimitePaginacion(filtro.limit);
    const filas = await pedidosService.listarPedidosFiltrados(
      filtro.mesaId,
      filtro.estado ?? null,
      limit
    );
    return filas.map(mapearPedido);
  },
};

export const colaMutationResolvers: Pick<MutationResolvers, 'cambiarEstadoPedido'> = {
  cambiarEstadoPedido: async (_parent, args, ctx) => {
    exigirRol(ctx, ROLES_CAMBIO_ESTADO);
    const { id, estado } = validarConZod(esquemaCambiarEstado, args);

    const existente = await pedidosService.obtenerPedidoPorId(id);
    if (!existente) {
      throw errorNoEncontrado('El pedido indicado no existe.');
    }

    if (!pedidosService.esTransicionEstadoValida(existente.estado, estado)) {
      const actualNorm = pedidosService.normalizarEstadoGraphQL(existente.estado);
      throw errorEntradaInvalida(
        `Transición de estado inválida: no se puede pasar de ${actualNorm} a ${estado}.`
      );
    }

    const actualizado = await pedidosService.actualizarEstadoGraphQL(id, estado);
    return mapearPedido(actualizado);
  },
};

export const mesaTypeResolvers: MesaResolvers = {
  id: (parent) => String(parent.id),
  numero: (parent) => parent.numero,
  pedidos: async (parent, args, ctx) => {
    verificarAccesoCampoMesa(ctx);
    const limit = resolverLimitePaginacion(args.limit);
    const todos = await ctx.loaders.pedidosPorMesaNumero.load(parent.numero);
    const filtrados = args.estado
      ? todos.filter((p) => aEstadoEnum(p.estado) === args.estado)
      : todos;
    return filtrados.slice(0, limit);
  },
};
