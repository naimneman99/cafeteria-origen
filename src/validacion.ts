/**
 * Validación de entrada en el servidor.
 *
 * El cuerpo de una petición llega como `any`: los tipos de TypeScript no lo
 * controlan en ejecución y la validación del HTML se saltea con el devtools.
 * Cada función comprueba tipo, longitud o rango contra una lista blanca y
 * devuelve el valor ya limpio, o lanza un ErrorValidacion (HTTP 400).
 */

import type { ErrorHttp } from './tipos';

export class ErrorValidacion extends Error implements ErrorHttp {
  status = 400;
}

/** Texto de `min` a `max` caracteres (sin contar espacios de los bordes). */
export function texto(valor: unknown, campo: string, min: number, max: number, formato?: RegExp): string {
  if (typeof valor !== 'string') {
    throw new ErrorValidacion(`El campo ${campo} tiene que ser un texto.`);
  }
  const limpio = valor.trim();
  if (limpio.length < min || limpio.length > max) {
    throw new ErrorValidacion(`El campo ${campo} tiene que tener entre ${min} y ${max} caracteres.`);
  }
  if (formato && !formato.test(limpio)) {
    throw new ErrorValidacion(`El campo ${campo} tiene caracteres no permitidos.`);
  }
  return limpio;
}

/** Número entero entre `min` y `max`. No convierte textos: "2" se rechaza. */
export function entero(valor: unknown, campo: string, min: number, max: number): number {
  if (typeof valor !== 'number' || !Number.isInteger(valor)) {
    throw new ErrorValidacion(`El campo ${campo} tiene que ser un número entero.`);
  }
  if (valor < min || valor > max) {
    throw new ErrorValidacion(`El campo ${campo} tiene que estar entre ${min} y ${max}.`);
  }
  return valor;
}
