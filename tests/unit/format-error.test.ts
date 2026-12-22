import { describe, expect, it } from 'vitest';
import { formatErrorSeguridad } from '../../src/graphql/seguridad';

describe('formatError (unitario)', () => {
  it('CA-9: un error interno responde un mensaje genérico, sin stack ni SQL', () => {
    const resultado = formatErrorSeguridad(
      {
        message: 'syntax error at or near "SELECT * FROM usuarios"',
        path: ['usuarios'],
        extensions: {
          code: 'INTERNAL_SERVER_ERROR',
          stacktrace: ['Error: boom', '    at C:\\app\\src\\services\\usuarios.service.ts:10:3'],
        },
      },
      new Error('boom'),
      'production'
    );

    expect(resultado.extensions).toEqual({ code: 'INTERNAL_SERVER_ERROR' });
    expect(resultado.message).not.toMatch(/SELECT|usuarios|boom/i);
    expect(JSON.stringify(resultado)).not.toMatch(/stacktrace|\.ts:/);
  });
});
