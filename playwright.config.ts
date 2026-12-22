import os from 'os';
import path from 'path';
import { defineConfig } from '@playwright/test';
// Mismos valores de prueba que Vitest: base en memoria, sin Docker ni .env.
import './tests/setup-env';

const PUERTO = 3100;
process.env.PORT = String(PUERTO);
process.env.UPLOADS_DIR = path.join(os.tmpdir(), 'origen-e2e-uploads');

export default defineConfig({
  testDir: './e2e',
  // resetear borra la base entera: dos tests a la vez se pisarían.
  workers: 1,
  use: { baseURL: `http://localhost:${PUERTO}` },
  webServer: {
    command: 'node --import tsx src/server.ts',
    url: `http://localhost:${PUERTO}/api/salud`,
    reuseExistingServer: false,
  },
});
