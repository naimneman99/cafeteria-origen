import { beforeAll, describe, expect, it } from 'vitest';
import * as catalogoService from '../src/services/catalogo.service';
import * as pedidosService from '../src/services/pedidos.service';
import * as usuariosService from '../src/services/usuarios.service';
import {
  contextoPorRol,
  ejecutarOperacionTest,
  prepararSemillaTest,
} from './graphql-helpers';

describe('Operaciones de administración en GraphQL (Funcionalidad 9)', () => {
  beforeAll(async () => {
    await prepararSemillaTest();
  });

  it('CA-1: usuarios, cambiarRol, reportePorOrigen y probarConexion exigen rol ADMIN', async () => {
    const queryUsuarios = 'query AdminUsuarios { usuarios { id usuario rol } }';

    const anon = await ejecutarOperacionTest(queryUsuarios, {}, contextoPorRol(null));
    expect(anon.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');

    for (const rolNoAdmin of ['cliente', 'mozo', 'barista'] as const) {
      const denegado = await ejecutarOperacionTest(queryUsuarios, {}, contextoPorRol(rolNoAdmin));
      expect(denegado.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');

      const repDenegado = await ejecutarOperacionTest(
        'query Rep { reportePorOrigen { origen unidades facturado } }',
        {},
        contextoPorRol(rolNoAdmin)
      );
      expect(repDenegado.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');

      const pingDenegado = await ejecutarOperacionTest(
        'mutation Ping { probarConexion(host: "localhost") }',
        {},
        contextoPorRol(rolNoAdmin)
      );
      expect(pingDenegado.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');
    }

    const okAdmin = await ejecutarOperacionTest<{
      usuarios: Array<{ id: string; usuario: string; rol: string }>;
    }>(queryUsuarios, {}, contextoPorRol('admin', 1));
    expect(okAdmin.errors).toBeUndefined();
    expect(okAdmin.data?.usuarios.length).toBeGreaterThanOrEqual(5);
  });

  it('CA-2: cambiarRol actualiza el rol de otro usuario pero impide cambiar el propio rol (falla 19)', async () => {
    const lista = await usuariosService.listar();
    const adminReal = lista.find((u) => u.username === 'valentina')!;
    const clienteReal = lista.find((u) => u.username === 'cliente')!;
    const ctxValentina = contextoPorRol('admin', adminReal.id);

    const autoCambio = await ejecutarOperacionTest(
      'mutation AutoCambio($id: ID!, $r: Rol!) { cambiarRol(usuarioId: $id, rol: $r) { id rol } }',
      { id: String(adminReal.id), r: 'CLIENTE' },
      ctxValentina
    );
    expect(autoCambio.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');

    const cambioValido = await ejecutarOperacionTest<{
      cambiarRol: { id: string; usuario: string; rol: string };
    }>(
      'mutation PromoverMozo($id: ID!, $r: Rol!) { cambiarRol(usuarioId: $id, rol: $r) { id usuario rol } }',
      { id: String(clienteReal.id), r: 'MOZO' },
      ctxValentina
    );
    expect(cambioValido.errors).toBeUndefined();
    expect(cambioValido.data?.cambiarRol.rol).toBe('MOZO');

    // Restaurar rol original
    await ejecutarOperacionTest(
      'mutation RestaurarCliente($id: ID!, $r: Rol!) { cambiarRol(usuarioId: $id, rol: $r) { id rol } }',
      { id: String(clienteReal.id), r: 'CLIENTE' },
      ctxValentina
    );
  });

  it('CA-3: probarConexion rechaza hosts fuera de la lista blanca o con metacaracteres de shell (falla 20)', async () => {
    const ctxAdmin = contextoPorRol('admin', 1);

    const malicioso = await ejecutarOperacionTest(
      'mutation PingInyeccion($h: String!) { probarConexion(host: $h) }',
      { h: '127.0.0.1; cat /etc/passwd' },
      ctxAdmin
    );
    expect(malicioso.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');

    const noAutorizado = await ejecutarOperacionTest(
      'mutation PingExterno($h: String!) { probarConexion(host: $h) }',
      { h: 'evil.attacker.org' },
      ctxAdmin
    );
    expect(noAutorizado.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');

    const permitido = await ejecutarOperacionTest<{ probarConexion: boolean }>(
      'mutation PingLocal($h: String!) { probarConexion(host: $h) }',
      { h: '127.0.0.1' },
      ctxAdmin
    );
    expect(permitido.errors).toBeUndefined();
    expect(typeof permitido.data?.probarConexion).toBe('boolean');
  });

  it('CA-4: reportePorOrigen agrupa unidades y facturación de forma parametrizada', async () => {
    const productos = await catalogoService.listar();
    const col = productos.find((p) => p.nombre === 'Espresso Mediano Colombia')!;

    await pedidosService.crearPedidoGraphQL({
      mesaId: 2,
      items: [{ productoId: col.id, cantidad: 2 }],
    });

    const reporte = await ejecutarOperacionTest<{
      reportePorOrigen: Array<{ origen: string; unidades: number; facturado: number }>;
    }>(
      'query VerReporte($d: String, $h: String) { reportePorOrigen(desde: $d, hasta: $h) { origen unidades facturado } }',
      { d: '2020-01-01', h: '2030-12-31' },
      contextoPorRol('admin', 1)
    );

    expect(reporte.errors).toBeUndefined();
    const filaColombia = reporte.data?.reportePorOrigen.find((r) => r.origen === 'Colombia');
    expect(filaColombia).toBeDefined();
    expect(filaColombia!.unidades).toBeGreaterThanOrEqual(2);
    expect(filaColombia!.facturado).toBeGreaterThanOrEqual(7360 * 2);
  });

  it('CA-5: reportePorOrigen rechaza fechas inexistentes o mal formadas con BAD_USER_INPUT (nunca INTERNAL_SERVER_ERROR)', async () => {
    const query =
      'query RepFechas($d: String, $h: String) { reportePorOrigen(desde: $d, hasta: $h) { origen } }';
    const ctxAdmin = contextoPorRol('admin', 1);
    for (const variables of [{ h: '2026-02-30' }, { d: '2026-13-01' }, { h: '2026/03/01' }, { d: 'ayer' }]) {
      const res = await ejecutarOperacionTest(query, variables, ctxAdmin);
      expect(res.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
    }

    const valido = await ejecutarOperacionTest(
      query,
      { d: '2026-01-01', h: '2026-12-31T23:59:59Z' },
      ctxAdmin
    );
    expect(valido.errors).toBeUndefined();
  });
});
