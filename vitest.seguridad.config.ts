import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup-env.ts'],
    include: ['tests/seguridad-*.test.ts'],
    // Los tests node:test del TP4 (seguridad-login y seguridad-fuerza-bruta) siguen en el
    // repo hasta la rama de cierre, que los migra y los borra. Vitest no puede correrlos.
    exclude: [
      ...configDefaults.exclude,
      'tests/seguridad-login.test.ts',
      'tests/seguridad-fuerza-bruta.test.ts',
    ],
    // Hasta que se mergean las ramas de seguridad no hay tests que correr: no es un error.
    passWithNoTests: true,
    fileParallelism: false,
    testTimeout: 25000,
  },
});
