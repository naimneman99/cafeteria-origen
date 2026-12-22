import { z } from 'zod';
import * as comentariosService from '../../services/comentarios.service';
import type { Comentario } from '../../tipos';
import { exigirSesion, validarConZod } from '../errores';
import type { MutationResolvers, QueryResolvers, ResenaResolvers } from '../generated/types';
import type { ResenaModel } from '../modelos';
import { resolverLimitePaginacion } from '../seguridad-abuso';

export const esquemaCrearResena = z.object({
  texto: z
    .string({ required_error: 'El texto de la reseña es obligatorio.' })
    .trim()
    .min(1, 'El texto de la reseña debe tener entre 1 y 500 caracteres.')
    .max(500, 'El texto de la reseña debe tener entre 1 y 500 caracteres.'),
  puntaje: z
    .number({ required_error: 'El puntaje es obligatorio.' })
    .int('El puntaje debe ser un número entero.')
    .min(1, 'El puntaje debe estar entre 1 y 5.')
    .max(5, 'El puntaje debe estar entre 1 y 5.'),
});

function mapearComentario(c: Comentario): ResenaModel {
  return {
    id: c.id,
    autor: c.autor || 'Anónimo',
    texto: c.texto || '',
    puntaje: Number(c.calificacion || 5),
    creadaEn:
      c.creado_en instanceof Date
        ? c.creado_en.toISOString()
        : new Date(String(c.creado_en)).toISOString(),
  };
}

export const resenasQueryResolvers: Pick<QueryResolvers, 'resenas'> = {
  resenas: async (_parent, args) => {
    const limit = resolverLimitePaginacion(args.limit);
    const filas = await comentariosService.listar();
    return filas.slice(0, limit).map(mapearComentario);
  },
};

export const resenasMutationResolvers: Pick<MutationResolvers, 'crearResena'> = {
  crearResena: async (_parent, args, ctx) => {
    const usuario = exigirSesion(ctx);
    const datos = validarConZod(esquemaCrearResena, args);
    const autor = (usuario.nombre || usuario.username || 'Cliente').slice(0, 40);
    const creado = await comentariosService.crear({
      autor: autor.length >= 2 ? autor : `${autor}_`,
      texto: datos.texto,
      calificacion: datos.puntaje,
    });
    return mapearComentario(creado);
  },
};

export const resenaTypeResolvers: ResenaResolvers = {
  id: (parent) => String(parent.id),
  autor: (parent) => parent.autor,
  texto: (parent) => parent.texto,
  puntaje: (parent) => parent.puntaje,
  creadaEn: (parent) => parent.creadaEn,
};
