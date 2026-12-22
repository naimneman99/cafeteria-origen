import * as db from '../db';
import type { Numerico } from '../tipos';

/**
 * Servicio de reportes.
 *
 * El reporte de ventas por origen recibe el origen como parámetro ($1) y lo
 * filtra en el WHERE, antes de agrupar: un UNION en la entrada se compara como
 * texto y no puede leer otras tablas.
 */

export interface FilaReporteOrigen {
  origen: string;
  unidades: number;
  facturado: number;
}

/**
 * Reporte agrupado por origen (variedad de café) con filtro opcional de fechas ISO ($1, $2).
 */
export async function reportePorOrigenRango(
  desde?: string | null,
  hasta?: string | null
): Promise<FilaReporteOrigen[]> {
  const condiciones: string[] = ['pr.variedad IS NOT NULL', "pe.estado <> 'CANCELADO'"];
  const valores: unknown[] = [];

  if (desde) {
    valores.push(new Date(desde).toISOString());
    condiciones.push(`pe.creado_en >= $${valores.length}`);
  }
  if (hasta) {
    const fin = hasta.length === 10 ? `${hasta}T23:59:59.999Z` : new Date(hasta).toISOString();
    valores.push(fin);
    condiciones.push(`pe.creado_en <= $${valores.length}`);
  }

  const { rows } = await db.query<{ origen: string; unidades: Numerico; facturado: Numerico }>(
    `SELECT pr.variedad AS origen,
            COALESCE(SUM(pi.cantidad), 0) AS unidades,
            COALESCE(SUM(pi.cantidad * pi.precio_unitario), 0) AS facturado
       FROM pedido_items pi
       JOIN pedidos pe ON pe.id = pi.pedido_id
       JOIN productos pr ON pr.id = pi.producto_id
      WHERE ${condiciones.join(' AND ')}
      GROUP BY pr.variedad
      ORDER BY facturado DESC, pr.variedad ASC`,
    valores
  );

  return rows.map((r) => ({
    origen: r.origen,
    unidades: Math.round(Number(r.unidades)),
    facturado: Math.round(Number(r.facturado)),
  }));
}
