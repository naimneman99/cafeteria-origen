import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express from 'express';
import config from '../config';
import { requiereRol, requiereSesion } from '../middleware/auth';

const router = express.Router();

// Lista blanca de extensiones de imagen y límite de tamaño de 2 MB (falla 10 del TP4).
const EXTENSIONES_PERMITIDAS: Record<string, string[]> = {
  '.png': ['image/png'],
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.webp': ['image/webp'],
};

const MAX_BYTES_ARCHIVO = 2 * 1024 * 1024;

function detectarTipoImagen(buf: Buffer): string | null {
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

/**
 * POST /api/admin/imagenes
 * Única ruta REST de negocio conservada para subida segura de imágenes del panel.
 */
// El cuerpo se lee recién después de validar sesión y rol, con un límite propio (4 MB en base64).
const protecciones = [requiereSesion, requiereRol('admin'), express.json({ limit: '4mb' })];

router.post('/imagenes', ...protecciones, (req, res, next) => {
  try {
    const { nombre, contenidoBase64 } = req.body || {};

    if (
      typeof nombre !== 'string' ||
      typeof contenidoBase64 !== 'string' ||
      !nombre ||
      !contenidoBase64
    ) {
      return res.status(400).json({ error: 'Falta el archivo.' });
    }

    const nombreBase = path.basename(nombre);
    const ext = path.extname(nombreBase).toLowerCase();
    const mimesPermitidos = EXTENSIONES_PERMITIDAS[ext];

    if (!mimesPermitidos) {
      return res.status(400).json({ error: 'Tipo de archivo no permitido.' });
    }

    const buffer = Buffer.from(contenidoBase64, 'base64');
    if (buffer.length === 0 || buffer.length > MAX_BYTES_ARCHIVO) {
      return res.status(400).json({ error: 'Tamaño de archivo inválido.' });
    }

    const tipoReal = detectarTipoImagen(buffer);
    if (!tipoReal || !mimesPermitidos.includes(tipoReal)) {
      return res
        .status(400)
        .json({ error: 'El contenido del archivo no coincide con una imagen válida.' });
    }

    const carpetaBase = path.resolve(config.uploadsDir);
    fs.mkdirSync(carpetaBase, { recursive: true });

    const nombreSeguro = `${crypto.randomBytes(16).toString('hex')}${ext}`;
    const destino = path.resolve(carpetaBase, nombreSeguro);

    if (!destino.startsWith(carpetaBase + path.sep)) {
      return res.status(400).json({ error: 'Ruta de destino inválida.' });
    }

    fs.writeFileSync(destino, buffer);

    return res.json({
      mensaje: 'Archivo subido.',
      url: `/uploads/${nombreSeguro}`,
      bytes: buffer.length,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
