import { beforeAll, describe, expect, it } from 'vitest';
import {
  loginHttpObtenerCookie,
  postGraphQL,
  prepararSemillaTest,
} from './graphql-helpers';

describe('Sesión con cookie en GraphQL (Funcionalidad 8)', () => {
  beforeAll(async () => {
    await prepararSemillaTest();
  });

  it('CA-1: login emite cookie sid HttpOnly + SameSite y yo devuelve el usuario autenticado', async () => {
    const { cookie, res } = await loginHttpObtenerCookie('valentina', 'origen2024');
    expect(res.status).toBe(200);
    expect(res.body.data?.login).toMatchObject({
      usuario: 'valentina',
      rol: 'ADMIN',
    });

    const rawSetCookie = ((res.headers['set-cookie'] as unknown as string[]) || []).join('; ');
    expect(rawSetCookie).toMatch(/sid=/);
    expect(rawSetCookie).toMatch(/HttpOnly/i);
    expect(rawSetCookie).toMatch(/SameSite=Lax/i);

    const yoRes = await postGraphQL('query ConsultarYo { yo { id usuario rol } }', {}, cookie);
    expect(yoRes.body.data?.yo).toMatchObject({
      usuario: 'valentina',
      rol: 'ADMIN',
    });
  });

  it('CA-2: logout invalida la sesión en el servidor y yo pasa a devolver null', async () => {
    const { cookie } = await loginHttpObtenerCookie('barista', 'cafe123');

    const logoutRes = await postGraphQL('mutation CerrarSesion { logout }', {}, cookie);
    expect(logoutRes.body.data?.logout).toBe(true);

    const yoDespues = await postGraphQL('query ConsultarYoPostLogout { yo { id usuario } }', {}, cookie);
    expect(yoDespues.body.data?.yo).toBeNull();
  });

  it('CA-3: login devuelve exactamente el mismo mensaje si falla el usuario o la contraseña (falla 17)', async () => {
    const usuarioInexistente = await postGraphQL(
      'mutation LoginNoExiste($u: String!, $c: String!) { login(usuario: $u, contrasena: $c) { id } }',
      { u: 'cuenta_inexistente_xyz', c: 'cualquiera' }
    );
    const claveIncorrecta = await postGraphQL(
      'mutation LoginClaveMal($u: String!, $c: String!) { login(usuario: $u, contrasena: $c) { id } }',
      { u: 'valentina', c: 'clave_incorrecta_123' }
    );

    expect(usuarioInexistente.body.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
    expect(claveIncorrecta.body.errors?.[0]?.extensions?.code).toBe('UNAUTHENTICATED');
    expect(usuarioInexistente.body.errors?.[0]?.message).toBe(
      claveIncorrecta.body.errors?.[0]?.message
    );
  });
});
