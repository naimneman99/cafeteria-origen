import { describe, expect, it } from 'vitest';
import { esTransicionEstadoValida } from '../../src/services/pedidos.service';

const ESTADOS = ['PENDIENTE', 'EN_PREPARACION', 'LISTO', 'ENTREGADO', 'CANCELADO'] as const;

const VALIDAS = new Set([
  'PENDIENTE->EN_PREPARACION',
  'EN_PREPARACION->LISTO',
  'LISTO->ENTREGADO',
  'PENDIENTE->CANCELADO',
]);

describe('Máquina de estados del pedido (unitario)', () => {
  it('CA-4: solo las cuatro transiciones de la consigna son válidas entre los 25 pares de estados', () => {
    for (const actual of ESTADOS) {
      for (const siguiente of ESTADOS) {
        const clave = `${actual}->${siguiente}`;
        expect(esTransicionEstadoValida(actual, siguiente), clave).toBe(VALIDAS.has(clave));
      }
    }
  });

  it('CA-4: CANCELADO solo es alcanzable desde PENDIENTE', () => {
    const origenes = ESTADOS.filter((e) => esTransicionEstadoValida(e, 'CANCELADO'));
    expect(origenes).toEqual(['PENDIENTE']);
  });

  it('CA-4: un estado actual desconocido no permite ninguna transición', () => {
    for (const siguiente of ESTADOS) {
      expect(esTransicionEstadoValida('BASURA', siguiente), `BASURA->${siguiente}`).toBe(false);
      expect(esTransicionEstadoValida('', siguiente), `''->${siguiente}`).toBe(false);
      expect(esTransicionEstadoValida('toString', siguiente), `toString->${siguiente}`).toBe(false);
    }
  });
});
