// PDF de emergencia de la exposición, por si la web no funciona en clase.
// Junta las diapositivas originales del equipo (docs/exposicion/presentacion-aljibe.pdf)
// y, en el lugar de la 6, la demostración capturada de la web en directo, con una
// o dos páginas por paso. De paso guarda esas capturas en exposicion/demo/, que la
// exposición enseña mientras carga cada página de la web.
//
// Uso, con el servidor en marcha (npm start):
//   node servidor/exportar-pdf.js [url] [salida]
// Necesita Playwright con Chromium y las utilidades de Poppler (pdfseparate y pdfunite).
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const aqui = dirname(fileURLToPath(import.meta.url));
const web = join(aqui, '..');
const url = process.argv[2] || 'http://localhost:8080/presentacion.html';
const salida = process.argv[3] || join(web, 'descargas', 'aljibe-exposicion-emergencia.pdf');
const original = join(web, '..', 'docs', 'exposicion', 'presentacion-aljibe.pdf');
const expo = JSON.parse(readFileSync(join(web, 'datos', 'exposicion.json'), 'utf8'));
const tmp = mkdtempSync(join(tmpdir(), 'aljibe-pdf-'));
mkdirSync(join(web, 'exposicion', 'demo'), { recursive: true });

// 1. Capturas de la demostración, ya terminada cada animación
const navegador = await chromium.launch();
const ctx = await navegador.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
const pagina = await ctx.newPage();
await pagina.goto(url, { waitUntil: 'networkidle' });
await pagina.evaluate(() => document.fonts.ready);
await pagina.waitForFunction(() => document.querySelectorAll('.navegador__ventana').length > 0
  && [...document.querySelectorAll('.navegador__ventana')].every((v) => v.classList.contains('cargada')), null, { timeout: 60000 });
// Los mandos y la barra de progreso no salen en las capturas
await pagina.addStyleTag({ content: '.mandos, .progreso-diapo { display: none !important; }' });

// En un PDF no hay animación: cada paso se enseña en los momentos que importan
// (milisegundos desde que entra el paso). Así, al pasar páginas, la demostración
// se ve avanzar: la cifra, el detalle, el antes y el después.
const MOMENTOS = {
  demo: [2500],
  'demo-pasado': [3500],
  'demo-prevision': [3500, 9500],
  'demo-radar': [4200, 11500],
  'demo-programacion': [2100, 8500],
  'demo-sala': [3500]
};

const capturas = [];
for (let i = 0; i < expo.diapositivas.length; i++) {
  const d = expo.diapositivas[i];
  if (i > 0) await pagina.keyboard.press('ArrowRight');
  if (!d.tipo.startsWith('demo')) continue;
  const t0 = Date.now();
  const diapo = pagina.locator('.diapo.activa');
  const momentos = MOMENTOS[d.id] || [12000];
  for (const [k, ms] of momentos.entries()) {
    await pagina.waitForTimeout(Math.max(0, t0 + ms - Date.now()));
    const jpg = join(tmp, `${d.id}-${k}.jpg`);
    await diapo.screenshot({ path: jpg, type: 'jpeg', quality: 88 });
    capturas.push(jpg);
    // La última captura de cada paso es también la de respaldo de la web
    if (k === momentos.length - 1) {
      await diapo.locator('.navegador__ventana').screenshot({ path: join(tmp, d.id + '.png') });
      execFileSync('convert', [join(tmp, d.id + '.png'), '-quality', '82', join(web, 'exposicion', 'demo', d.id + '.webp')]);
    }
  }
  console.log('Capturas:', d.id, momentos.length);
}

// 2. Esas capturas, una por página del mismo tamaño que las diapositivas (1440 × 810 pt)
const html = '<!doctype html><style>@page{size:1920px 1080px;margin:0}body{margin:0}img{display:block;width:1920px;height:1080px;break-after:page}</style>'
  + capturas.map((c) => `<img src="data:image/jpeg;base64,${readFileSync(c).toString('base64')}">`).join('');
const hoja = await ctx.newPage();
await hoja.setContent(html, { waitUntil: 'load' });
const demoPdf = join(tmp, 'demo.pdf');
await hoja.pdf({ path: demoPdf, width: '1920px', height: '1080px', printBackground: true });
await navegador.close();

// 3. Las diapositivas del equipo que usa la exposición, con la demostración en el lugar de la 6
execFileSync('pdfseparate', [original, join(tmp, 'p-%d.pdf')]);
const demoPaginas = join(tmp, 'demo-%d.pdf');
execFileSync('pdfseparate', [demoPdf, demoPaginas]);
// Cada diapositiva de imagen sale de su página del PDF original (exposicion/d03.webp → página 3)
const original_ = (d) => join(tmp, `p-${Number(d.imagen.match(/d(\d+)\./)[1])}.pdf`);
const demoPrimera = expo.diapositivas.findIndex((d) => d.tipo.startsWith('demo'));
const imagenes = expo.diapositivas.filter((d) => d.tipo === 'imagen');
const partes = imagenes.filter((d) => expo.diapositivas.indexOf(d) < demoPrimera).map(original_)
  .concat(capturas.map((_, k) => join(tmp, `demo-${k + 1}.pdf`)))
  .concat(imagenes.filter((d) => expo.diapositivas.indexOf(d) > demoPrimera).map(original_));
execFileSync('pdfunite', [...partes, salida]);
rmSync(tmp, { recursive: true, force: true });
console.log(`PDF de emergencia con ${partes.length} páginas guardado en ${salida}`);
