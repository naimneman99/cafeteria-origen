import { errorNoEncontrado } from '../errores';
import type { MutationResolvers, QueryResolvers, ResenaResolvers } from '../generated/types';

export const resenasQueryResolvers: Pick<QueryResolvers, 'resenas'> = {
  resenas: async () => [],
};

export const resenasMutationResolvers: Pick<MutationResolvers, 'crearResena'> = {
  crearResena: async () => {
    throw errorNoEncontrado('crearResena pendiente de implementar.');
  },
};

export const resenaTypeResolvers: ResenaResolvers = {
  id: (parent) => String(parent.id),
  autor: (parent) => parent.autor,
  texto: (parent) => parent.texto,
  puntaje: (parent) => parent.puntaje,
  creadaEn: (parent) => parent.creadaEn,
};
