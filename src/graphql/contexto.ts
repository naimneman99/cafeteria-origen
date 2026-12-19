import type { Request, Response } from 'express';
import { obtenerSesion } from '../middleware/sesion';
import type { UsuarioSesion } from '../tipos';
import { crearLoaders, type Loaders } from './loaders';

export interface GraphQLContext {
  req?: Request;
  res?: Response;
  usuario: UsuarioSesion | null;
  loaders: Loaders;
  ip: string;
}

export function crearContextoHttp(req: Request, res: Response): GraphQLContext {
  const sesion = obtenerSesion(req);
  const ip = req.ip || req.socket?.remoteAddress || '127.0.0.1';
  return {
    req,
    res,
    usuario: sesion ? sesion.usuario : null,
    loaders: crearLoaders(),
    ip,
  };
}

export function crearContextoTest(
  usuario: UsuarioSesion | null = null,
  ip = '127.0.0.1'
): GraphQLContext {
  return {
    usuario,
    loaders: crearLoaders(),
    ip,
  };
}
