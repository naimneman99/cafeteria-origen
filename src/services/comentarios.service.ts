import * as db from '../db';
import { entero, texto } from '../validacion';
import type { Comentario } from '../tipos';

/** Datos de una reseña nueva, antes de validarse. */
export interface NuevoComentario {
  autor: string;
  texto: string;
  calificacion: number;
}

/**
 * Servicio de comentarios / reseñas de la cafetería.
 *
 * Autor, texto y calificación se validan en el servidor (tipo, longitud y
 * rango) con los mismos límites que el formulario.
 *
 * El texto se guarda tal cual: el cliente lo muestra con textContent, así que
 * no se interpreta como HTML.
 */

/** Lista todos los comentarios, del más nuevo al más viejo. */
export async function listar(): Promise<Comentario[]> {
  const { rows } = await db.query<Comentario>(
    'SELECT * FROM comentarios ORDER BY id DESC'
  );
  return rows;
}

/** Crea un comentario. */
export async function crear(comentario: NuevoComentario): Promise<Comentario> {
  const autor = texto(comentario.autor, 'autor', 2, 40);
  const mensaje = texto(comentario.texto, 'texto', 1, 500);
  const calificacion = entero(comentario.calificacion, 'calificacion', 1, 5);
  const { rows } = await db.query<Comentario>(
    `INSERT INTO comentarios (autor, texto, calificacion)
     VALUES ($1, $2, $3)
     RETURNING *`,
    [autor, mensaje, calificacion]
  );
  return rows[0];
}
