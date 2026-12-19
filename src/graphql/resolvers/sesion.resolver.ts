import type { Rol as RolDb } from '../../tipos';
import { errorNoEncontrado } from '../errores';
import { Rol, type MutationResolvers, type QueryResolvers, type UsuarioResolvers } from '../generated/types';
import { verificarCupoIntentoLogin } from '../seguridad-abuso';

export function mapearRolDesdeBd(rol: RolDb): Rol {
  switch (rol) {
    case 'admin': return Rol.Admin;
    case 'barista': return Rol.Barista;
    case 'mozo': return Rol.Mozo;
    case 'cliente': return Rol.Cliente;
  }
}

export function mapearRolHaciaBd(rol: Rol): RolDb {
  switch (rol) {
    case Rol.Admin: return 'admin';
    case Rol.Barista: return 'barista';
    case Rol.Mozo: return 'mozo';
    case Rol.Cliente: return 'cliente';
  }
}

export const sesionQueryResolvers: Pick<QueryResolvers, 'yo'> = {
  yo: (_parent, _args, ctx) => {
    if (!ctx.usuario) return null;
    return { id: ctx.usuario.id, usuario: ctx.usuario.username, rol: ctx.usuario.rol };
  },
};

export const sesionMutationResolvers: Pick<MutationResolvers, 'login' | 'logout'> = {
  login: async (_parent, args, ctx) => {
    verificarCupoIntentoLogin(ctx.ip, args.usuario);
    throw errorNoEncontrado('login pendiente de implementar.');
  },
  logout: () => false,
};

export const usuarioTypeResolvers: UsuarioResolvers = {
  id: (parent) => String(parent.id),
  usuario: (parent) => parent.usuario,
  rol: (parent) => mapearRolDesdeBd(parent.rol),
};
