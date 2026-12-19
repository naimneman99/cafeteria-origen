import type { ProductoConPrecio, Rol } from '../tipos';

export type ProductoModel = ProductoConPrecio;

export interface MesaModel {
  id: number;
  numero: number;
}

export interface ItemPedidoModel {
  productoId: number;
  cantidad: number;
  precioUnitario: number;
  producto?: ProductoModel;
}

export interface PedidoModel {
  id: number;
  mesaNumero: number | null;
  estado: string;
  total: number;
  creadoEn: string;
  items?: ItemPedidoModel[];
}

export interface ResenaModel {
  id: number;
  autor: string;
  texto: string;
  puntaje: number;
  creadaEn: string;
}

export interface UsuarioModel {
  id: number;
  usuario: string;
  rol: Rol;
}
