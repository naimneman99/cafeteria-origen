import { spawn } from 'child_process';

/**
 * Servicio de verificación de conectividad con lista blanca estricta y ejecución
 * sin shell (previene inyección de comandos, falla 20 del TP4).
 */
export const HOSTS_PERMITIDOS_WHITELIST = new Set([
  'localhost',
  '127.0.0.1',
  'db',
  'postgres',
  'example.com',
]);

const PATRON_HOST_SEGURO = /^[a-zA-Z0-9.-]{1,253}$/;

export function esHostPermitido(host: string): boolean {
  return PATRON_HOST_SEGURO.test(host) && HOSTS_PERMITIDOS_WHITELIST.has(host);
}

export function probarPingSeguro(host: string): Promise<boolean> {
  if (!esHostPermitido(host)) {
    throw new Error('Host fuera de la lista blanca.');
  }

  const args = process.platform === 'win32' ? ['-n', '1', host] : ['-c', '1', host];

  return new Promise((resolve) => {
    const child = spawn('ping', args, { shell: false });
    let finalizado = false;

    const timer = setTimeout(() => {
      if (!finalizado) {
        finalizado = true;
        child.kill('SIGKILL');
        resolve(false);
      }
    }, 3000);

    child.on('error', () => {
      clearTimeout(timer);
      if (!finalizado) {
        finalizado = true;
        resolve(false);
      }
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      if (!finalizado) {
        finalizado = true;
        resolve(code === 0);
      }
    });
  });
}
