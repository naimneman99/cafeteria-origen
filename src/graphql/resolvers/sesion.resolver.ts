import { z } from 'zod';
import { crearSesion, destruirSesion } from '../../middleware/sesion';
import * as usuariosService from '../../services/usuarios.service';
import type { Rol as RolDb } from '../../tipos';
import { errorNoAutenticado, validarConZod } from '../errores';
import {
  Rol,
  type MutationResolvers,
  type QueryResolvers,
  type UsuarioResolvers,
} from '../generated/types';
import {
  limpiarFallosLoginUsuario,
  registrarFalloLogin,
  verificarCupoIntentoLogin,
} from '../seguridad-abuso';

export const esquemaLogin = z.object({
  usuario: z
    .string({ required_error: 'Falta usuario o contraseña.' })
    .trim()
    .min(1, 'Falta usuario o contraseña.')
    .max(60, 'El nombre de usuario es demasiado largo.'),
  contrasena: z
    .string({ required_error: 'Falta usuario o contraseña.' })
    .min(1, 'Falta usuario o contraseña.')
    .max(200, 'La contraseña es demasiado larga.'),
});

export function mapearRolDesdeBd(rol: RolDb): Rol {
  switch (rol) {
    case 'admin':
      return Rol.Admin;
    case 'barista':
      return Rol.Barista;
    case 'mozo':
      return Rol.Mozo;
    case 'cliente':
      return Rol.Cliente;
  }
}

export function mapearRolHaciaBd(rol: Rol): RolDb {
  switch (rol) {
    case Rol.Admin:
      return 'admin';
    case Rol.Barista:
      return 'barista';
    case Rol.Mozo:
      return 'mozo';
    case Rol.Cliente:
      return 'cliente';
  }
}

export const sesionQueryResolvers: Pick<QueryResolvers, 'yo'> = {
  yo: (_parent, _args, ctx) => {
    if (!ctx.usuario) return null;
    return {
      id: ctx.usuario.id,
      usuario: ctx.usuario.username,
      rol: ctx.usuario.rol,
    };
  },
};

export const sesionMutationResolvers: Pick<MutationResolvers, 'login' | 'logout'> = {
  login: async (_parent, args, ctx) => {
    const { usuario, contrasena } = validarConZod(esquemaLogin, args);

    verificarCupoIntentoLogin(ctx.ip, usuario);

    const autenticado = await usuariosService.autenticar(usuario, contrasena);
    if (!autenticado) {
      registrarFalloLogin(ctx.ip, usuario);
      throw errorNoAutenticado('Credenciales inválidas.');
    }

    limpiarFallosLoginUsuario(usuario, ctx.ip);

    const sesionUsuario = {
      id: autenticado.id,
      username: autenticado.username,
      rol: autenticado.rol,
      nombre: autenticado.nombre,
    };

    if (ctx.req && ctx.res) {
      destruirSesion(ctx.req);
      crearSesion(ctx.req, ctx.res, sesionUsuario);
    }
    ctx.usuario = sesionUsuario;

    return {
      id: autenticado.id,
      usuario: autenticado.username,
      rol: autenticado.rol,
    };
  },

  logout: (_parent, _args, ctx) => {
    if (ctx.req) {
      destruirSesion(ctx.req);
    }
    if (ctx.res) {
      ctx.res.clearCookie('sid', { path: '/' });
    }
    ctx.usuario = null;
    return true;
  },
};

export const usuarioTypeResolvers: UsuarioResolvers = {
  id: (parent) => String(parent.id),
  usuario: (parent) => parent.usuario,
  rol: (parent) => mapearRolDesdeBd(parent.rol),
};
