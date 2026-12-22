import { z } from 'zod';
import { esHostPermitido, probarPingSeguro } from '../../services/conexion.service';
import * as reportesService from '../../services/reportes.service';
import * as usuariosService from '../../services/usuarios.service';
import {
  errorEntradaInvalida,
  errorNoEncontrado,
  errorProhibido,
  exigirRol,
  validarConZod,
} from '../errores';
import { Rol, type MutationResolvers, type QueryResolvers } from '../generated/types';
import { mapearRolHaciaBd } from './sesion.resolver';

const esquemaIdUsuario = z
  .string()
  .regex(/^\d{1,9}$/, 'El identificador de usuario debe ser un entero positivo.')
  .transform((v) => Number(v))
  .refine((n) => n >= 1 && n <= 2_147_483_647, 'El identificador de usuario está fuera de rango.');

export const esquemaCambiarRol = z.object({
  usuarioId: esquemaIdUsuario,
  rol: z.nativeEnum(Rol, { errorMap: () => ({ message: 'El rol no es válido.' }) }),
});

// Fecha ISO 8601 real: AAAA-MM-DD, opcionalmente con hora (THH:MM[:SS[.mmm]] y zona Z o ±HH:MM).
const PATRON_FECHA_ISO =
  /^(\d{4})-(\d{2})-(\d{2})(?:T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)?)?$/;

function esFechaIsoReal(valor: string): boolean {
  // String.match y no RegExp.exec: check:security (CMD-01) marca cualquier "exec(" en src/.
  const partes = valor.match(PATRON_FECHA_ISO);
  if (!partes) return false;
  const anio = Number(partes[1]);
  const mes = Number(partes[2]);
  const dia = Number(partes[3]);
  // Date.UTC "corre" las fechas imposibles (30 de febrero -> 2 de marzo): si cambia, no existe.
  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  return (
    fecha.getUTCFullYear() === anio &&
    fecha.getUTCMonth() === mes - 1 &&
    fecha.getUTCDate() === dia &&
    !Number.isNaN(Date.parse(valor))
  );
}

const esquemaFechaIsoOpcional = z
  .string()
  .trim()
  .refine(esFechaIsoReal, 'Formato de fecha inválido (usar AAAA-MM-DD).')
  .nullable()
  .optional();

const esquemaRangoFechas = z
  .object({
    desde: esquemaFechaIsoOpcional,
    hasta: esquemaFechaIsoOpcional,
  })
  .refine(
    (r) => !r.desde || !r.hasta || new Date(r.desde).getTime() <= new Date(r.hasta).getTime(),
    'La fecha inicial no puede ser posterior a la fecha final.'
  );

export const esquemaHost = z.object({
  host: z
    .string({ required_error: 'El host es obligatorio.' })
    .trim()
    .min(1, 'El host no puede estar vacío.')
    .max(253, 'El host es demasiado largo.'),
});

export const adminQueryResolvers: Pick<QueryResolvers, 'usuarios' | 'reportePorOrigen'> = {
  usuarios: async (_parent, _args, ctx) => {
    exigirRol(ctx, ['admin']);
    const filas = await usuariosService.listar();
    return filas.map((u) => ({
      id: u.id,
      usuario: u.username,
      rol: u.rol,
    }));
  },

  reportePorOrigen: async (_parent, args, ctx) => {
    exigirRol(ctx, ['admin']);
    const { desde, hasta } = validarConZod(esquemaRangoFechas, args);
    return reportesService.reportePorOrigenRango(desde, hasta);
  },
};

export const adminMutationResolvers: Pick<MutationResolvers, 'cambiarRol' | 'probarConexion'> = {
  cambiarRol: async (_parent, args, ctx) => {
    const adminActual = exigirRol(ctx, ['admin']);
    const { usuarioId, rol } = validarConZod(esquemaCambiarRol, args);

    if (usuarioId === adminActual.id) {
      throw errorProhibido('Un administrador no puede modificar su propio rol.');
    }

    const actualizado = await usuariosService.actualizar(usuarioId, {
      rol: mapearRolHaciaBd(rol),
    });

    if (!actualizado) {
      throw errorNoEncontrado('El usuario indicado no existe.');
    }

    return {
      id: actualizado.id,
      usuario: actualizado.username,
      rol: actualizado.rol,
    };
  },

  probarConexion: async (_parent, args, ctx) => {
    exigirRol(ctx, ['admin']);
    const { host } = validarConZod(esquemaHost, args);

    if (!esHostPermitido(host)) {
      throw errorEntradaInvalida('El host indicado no forma parte de la lista blanca permitida.');
    }

    return probarPingSeguro(host);
  },
};
