import { errorNoEncontrado } from '../errores';
import type { MesaResolvers, MutationResolvers, QueryResolvers } from '../generated/types';
import { verificarAccesoCampoMesa } from '../seguridad-abuso';

export const colaQueryResolvers: Pick<QueryResolvers, 'pedidos'> = {
  pedidos: async () => [],
};

export const colaMutationResolvers: Pick<MutationResolvers, 'cambiarEstadoPedido'> = {
  cambiarEstadoPedido: async () => {
    throw errorNoEncontrado('cambiarEstadoPedido pendiente de implementar.');
  },
};

export const mesaTypeResolvers: MesaResolvers = {
  id: (parent) => String(parent.id),
  numero: (parent) => parent.numero,
  pedidos: async (parent, _args, ctx) => {
    verificarAccesoCampoMesa(ctx);
    return ctx.loaders.pedidosPorMesaNumero.load(parent.numero);
  },
};
