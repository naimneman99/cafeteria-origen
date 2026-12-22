import { beforeAll, describe, expect, it } from 'vitest';
import {
  contextoPorRol,
  ejecutarOperacionTest,
  prepararSemillaTest,
} from './graphql-helpers';

describe('Reseñas en GraphQL (Funcionalidad 7)', () => {
  beforeAll(async () => {
    await prepararSemillaTest();
  });

  it('CA-1: crearResena rechaza usuarios anónimos con UNAUTHENTICATED', async () => {
    const { errors } = await ejecutarOperacionTest(
      'mutation CrearResenaAnonima($t: String!, $p: Int!) { crearResena(texto: $t, puntaje: $p) { id } }',
      { t: 'Excelente café', p: 5 },
      contextoPorRol(null)
    );
    expect(errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
  });

  it('CA-2: crearResena valida texto (1..500) y puntaje (1..5) con BAD_USER_INPUT', async () => {
    const ctxCliente = contextoPorRol('cliente');

    const textoVacio = await ejecutarOperacionTest(
      'mutation ResenaVacia($t: String!, $p: Int!) { crearResena(texto: $t, puntaje: $p) { id } }',
      { t: '   ', p: 5 },
      ctxCliente
    );
    expect(textoVacio.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');

    const textoLargo = await ejecutarOperacionTest(
      'mutation ResenaLarga($t: String!, $p: Int!) { crearResena(texto: $t, puntaje: $p) { id } }',
      { t: 'a'.repeat(501), p: 5 },
      ctxCliente
    );
    expect(textoLargo.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');

    const puntajeInvalido = await ejecutarOperacionTest(
      'mutation ResenaPuntajeFuera($t: String!, $p: Int!) { crearResena(texto: $t, puntaje: $p) { id } }',
      { t: 'Muy rico filtrado', p: 6 },
      ctxCliente
    );
    expect(puntajeInvalido.errors?.[0]?.extensions?.code).toBe('BAD_USER_INPUT');
  });

  it('CA-3: crearResena guarda el texto tal cual y resenas lo devuelve para escapar en cliente', async () => {
    const payload = '<img src=x onerror=alert(1)> Café intenso de Etiopía';
    const creada = await ejecutarOperacionTest<{
      crearResena: { id: string; autor: string; texto: string; puntaje: number };
    }>(
      'mutation PublicarResenaValida($t: String!, $p: Int!) { crearResena(texto: $t, puntaje: $p) { id autor texto puntaje } }',
      { t: payload, p: 5 },
      contextoPorRol('cliente')
    );

    expect(creada.errors).toBeUndefined();
    expect(creada.data?.crearResena.texto).toBe(payload);
    expect(creada.data?.crearResena.puntaje).toBe(5);

    const listado = await ejecutarOperacionTest<{
      resenas: Array<{ id: string; texto: string; puntaje: number }>;
    }>('query ListarResenas { resenas { id texto puntaje } }');

    expect(listado.errors).toBeUndefined();
    expect(listado.data?.resenas[0]?.texto).toBe(payload);
  });
});
