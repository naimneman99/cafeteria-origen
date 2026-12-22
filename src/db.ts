import fs from 'fs';
import path from 'path';
import { Pool, type QueryResult, type QueryResultRow } from 'pg';
import config from './config';

let contadorConsultasSql = 0;

function crearPool(): Pool {
  if (process.env.USE_PG_MEM === '1') {
    // Se carga pg-mem únicamente en entorno de test sin Docker para no arrastrar
    // dependencias de desarrollo al contenedor productivo.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { newDb } = require('pg-mem') as typeof import('pg-mem');
    const mem = newDb();
    const rutaEsquema = path.join(__dirname, '..', 'docker', 'initdb', '01-esquema.sql');
    const sqlEsquema = fs.readFileSync(rutaEsquema, 'utf8');
    mem.public.none(sqlEsquema);
    const adaptador = mem.adapters.createPg();
    const MemPool = adaptador.Pool as unknown as typeof Pool;
    return new MemPool();
  }

  const pgPool = new Pool({
    host: config.db.host,
    port: config.db.port,
    database: config.db.database,
    user: config.db.user,
    password: config.db.password,
    max: 10,
    idleTimeoutMillis: 30000,
  });

  pgPool.on('error', (err) => {
    console.error('[db] error inesperado en el pool:', err.message);
  });

  return pgPool;
}

export const pool: Pool = crearPool();

/** Devuelve cuántas consultas SQL se ejecutaron desde el último reinicio del contador. */
export function obtenerContadorConsultasSql(): number {
  return contadorConsultasSql;
}

/** Reinicia el contador de consultas SQL (usado por los tests de N+1 con DataLoader). */
export function reiniciarContadorConsultasSql(): void {
  contadorConsultasSql = 0;
}

/**
 * Ejecuta una consulta parametrizada ($1, $2, ...) y devuelve el resultado de `pg`.
 */
export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<QueryResult<T>> {
  contadorConsultasSql += 1;
  return pool.query<T>(text, params);
}
