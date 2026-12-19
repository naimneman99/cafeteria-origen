import { TipoProducto, type ProductoResolvers, type QueryResolvers } from '../generated/types';

export const catalogoQueryResolvers: Pick<QueryResolvers, 'productos' | 'producto'> = {
  productos: async () => [],
  producto: async () => null,
};

export const productoTypeResolvers: ProductoResolvers = {
  id: (parent) => String(parent.id),
  tipo: () => TipoProducto.Expreso,
  nombre: (parent) => parent.nombre,
  tamanio: (parent) => parent.tamano,
  gramosCafe: (parent) => parent.gramos,
  variedad: () => null,
  precio: () => 0,
};
