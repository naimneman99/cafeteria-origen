import { expect, type APIRequestContext } from '@playwright/test';

export async function reiniciarDatos(request: APIRequestContext): Promise<void> {
  const res = await request.post('/graphql', {
    data: { query: 'mutation Reiniciar { resetear sembrar }' },
  });
  expect(await res.json()).toEqual({ data: { resetear: true, sembrar: true } });
}

export function clave(variable: string): string {
  return process.env[variable] ?? '';
}
