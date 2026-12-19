import { inicializarBase, resetearDatosTest } from '../../inicializar';
import { sesiones } from '../../middleware/sesion';
import type { Resolvers } from '../generated/types';
import { limpiarIntentosLogin } from '../seguridad-abuso';
import { adminMutationResolvers, adminQueryResolvers } from './admin.resolver';
import { catalogoQueryResolvers, productoTypeResolvers } from './catalogo.resolver';
import { colaMutationResolvers, colaQueryResolvers, mesaTypeResolvers } from './cola.resolver';
import {
  itemPedidoTypeResolvers,
  pedidosMutationResolvers,
  pedidosQueryResolvers,
  pedidoTypeResolvers,
} from './pedidos.resolver';
import {
  resenasMutationResolvers,
  resenasQueryResolvers,
  resenaTypeResolvers,
} from './resenas.resolver';
import {
  sesionMutationResolvers,
  sesionQueryResolvers,
  usuarioTypeResolvers,
} from './sesion.resolver';

export const resolversBase: Resolvers = {
  Query: {
    ...catalogoQueryResolvers,
    ...pedidosQueryResolvers,
    ...colaQueryResolvers,
    ...resenasQueryResolvers,
    ...sesionQueryResolvers,
    ...adminQueryResolvers,
  },
  Mutation: {
    ...sesionMutationResolvers,
    ...pedidosMutationResolvers,
    ...colaMutationResolvers,
    ...resenasMutationResolvers,
    ...adminMutationResolvers,
  },
  Producto: productoTypeResolvers,
  Pedido: pedidoTypeResolvers,
  ItemPedido: itemPedidoTypeResolvers,
  Mesa: mesaTypeResolvers,
  Resena: resenaTypeResolvers,
  Usuario: usuarioTypeResolvers,
};

export const resolversEntornoTest = {
  Mutation: {
    resetear: async (): Promise<boolean> => {
      sesiones.clear();
      limpiarIntentosLogin();
      await resetearDatosTest();
      return true;
    },
    sembrar: async (): Promise<boolean> => {
      await inicializarBase();
      return true;
    },
  },
};
