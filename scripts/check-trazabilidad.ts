/**
 * check:trazabilidad — verifica la cadena spec → tarea → test de cada cambio OpenSpec.
 *
 * Para cada cambio (activo en openspec/changes/<cambio>/ o archivado en
 * openspec/changes/archive/<fecha>-<cambio>/):
 *   1. Cada escenario `#### Scenario: CA-N ...` de sus specs tiene al menos una tarea
 *      en tasks.md que lo nombra junto con el archivo de test que lo cubre.
 *   2. Ninguna tarea nombra un CA que no exista en la spec.
 *   3. Si el cambio está archivado (ya implementado): todas las tareas están tildadas,
 *      el archivo de test existe y contiene un test cuyo nombre empieza con `CA-N`.
 */
import fs from 'fs';
import path from 'path';

const RAIZ = process.cwd();
const DIR_CAMBIOS = path.join(RAIZ, 'openspec', 'changes');
const DIR_ARCHIVO = path.join(DIR_CAMBIOS, 'archive');

interface Cambio {
  nombre: string;
  dir: string;
  archivado: boolean;
}

interface Tarea {
  linea: number;
  tildada: boolean;
  criterios: string[];
  tests: string[];
}

function listarDirectorios(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
}

function listarCambios(): Cambio[] {
  const activos = listarDirectorios(DIR_CAMBIOS)
    .filter((n) => n !== 'archive')
    .map((n) => ({ nombre: n, dir: path.join(DIR_CAMBIOS, n), archivado: false }));
  const archivados = listarDirectorios(DIR_ARCHIVO).map((n) => ({
    nombre: n.replace(/^\d{4}-\d{2}-\d{2}-/, ''),
    dir: path.join(DIR_ARCHIVO, n),
    archivado: true,
  }));
  return [...activos, ...archivados];
}

function archivosSpec(dirCambio: string): string[] {
  const raiz = path.join(dirCambio, 'specs');
  const encontrados: string[] = [];
  const recorrer = (dir: string): void => {
    if (!fs.existsSync(dir)) return;
    for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) {
      const ruta = path.join(dir, entrada.name);
      if (entrada.isDirectory()) recorrer(ruta);
      else if (entrada.name === 'spec.md') encontrados.push(ruta);
    }
  };
  recorrer(raiz);
  return encontrados;
}

function criteriosDeSpec(rutas: string[]): string[] {
  const criterios: string[] = [];
  for (const ruta of rutas) {
    const texto = fs.readFileSync(ruta, 'utf8');
    for (const m of texto.matchAll(/^####\s+Scenario:\s+(CA-\d+)\b/gm)) {
      criterios.push(m[1]);
    }
  }
  return criterios;
}

function leerTareas(dirCambio: string): Tarea[] {
  const ruta = path.join(dirCambio, 'tasks.md');
  if (!fs.existsSync(ruta)) return [];
  return fs
    .readFileSync(ruta, 'utf8')
    .split('\n')
    .map((texto, i) => ({ texto, linea: i + 1 }))
    .filter(({ texto }) => /^\s*- \[[ xX]\]/.test(texto))
    .map(({ texto, linea }) => ({
      linea,
      tildada: /^\s*- \[[xX]\]/.test(texto),
      criterios: [...texto.matchAll(/\bCA-\d+\b/g)].map((m) => m[0]),
      tests: [...texto.matchAll(/`((?:tests|e2e)\/[^`]+\.ts)`/g)].map((m) => m[1]),
    }));
}

function testNombraCriterio(rutaTest: string, criterio: string): boolean {
  const absoluta = path.join(RAIZ, rutaTest);
  if (!fs.existsSync(absoluta)) return false;
  const codigo = fs.readFileSync(absoluta, 'utf8');
  const patron = new RegExp(`\\b(?:it|test)(?:\\.each\\([^()]*\\))?\\(\\s*['"\`]${criterio}\\b`);
  return patron.test(codigo);
}

function verificarCambio(cambio: Cambio): string[] {
  const errores: string[] = [];
  const etiqueta = `${cambio.nombre}${cambio.archivado ? ' (archivado)' : ''}`;
  const criterios = criteriosDeSpec(archivosSpec(cambio.dir));
  const tareas = leerTareas(cambio.dir);

  if (criterios.length === 0) {
    errores.push(`${etiqueta}: la spec no tiene escenarios "#### Scenario: CA-N".`);
    return errores;
  }

  const repetidos = criterios.filter((c, i) => criterios.indexOf(c) !== i);
  for (const c of new Set(repetidos)) errores.push(`${etiqueta}: ${c} aparece más de una vez en la spec.`);

  for (const criterio of criterios) {
    const cubren = tareas.filter((t) => t.criterios.includes(criterio) && t.tests.length > 0);
    if (cubren.length === 0) {
      errores.push(`${etiqueta}: ${criterio} no tiene una tarea con su archivo de test en tasks.md.`);
      continue;
    }
    if (!cambio.archivado) continue;
    const tests = cubren.flatMap((t) => t.tests);
    if (!tests.some((t) => testNombraCriterio(t, criterio))) {
      errores.push(`${etiqueta}: ningún test de ${tests.join(', ')} se llama "${criterio}: ...".`);
    }
  }

  for (const tarea of tareas) {
    for (const c of tarea.criterios) {
      if (!criterios.includes(c)) {
        errores.push(`${etiqueta}: tasks.md:${tarea.linea} nombra ${c}, que no está en la spec.`);
      }
    }
    if (cambio.archivado && !tarea.tildada) {
      errores.push(`${etiqueta}: tasks.md:${tarea.linea} está archivado con la tarea sin tildar.`);
    }
  }
  return errores;
}

function main(): void {
  const cambios = listarCambios();
  if (cambios.length === 0) {
    console.error('No hay cambios OpenSpec en openspec/changes/.');
    process.exit(1);
  }
  const errores = cambios.flatMap(verificarCambio);
  for (const cambio of cambios) {
    const n = criteriosDeSpec(archivosSpec(cambio.dir)).length;
    console.log(`  ${cambio.archivado ? '✔' : '…'} ${cambio.nombre}: ${n} criterio(s)`);
  }
  if (errores.length > 0) {
    console.error(`\n✗ Trazabilidad incompleta (${errores.length}):`);
    for (const e of errores) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log(`\n✔ Trazabilidad spec → tarea → test completa en ${cambios.length} cambio(s).`);
}

main();
