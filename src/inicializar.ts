import * as db from './db';
import { CATALOGO } from './catalogo';
import bcrypt from 'bcryptjs';
import { COSTO_BCRYPT } from './services/usuarios.service';
import type { Rol } from './tipos';

interface UsuarioInicial {
  username: string;
  /** Variable de entorno con la contraseña (ver .env.example). */
  variable: string;
  rol: Rol;
  nombre: string;
}

export const MESAS_INICIALES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

export const USUARIOS_INICIALES: UsuarioInicial[] = [
  {
    username: 'admin',
    variable: 'ADMIN_PASSWORD',
    rol: 'admin',
    nombre: 'Administración',
  },
  {
    username: 'valentina',
    variable: 'VALENTINA_PASSWORD',
    rol: 'admin',
    nombre: 'Valentina',
  },
  {
    username: 'barista',
    variable: 'BARISTA_PASSWORD',
    rol: 'barista',
    nombre: 'Barista',
  },
  {
    username: 'mozo',
    variable: 'MOZO_PASSWORD',
    rol: 'mozo',
    nombre: 'Mozo de sala',
  },
  {
    username: 'cliente',
    variable: 'CLIENTE_PASSWORD',
    rol: 'cliente',
    nombre: 'Cliente',
  },
];

// Cache de hashes en entorno de test para no recalcular bcrypt (costo 12) en cada reset E2E.
const cacheHashesTest = new Map<string, string>();

async function obtenerHashInicial(password: string): Promise<string> {
  if (process.env.NODE_ENV === 'test') {
    const previo = cacheHashesTest.get(password);
    if (previo) return previo;
    const nuevo = await bcrypt.hash(password, COSTO_BCRYPT);
    cacheHashesTest.set(password, nuevo);
    return nuevo;
  }
  return bcrypt.hash(password, COSTO_BCRYPT);
}

export async function inicializarBase(): Promise<void> {
  // --- Usuarios -------------------------------------------------------------
  for (const usuario of USUARIOS_INICIALES) {
    const password = process.env[usuario.variable];
    if (!password) {
      console.warn(`[origen] ${usuario.variable} no está definida: no se crea el usuario ${usuario.username}`);
      continue;
    }

    const { rows } = await db.query('SELECT 1 FROM usuarios WHERE username = $1', [usuario.username]);
    if (rows.length > 0) continue;

    await db.query(
      `INSERT INTO usuarios (username, password, rol, nombre)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (username) DO NOTHING`,
      [usuario.username, await obtenerHashInicial(password), usuario.rol, usuario.nombre]
    );
  }

  const { rows: enClaro } = await db.query<{ id: number; username: string; password: string }>(
    "SELECT id, username, password FROM usuarios WHERE password NOT LIKE '$2_$%'"
  );
  for (const fila of enClaro) {
    const inicial = USUARIOS_INICIALES.find((u) => u.username === fila.username);
    const password = (inicial && process.env[inicial.variable]) || fila.password;
    await db.query('UPDATE usuarios SET password = $1 WHERE id = $2', [
      await obtenerHashInicial(password),
      fila.id,
    ]);
  }

  // --- Mesas ----------------------------------------------------------------
  for (const numero of MESAS_INICIALES) {
    await db.query(
      `INSERT INTO mesas (id, numero)
       VALUES ($1, $2)
       ON CONFLICT (numero) DO NOTHING`,
      [numero, numero]
    );
  }

  // --- Catálogo -------------------------------------------------------------
  for (const producto of CATALOGO) {
    await db.query(
      `INSERT INTO productos
         (nombre, tipo, variedad, tamano, gramos, precio_base, precio_por_gramo, descripcion)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (nombre) DO NOTHING`,
      [
        producto.nombre,
        producto.tipo,
        producto.variedad,
        producto.tamano,
        producto.gramos,
        producto.precio_base,
        producto.precio_por_gramo,
        producto.descripcion,
      ]
    );
  }
}

/**
 * Limpia pedidos, reseñas y usuarios no iniciales (solo disponible en NODE_ENV=test).
 */
export async function resetearDatosTest(): Promise<void> {
  if (process.env.NODE_ENV !== 'test') {
    throw new Error('resetearDatosTest solo puede ejecutarse con NODE_ENV=test');
  }
  await db.query('DELETE FROM pedido_items');
  await db.query('DELETE FROM pedidos');
  await db.query('DELETE FROM comentarios');
  const nombresBase = USUARIOS_INICIALES.map((u) => u.username);
  const marcadores = nombresBase.map((_, i) => `$${i + 1}`);
  await db.query(`DELETE FROM usuarios WHERE username NOT IN (${marcadores.join(', ')})`, nombresBase);
  for (const u of USUARIOS_INICIALES) {
    await db.query('UPDATE usuarios SET rol = $1 WHERE username = $2', [u.rol, u.username]);
  }
  await db.query('UPDATE productos SET activo = true');
}
