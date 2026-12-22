import path from 'path';
import express, { type Express } from 'express';
import helmet from 'helmet';

import config from './config';
import { registrarRutaGraphQL, type OpcionesServidorGraphQL } from './graphql/servidor';
import { emitirTokenCsrf, validarCsrf } from './middleware/csrf';
import { manejadorErrores, rutaNoEncontrada } from './middleware/errores';
import imagenesRoutes from './routes/imagenes.routes';

export function crearAplicacion(opcionesGraphQL: OpcionesServidorGraphQL = {}): Express {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          imgSrc: ["'self'", 'data:'],
          upgradeInsecureRequests: null,
        },
      },
    })
  );

  registrarRutaGraphQL(app, opcionesGraphQL);

  app.use('/uploads', express.static(config.uploadsDir));
  app.use(express.static(path.join(__dirname, 'public')));

  app.get('/api/salud', (_req, res) => {
    res.json({ ok: true, servicio: 'cafeteria-origen', hora: new Date().toISOString() });
  });

  app.get('/api/csrf-token', emitirTokenCsrf);
  app.use('/api', validarCsrf);

  app.use('/api/admin', imagenesRoutes);

  app.use('/api', rutaNoEncontrada);
  app.use(manejadorErrores);

  return app;
}

const app = crearAplicacion();
export default app;
