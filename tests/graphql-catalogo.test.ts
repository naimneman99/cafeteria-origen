import { beforeAll, describe, expect, it } from 'vitest';
import {
  ejecutarOperacionTest,
  prepararSemillaTest,
} from './graphql-helpers';

describe('Catálogo con filtros y precio del dominio (Funcionalidades 2 y 3)', () => {
  beforeAll(async () => {
    await prepararSemillaTest();
  });

  it('CA-1: productos devuelve los 20 productos activos y calcula $7.360 para Espresso Mediano Colombia', async () => {
    const { data, errors } = await ejecutarOperacionTest<{
      productos: Array<{
        id: string;
        nombre: string;
        tipo: string;
        tamanio: string | null;
        gramosCafe: number | null;
        precio: number;
        variedad: { nombre: string; descripcion: string } | null;
      }>;
    }>(`
      query ListarCatalogoCompleto {
        productos {
          id
          nombre
          tipo
          tamanio
          gramosCafe
          precio
          variedad { nombre descripcion }
        }
      }
    `);

    expect(errors).toBeUndefined();
    expect(data?.productos).toHaveLength(20);

    const expresoColombia = data?.productos.find(
      (p) => p.nombre === 'Espresso Mediano Colombia'
    );
    expect(expresoColombia).toBeDefined();
    expect(expresoColombia?.tipo).toBe('EXPRESO');
    expect(expresoColombia?.gramosCafe).toBe(27);
    expect(expresoColombia?.precio).toBe(7360);
    expect(expresoColombia?.variedad?.nombre).toBe('Colombia');
  });

  it('CA-2: productos(filtro) filtra por tipo, origen, texto y precioMax combinados', async () => {
    const { data, errors } = await ejecutarOperacionTest<{
      productos: Array<{ nombre: string; tipo: string; precio: number }>;
    }>(
      `
      query FiltrarProductos($filtro: FiltroProductos) {
        productos(filtro: $filtro) {
          nombre
          tipo
          precio
        }
      }
    `,
      {
        filtro: {
          tipo: 'FILTRADO',
          origen: 'Brasil',
          texto: 'Pocillo',
          precioMax: 5000,
        },
      }
    );

    expect(errors).toBeUndefined();
    expect(data?.productos).toHaveLength(1);
    expect(data?.productos[0]?.nombre).toBe('Filtrado Pocillo Brasil');
    expect(data?.productos[0]?.precio).toBeLessThanOrEqual(5000);
  });

  it('CA-3: producto(id) devuelve el producto existente o null cuando no existe', async () => {
    const inexistente = await ejecutarOperacionTest<{ producto: unknown }>(
      'query BuscarProducto($id: ID!) { producto(id: $id) { id nombre precio } }',
      { id: '99999' }
    );
    expect(inexistente.errors).toBeUndefined();
    expect(inexistente.data?.producto).toBeNull();

    const invalido = await ejecutarOperacionTest(
      'query BuscarProductoInvalido($id: ID!) { producto(id: $id) { id } }',
      { id: 'abc' }
    );
    expect(invalido.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
  });

  it('CA-4: consultas parametrizadas neutralizan intentos de inyección SQL en origen y texto', async () => {
    const { data, errors } = await ejecutarOperacionTest<{ productos: unknown[] }>(
      `
      query FiltrarConPayloadSql($filtro: FiltroProductos) {
        productos(filtro: $filtro) { id nombre }
      }
    `,
      {
        filtro: {
          origen: "' OR 1=1 --",
          texto: "'; DROP TABLE productos; --",
        },
      }
    );

    expect(errors).toBeUndefined();
    expect(data?.productos).toEqual([]);
  });
});
