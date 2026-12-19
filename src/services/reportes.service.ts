import * as db from '../db';
import type { Numerico } from '../tipos';

export interface Facturacion {
  facturado: Numerico;
  pedidos: Numerico;
}

export interface ProductoMasVendido {
  id: number;
  nombre: string;
  tipo: string;
  unidades: Numerico;
}

export interface VentaPorVariedad {
  variedad: string | null;
  nombre: string;
  unidades: Numerico;
  total: Numerico;
}

/**
 * Servicio de reportes.
 *
 * El reporte de ventas por origen recibe el origen como parámetro ($1) y lo
 * filtra en el WHERE, antes de agrupar: un UNION en la entrada se compara como
 * texto y no puede leer otras tablas.
 */

/** Facturación total: suma de los totales de todos los pedidos. */
export async function facturacion(): Promise<Facturacion> {
  const { rows } = await db.query<Facturacion>(
    'SELECT COALESCE(SUM(total), 0) AS facturado, COUNT(*) AS pedidos FROM pedidos'
  );
  return rows[0];
}

/** Cantidad vendida por producto, agrupada por tipo. */
export async function cantidadVendidaPorTipo(): Promise<Record<string, number>> {
  const { rows } = await db.query<{ tipo: string; unidades: Numerico }>(
    `SELECT pr.tipo, SUM(pi.cantidad) AS unidades
       FROM pedido_items pi
       JOIN productos pr ON pr.id = pi.producto_id
      GROUP BY pr.tipo
      ORDER BY unidades DESC`
  );
  const resultado: Record<string, number> = {};
  for (const fila of rows) {
    resultado[fila.tipo] = Number(fila.unidades);
  }
  return resultado;
}

/** Producto más vendido. */
export async function masVendido(): Promise<ProductoMasVendido | null> {
  const { rows } = await db.query<ProductoMasVendido>(
    `SELECT pr.id, pr.nombre, pr.tipo, SUM(pi.cantidad) AS unidades
       FROM pedido_items pi
       JOIN productos pr ON pr.id = pi.producto_id
      GROUP BY pr.id, pr.nombre, pr.tipo
      ORDER BY unidades DESC
      LIMIT 1`
  );
  return rows[0] || null;
}

/** Ventas por origen (variedad). */
export async function ventasPorVariedad(variedad: string): Promise<VentaPorVariedad[]> {
  const { rows } = await db.query<VentaPorVariedad>(
    `SELECT pr.variedad, pr.nombre, SUM(pi.cantidad) AS unidades,
            SUM(pi.cantidad * pi.precio_unitario) AS total
       FROM pedido_items pi
       JOIN productos pr ON pr.id = pi.producto_id
      WHERE pr.variedad = $1
      GROUP BY pr.variedad, pr.nombre`,
    [variedad]
  );
  return rows;
}

/** Ticket promedio por pedido. */
export async function ticketPromedio(): Promise<{ promedio: Numerico }> {
  const { rows } = await db.query<{ promedio: Numerico }>(
    'SELECT COALESCE(AVG(total), 0) AS promedio FROM pedidos'
  );
  return rows[0];
}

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
