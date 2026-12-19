import path from 'path';
import express, { type Express } from 'express';
import helmet from 'helmet';

import config from './config';
import { registrarRutaGraphQL, type OpcionesServidorGraphQL } from './graphql/servidor';
import { emitirTokenCsrf, validarCsrf } from './middleware/csrf';
import { manejadorErrores, rutaNoEncontrada } from './middleware/errores';
import imagenesRoutes from './routes/imagenes.routes';
import authRoutes from './routes/auth.routes';
import productosRoutes from './routes/productos.routes';
import pedidosRoutes from './routes/pedidos.routes';
import reportesRoutes from './routes/reportes.routes';
import comentariosRoutes from './routes/comentarios.routes';
import adminRoutes from './routes/admin.routes';
import debugRoutes from './routes/debug.routes';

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

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.use('/uploads', express.static(config.uploadsDir));
  app.use(express.static(path.join(__dirname, 'public')));

  app.get('/api/salud', (_req, res) => {
    res.json({ ok: true, servicio: 'cafeteria-origen', hora: new Date().toISOString() });
  });

  app.get('/api/csrf-token', emitirTokenCsrf);
  app.use('/api', validarCsrf);

  app.use('/api/admin', imagenesRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/productos', productosRoutes);
  app.use('/api/pedidos', pedidosRoutes);
  app.use('/api/reportes', reportesRoutes);
  app.use('/api/comentarios', comentariosRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/_diagnostico', debugRoutes);

  app.use('/api', rutaNoEncontrada);
  app.use(manejadorErrores);

  return app;
}

const app = crearAplicacion();
export default app;
