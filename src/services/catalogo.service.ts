import * as db from '../db';
import { calcularPrecio } from '../catalogo';
import type { Producto, ProductoConPrecio } from '../tipos';

/** Filtros del menú, tal como los arma el resolver. */
export interface FiltrosCatalogo {
  tipo?: string;
  variedad?: string;
  q?: string;
}

/** Id como texto o ya convertido. */
type Id = number | string;

/**
 * Servicio de catálogo.
 *
 * Los filtros y los ids viajan como parámetros ($1, $2, ...), separados del
 * texto SQL, así que una comilla en la entrada no cambia la consulta.
 */

/** Lista productos aplicando los filtros del menú. */
export async function listar(filtros: FiltrosCatalogo = {}): Promise<ProductoConPrecio[]> {
  const { tipo, variedad, q } = filtros;

  const condiciones = ['activo = true'];
  const valores: unknown[] = [];
  if (tipo) {
    valores.push(tipo);
    condiciones.push(`tipo = $${valores.length}`);
  }
  if (variedad) {
    valores.push(variedad);
    condiciones.push(`variedad = $${valores.length}`);
  }
  if (q) {
    valores.push(`%${q}%`);
    condiciones.push(`(nombre ILIKE $${valores.length} OR descripcion ILIKE $${valores.length})`);
  }

  const { rows } = await db.query<Producto>(
    `SELECT * FROM productos WHERE ${condiciones.join(' AND ')} ORDER BY tipo, variedad NULLS FIRST, id`,
    valores
  );

  return rows.map((p) => ({ ...p, precio: calcularPrecio(p) }));
}

/** Obtiene un producto por id. */
export async function obtener(id: Id): Promise<ProductoConPrecio | null> {
  const { rows } = await db.query<Producto>('SELECT * FROM productos WHERE id = $1', [id]);
  if (!rows[0]) return null;
  return { ...rows[0], precio: calcularPrecio(rows[0]) };
}
