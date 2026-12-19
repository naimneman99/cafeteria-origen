import { errorNoEncontrado } from '../errores';
import type { MutationResolvers, QueryResolvers } from '../generated/types';

export const adminQueryResolvers: Pick<QueryResolvers, 'usuarios' | 'reportePorOrigen'> = {
  usuarios: async () => [],
  reportePorOrigen: async () => [],
};

export const adminMutationResolvers: Pick<MutationResolvers, 'cambiarRol' | 'probarConexion'> = {
  cambiarRol: async () => {
    throw errorNoEncontrado('cambiarRol pendiente de implementar.');
  },
  probarConexion: async () => false,
};
