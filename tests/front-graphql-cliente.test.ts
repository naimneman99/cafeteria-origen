import { afterEach, describe, expect, it } from 'vitest';
import { cargarPagina, errorGraphQL, type PaginaSimulada } from './helpers-dom';

interface ErrorCliente extends Error {
  code?: string;
}

interface ClienteGraphQL {
  consultar: (operacion: string, variables?: Record<string, unknown>) => Promise<unknown>;
}

function cliente(pagina: PaginaSimulada): ClienteGraphQL {
  return (pagina.window as unknown as { OrigenGraphQL: ClienteGraphQL }).OrigenGraphQL;
}

describe('Cliente único public/js/graphql.js', () => {
  let pagina: PaginaSimulada | null = null;
  afterEach(async () => {
    await pagina?.cerrar();
    pagina = null;
  });

  it('CA-8: consultar() rechaza con message y extensions.code cuando errors llega con HTTP 200', async () => {
    pagina = await cargarPagina('index.html', ['js/graphql.js'], () =>
      errorGraphQL('La cantidad debe estar entre 1 y 20', 'BAD_USER_INPUT')
    );
    const error = await cliente(pagina)
      .consultar('mutation CrearPedido($input: NuevoPedidoInput!) { crearPedido(input: $input) { id } }', { input: {} })
      .then(() => null, (e: ErrorCliente) => e);
    expect(error?.message).toBe('La cantidad debe estar entre 1 y 20');
    expect(error?.code).toBe('BAD_USER_INPUT');
  });

  it('CA-8: consultar() resuelve data y envía la operación y las variables por separado', async () => {
    pagina = await cargarPagina('index.html', ['js/graphql.js'], () => ({ data: { yo: null } }));
    const data = await cliente(pagina).consultar('query Yo { yo { id } }', { x: 1 });
    expect(data).toEqual({ yo: null });
    expect(pagina.peticiones).toEqual([{ operacion: 'Yo', query: 'query Yo { yo { id } }', variables: { x: 1 } }]);
  });
});
