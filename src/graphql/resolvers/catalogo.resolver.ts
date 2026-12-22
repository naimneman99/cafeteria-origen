import { z } from 'zod';
import { calcularPrecio, NOTAS_ORIGEN } from '../../catalogo';
import * as catalogoService from '../../services/catalogo.service';
import type { TipoProducto as TipoProductoDb } from '../../tipos';
import { errorEntradaInvalida, validarConZod } from '../errores';
import {
  TipoProducto,
  type ProductoResolvers,
  type QueryResolvers,
} from '../generated/types';
import { resolverLimitePaginacion } from '../seguridad-abuso';

const esquemaIdPositivo = z
  .string()
  .regex(/^\d{1,9}$/, 'El identificador debe ser un número entero positivo.')
  .transform((v) => Number(v))
  .refine((n) => n >= 1 && n <= 2_147_483_647, 'El identificador está fuera de rango.');

export const esquemaFiltro = z
  .object({
    tipo: z.nativeEnum(TipoProducto).nullable().optional(),
    origen: z.string().trim().max(40, 'El origen es demasiado largo.').nullable().optional(),
    texto: z.string().trim().max(100, 'El texto de búsqueda es demasiado largo.').nullable().optional(),
    precioMax: z
      .number()
      .int('El precio máximo debe ser entero.')
      .nonnegative('El precio máximo no puede ser negativo.')
      .nullable()
      .optional(),
    limit: z.number().int('El límite debe ser un número entero.').nullable().optional(),
  })
  .optional()
  .nullable();

function mapearTipoHaciaBd(tipo: TipoProducto): TipoProductoDb {
  switch (tipo) {
    case TipoProducto.Expreso:
      return 'espresso';
    case TipoProducto.Filtrado:
      return 'filtrado';
    case TipoProducto.Pasteleria:
      return 'pasteleria';
  }
}

function mapearTipoDesdeBd(tipo: TipoProductoDb): TipoProducto {
  switch (tipo) {
    case 'espresso':
      return TipoProducto.Expreso;
    case 'filtrado':
      return TipoProducto.Filtrado;
    case 'pasteleria':
      return TipoProducto.Pasteleria;
  }
}

export const catalogoQueryResolvers: Pick<QueryResolvers, 'productos' | 'producto'> = {
  productos: async (_parent, args) => {
    const filtro = validarConZod(esquemaFiltro, args.filtro);
    const limit = resolverLimitePaginacion(filtro?.limit);

    const lista = await catalogoService.listar({
      tipo: filtro?.tipo ? mapearTipoHaciaBd(filtro.tipo) : undefined,
      variedad: filtro?.origen || undefined,
      q: filtro?.texto || undefined,
    });

    const filtradosPrecio =
      filtro?.precioMax !== undefined && filtro?.precioMax !== null
        ? lista.filter((p) => p.precio <= filtro.precioMax!)
        : lista;

    return filtradosPrecio.slice(0, limit);
  },

  producto: async (_parent, args) => {
    const id = validarConZod(esquemaIdPositivo, args.id);
    if (!Number.isInteger(id)) {
      throw errorEntradaInvalida('El identificador de producto es inválido.');
    }
    return catalogoService.obtener(id);
  },
};

export const productoTypeResolvers: ProductoResolvers = {
  id: (parent) => String(parent.id),
  tipo: (parent) => mapearTipoDesdeBd(parent.tipo),
  nombre: (parent) => parent.nombre,
  tamanio: (parent) => parent.tamano,
  gramosCafe: (parent) => parent.gramos,
  variedad: (parent) => {
    if (!parent.variedad) return null;
    return {
      nombre: parent.variedad,
      descripcion: NOTAS_ORIGEN[parent.variedad] || '',
    };
  },
  precio: (parent) => Math.round(calcularPrecio(parent)),
};
