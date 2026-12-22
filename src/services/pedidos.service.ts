import * as db from '../db';
import { calcularPrecio } from '../catalogo';
import { ErrorValidacion } from '../validacion';
import type { Pedido, Producto } from '../tipos';

/** Un renglón del pedido, ya validado por el resolver. */
export interface ItemPedido {
  productoId: number;
  cantidad: number;
}

/**
 * Servicio de pedidos: el resolver valida la forma de la entrada y acá se
 * comprueban mesa y productos y se calcula el total.
 */

export const TRANSICIONES_PEDIDO_GRAPHQL: Record<string, readonly string[]> = {
  PENDIENTE: ['EN_PREPARACION', 'CANCELADO'],
  EN_PREPARACION: ['LISTO'],
  LISTO: ['ENTREGADO'],
  ENTREGADO: [],
  CANCELADO: [],
};

export function normalizarEstadoGraphQL(estadoBd: string): string {
  switch (estadoBd) {
    case 'abierto':
    case 'PENDIENTE':
      return 'PENDIENTE';
    case 'preparando':
    case 'EN_PREPARACION':
      return 'EN_PREPARACION';
    case 'listo':
    case 'LISTO':
      return 'LISTO';
    case 'entregado':
    case 'ENTREGADO':
      return 'ENTREGADO';
    case 'cancelado':
    case 'CANCELADO':
      return 'CANCELADO';
    default:
      return 'PENDIENTE';
  }
}

const ESTADOS_BD = ['abierto', 'preparando', 'listo', 'entregado', 'cancelado'];

export function esTransicionEstadoValida(actual: string, siguiente: string): boolean {
  const conocido =
    Object.prototype.hasOwnProperty.call(TRANSICIONES_PEDIDO_GRAPHQL, actual) || ESTADOS_BD.includes(actual);
  if (!conocido) return false;
  const origen = normalizarEstadoGraphQL(actual);
  const permitidos = TRANSICIONES_PEDIDO_GRAPHQL[origen] || [];
  return permitidos.includes(siguiente);
}

export async function existeMesaNumero(numero: number): Promise<boolean> {
  const { rows } = await db.query<{ id: number }>(
    'SELECT id FROM mesas WHERE numero = $1',
    [numero]
  );
  return rows.length > 0;
}

export async function crearPedidoGraphQL(entrada: {
  mesaId?: number | null;
  items: ItemPedido[];
}): Promise<Pedido> {
  if (entrada.mesaId !== undefined && entrada.mesaId !== null) {
    const existeMesa = await existeMesaNumero(entrada.mesaId);
    if (!existeMesa) {
      throw new ErrorValidacion(`La mesa ${entrada.mesaId} no existe.`);
    }
  }

  const filas: { productoId: number; cantidad: number; precioUnitario: number }[] = [];
  for (const item of entrada.items) {
    const { rows } = await db.query<Producto>(
      'SELECT * FROM productos WHERE id = $1 AND activo = true',
      [item.productoId]
    );
    const producto = rows[0];
    if (!producto) {
      throw new ErrorValidacion(`El producto ${item.productoId} no existe.`);
    }
    filas.push({
      productoId: producto.id,
      cantidad: item.cantidad,
      precioUnitario: calcularPrecio(producto),
    });
  }

  const total = filas.reduce((acc, f) => acc + f.precioUnitario * f.cantidad, 0);
  const mesaTexto =
    entrada.mesaId !== undefined && entrada.mesaId !== null ? String(entrada.mesaId) : null;

  const { rows: creados } = await db.query<Pedido>(
    `INSERT INTO pedidos (mesa, cliente, estado, total)
     VALUES ($1, $2, 'PENDIENTE', $3)
     RETURNING *`,
    [mesaTexto, null, total]
  );
  const creado = creados[0];

  for (const fila of filas) {
    await db.query(
      `INSERT INTO pedido_items (pedido_id, producto_id, cantidad, precio_unitario)
       VALUES ($1, $2, $3, $4)`,
      [creado.id, fila.productoId, fila.cantidad, fila.precioUnitario]
    );
  }

  return creado;
}

export async function obtenerPedidoPorId(id: number): Promise<Pedido | null> {
  const { rows } = await db.query<Pedido>('SELECT * FROM pedidos WHERE id = $1', [id]);
  return rows[0] || null;
}

export async function listarPedidosFiltrados(
  mesaId?: number | null,
  estado?: string | null,
  limit = 50
): Promise<Pedido[]> {
  const condiciones: string[] = ['id > 0'];
  const valores: unknown[] = [];

  if (mesaId !== undefined && mesaId !== null) {
    valores.push(String(mesaId));
    condiciones.push(`mesa = $${valores.length}`);
  }
  if (estado) {
    const equivalentes =
      estado === 'PENDIENTE'
        ? ['PENDIENTE', 'abierto']
        : estado === 'EN_PREPARACION'
          ? ['EN_PREPARACION', 'preparando']
          : estado === 'LISTO'
            ? ['LISTO', 'listo']
            : estado === 'ENTREGADO'
              ? ['ENTREGADO', 'entregado']
              : [estado];
    const paramsEstado = equivalentes.map((eq) => {
      valores.push(eq);
      return `$${valores.length}`;
    });
    condiciones.push(`estado IN (${paramsEstado.join(', ')})`);
  }

  valores.push(limit);
  const { rows } = await db.query<Pedido>(
    `SELECT * FROM pedidos WHERE ${condiciones.join(' AND ')} ORDER BY id DESC LIMIT $${valores.length}`,
    valores
  );
  return rows;
}

export async function actualizarEstadoGraphQL(id: number, nuevoEstado: string): Promise<Pedido> {
  const { rows } = await db.query<Pedido>(
    'UPDATE pedidos SET estado = $1 WHERE id = $2 RETURNING *',
    [nuevoEstado, id]
  );
  return rows[0];
}
