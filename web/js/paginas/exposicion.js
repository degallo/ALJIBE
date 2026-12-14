// Exposición de 8 minutos: las diapositivas del equipo (imágenes de su PDF) y,
// en el lugar de la 6, una demostración en directo del prototipo de 2 minutos.
// Todo ocurre en esta misma página para no salir de la pantalla completa.
//
// La demostración carga las páginas reales de la web en marcos ocultos al abrir
// la exposición. En cada paso, una «cámara» encuadra la parte que importa,
// las cifras cuentan desde cero y, si toca, se lanza una acción (mover los pesos
// del ranking de artistas) o se dibujan las líneas de un gráfico.
//
//   → Espacio Av Pág: siguiente · ← Re Pág: anterior · Inicio/Fin
//   N: notas · T: cronómetro de 8 minutos · F: pantalla completa
import { datos } from '../nucleo/api.js';
import { el, icono, raiz, reducirMovimiento } from '../nucleo/dom.js';

const ANCHO = 1920;
const ALTO = 1080;
// Ancho al que se maqueta la web dentro del marco (el de un portátil)
const ANCHO_WEB = 1440;
const ZOOM_MAX = 1.9;

let expo;
let diapos = [];
let actual = -1;
const demos = new Map(); // nodo de la diapositiva → { iframe, listo, d }
let temporizadores = [];

// ---------- Piezas ----------

function logo(nombre, clase, alt = '') {
  const img = el('img', clase);
  img.src = raiz() + 'logos/' + nombre;
  img.alt = alt;
  return img;
}

function seccion(d, n, total) {
  const s = el('section', 'diapo diapo--' + d.tipo);
  s.id = 'd' + n;
  s.setAttribute('role', 'group');
  s.setAttribute('aria-roledescription', 'diapositiva');
  s.setAttribute('aria-label', n + ' de ' + total + ': ' + d.etiqueta);
  return s;
}

// El navegador de la demostración: barra con la dirección y el marco con la web
function navegador(d) {
  const nav = el('div', 'navegador');
  const barra = el('div', 'navegador__barra');
  barra.setAttribute('aria-hidden', 'true');
  const puntos = el('span', 'navegador__puntos');
  puntos.append(el('i'), el('i'), el('i'));
  const ruta = d.pagina === 'index.html' ? '' : '/' + d.pagina.replace(/\.html$/, '');
  barra.append(puntos, el('span', 'navegador__url', 'aljibe.es' + ruta));
  const ventana = el('div', 'navegador__ventana');
  // Captura de respaldo: se ve mientras carga la web y si algo falla
  const respaldo = el('img', 'navegador__respaldo');
  respaldo.alt = '';
  respaldo.src = raiz() + 'exposicion/demo/' + d.id + '.webp';
  respaldo.addEventListener('error', () => respaldo.remove());
  const marco = document.createElement('iframe');
  marco.className = 'navegador__web';
  marco.title = 'Prototipo de ALJIBE: ' + d.etiqueta;
  marco.tabIndex = -1;
  marco.setAttribute('aria-hidden', 'true');
  ventana.append(respaldo, marco);
  nav.append(barra, ventana);
  return { nav, marco, ventana };
}

const TIPOS = {
  imagen(d, s) {
    const img = el('img', 'diapo__imagen');
    img.src = raiz() + d.imagen;
    img.alt = d.texto;
    img.decoding = 'async';
    s.appendChild(img);
  },

  // Diapositiva 6 del equipo, con la web en directo en lugar del vídeo
  'demo-portada'(d, s) {
    const cab = el('header', 'demo__cab');
    const t = el('div');
    t.append(el('p', 'demo__seccion', d.seccion), el('h2', 'demo__titular demo__titular--grande', d.titular));
    cab.append(t, logo('aljibe-lockup.svg', 'demo__logo', 'ALJIBE'));
    const { nav, marco, ventana } = navegador(d);
    s.append(cab, nav);
    demos.set(s, { d, marco, ventana, listo: false });
  },

  demo(d, s, i, pasos) {
    const cab = el('header', 'demo__cab');
    const t = el('div');
    const sec = el('p', 'demo__seccion');
    sec.append(el('span', null, '3. Demostración del prototipo web'), el('span', 'demo__paso', String(i).padStart(2, '0') + ' · ' + d.paso));
    t.append(sec, el('h2', 'demo__titular', d.titular));
    const marcas = el('ol', 'demo__pasos');
    marcas.setAttribute('aria-label', 'Paso ' + i + ' de ' + pasos);
    for (let k = 1; k <= pasos; k++) marcas.appendChild(el('li', k === i ? 'actual' : k < i ? 'hecho' : null));
    cab.append(t, marcas);
    const { nav, marco, ventana } = navegador(d);
    s.append(cab, nav);
    demos.set(s, { d, marco, ventana, listo: false });
  }
};

// ---------- La web dentro del marco ----------

function cargar(info) {
  const { d, marco } = info;
  marco.addEventListener('load', () => {
    const doc = marco.contentDocument;
    if (!doc) return;
    // Estilos solo para la demostración: sin el pie, sin el foco del ratón
    const st = doc.createElement('style');
    st.textContent = '.pie, .saltar, .presenta { display: none !important; } html { scrollbar-width: none; } ::-webkit-scrollbar { display: none; }';
    doc.head.appendChild(st);
    // La web se espera a sus datos: se mide cuando ha terminado de pintar
    const medir = () => {
      const alto = Math.min(4000, Math.max(900, doc.documentElement.scrollHeight));
      marco.style.height = alto + 'px';
      info.alto = alto;
    };
    let intentos = 0;
    const esperar = () => {
      const pinto = doc.documentElement.classList.contains('listo') || doc.querySelector(d.planos ? d.planos[0].foco[0] : 'main');
      if ((pinto && doc.fonts.status === 'loaded') || ++intentos > 60) {
        medir();
        info.listo = true;
        info.ventana.classList.add('cargada');
        if (diapos[actual] === marco.closest('.diapo')) activarDemo(diapos[actual], true);
      } else setTimeout(esperar, 100);
    };
    setTimeout(esperar, 150);
  });
  marco.src = raiz() + d.pagina;
}

// Rectángulo que ocupan varios elementos, en coordenadas de la página
function zona(doc, selectores) {
  let r = null;
  for (const sel of selectores) {
    const n = doc.querySelector(sel);
    if (!n) continue;
    const b = n.getBoundingClientRect();
    const y = b.top + doc.documentElement.scrollTop;
    const z = { x: b.left, y, x2: b.right, y2: y + b.height };
    r = r ? { x: Math.min(r.x, z.x), y: Math.min(r.y, z.y), x2: Math.max(r.x2, z.x2), y2: Math.max(r.y2, z.y2) } : z;
  }
  return r;
}

// La cámara: escala y desplaza la web para que la zona llene la ventana
function encuadrar(info, plano) {
  const { marco, ventana } = info;
  const doc = marco.contentDocument;
  if (!doc) return;
  const W = ventana.clientWidth;
  const H = ventana.clientHeight;
  const r = zona(doc, plano.foco) || { x: 0, y: 0, x2: ANCHO_WEB, y2: H };
  const m = 28;
  const rw = r.x2 - r.x + m * 2;
  const rh = r.y2 - r.y + m * 2;
  // Nunca más lejos que la web a lo ancho: así no quedan franjas vacías a los lados
  const s = Math.max(W / ANCHO_WEB, Math.min(W / rw, H / rh, ZOOM_MAX));
  let tx = (W - rw * s) / 2 - (r.x - m) * s;
  // Si la zona no cabe de alto, se ve desde arriba (el titular y la cifra principal)
  let ty = rh * s > H ? -(r.y - m) * s : (H - rh * s) / 2 - (r.y - m) * s;
  // Sin enseñar lo que queda fuera de la página
  tx = ANCHO_WEB * s >= W ? Math.min(0, Math.max(W - ANCHO_WEB * s, tx)) : (W - ANCHO_WEB * s) / 2;
  ty = Math.min(0, Math.max(H - (info.alto || H) * s, ty));
  marco.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${s.toFixed(4)})`;
}

// Plano general: la web a lo ancho de la ventana, desde arriba
function planoGeneral(info) {
  const s = info.ventana.clientWidth / ANCHO_WEB;
  info.marco.style.transform = `translate(0px, 0px) scale(${s.toFixed(4)})`;
}

function despues(ms, fn) {
  temporizadores.push(setTimeout(fn, reducirMovimiento() ? Math.min(ms, 50) : ms));
}

// Cifras que suben desde cero, sin tocar el formato (7.600, 117.000 €, 61 %).
// No cuentan los años (2026), los decimales (13,4 €) ni las horas (12:00).
const CIFRA = /^(\s*[−–+-]?)(\d{1,3}(?:\.\d{3})+|\d{1,3})(\s*(?:[\u00a0\u202f ]?[€%])?\s*)$/;
function contarEn(doc, selector) {
  if (reducirMovimiento()) return;
  const vista = doc.defaultView;
  doc.querySelectorAll(selector).forEach((raizNodo) => {
    const recorrer = doc.createTreeWalker(raizNodo, NodeFilter.SHOW_TEXT);
    const textos = [];
    while (recorrer.nextNode()) if (CIFRA.test(recorrer.currentNode.nodeValue)) textos.push(recorrer.currentNode);
    textos.forEach((t) => {
      const final = t.nodeValue;
      const m = final.match(CIFRA);
      const meta = Number(m[2].replace(/\./g, ''));
      if (!meta) return;
      const t0 = vista.performance.now() + 350;
      const paso = (ts) => {
        const k = Math.max(0, Math.min(1, (ts - t0) / 1300));
        const v = Math.round(meta * (1 - Math.pow(1 - k, 3)));
        t.nodeValue = k < 1 ? m[1] + String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + m[3] : final;
        if (k < 1) vista.requestAnimationFrame(paso);
      };
      vista.requestAnimationFrame(paso);
    });
  });
}

// Las líneas de un gráfico se dibujan de izquierda a derecha
function trazarEn(doc, selector) {
  if (reducirMovimiento()) return;
  doc.querySelectorAll(selector).forEach((linea, k) => {
    if (!linea.getTotalLength || linea.getAttribute('fill') && linea.getAttribute('fill') !== 'none') return;
    // Las discontinuas (referencia y previsión) aparecen después de la línea real
    if (linea.getAttribute('stroke-dasharray')) {
      linea.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, delay: 1700, easing: 'ease-out', fill: 'backwards' });
      return;
    }
    const largo = linea.getTotalLength();
    if (!largo) return;
    linea.animate([{ strokeDasharray: largo + ' ' + largo, strokeDashoffset: largo }, { strokeDasharray: largo + ' ' + largo, strokeDashoffset: 0 }],
      { duration: 1800, delay: 300 + k * 250, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'backwards' });
  });
}

// Programación: el deslizador de un criterio sube poco a poco y el ranking se reordena
function moverPeso(doc, id, hasta) {
  const r = doc.getElementById('peso-' + id);
  if (!r) return;
  const desde = Number(r.value);
  const pasos = 12;
  for (let k = 1; k <= pasos; k++) {
    despues(2400 + k * 260, () => {
      r.value = String(Math.round(desde + ((hasta - desde) * k) / pasos));
      r.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }
}

function activarDemo(s, recienCargada = false) {
  const info = demos.get(s);
  if (!info || !info.listo) return;
  const { d, marco } = info;
  const doc = marco.contentDocument;
  if (d.tipo === 'demo-portada') { planoGeneral(info); return; }
  const planos = d.planos || [];
  // Entra con un plano general y la cámara se acerca enseguida
  if (!recienCargada) {
    marco.classList.add('sin-transicion');
    planoGeneral(info);
    void marco.offsetWidth;
    marco.classList.remove('sin-transicion');
  }
  planos.forEach((p, k) => despues(k === 0 ? 450 : p.tras || 4000, () => encuadrar(info, p)));
  if (d.contar) despues(500, () => contarEn(doc, d.contar));
  if (d.trazar) despues(500, () => trazarEn(doc, d.trazar));
  if (d.accion === 'pesos') moverPeso(doc, 'local', 75);
}

function pararDemo(s) {
  const info = demos.get(s);
  if (!info || !info.listo) return;
  const doc = info.marco.contentDocument;
  if (info.d.accion === 'pesos') {
    const b = doc && doc.getElementById('restablecer');
    if (b) b.click();
  }
}

// ---------- Navegación ----------

function escalar() {
  const e = Math.min(window.innerWidth / ANCHO, window.innerHeight / ALTO);
  document.documentElement.style.setProperty('--escala', e.toFixed(4));
}

function ir(n) {
  n = Math.max(0, Math.min(diapos.length - 1, n));
  if (n === actual) return;
  temporizadores.forEach(clearTimeout);
  temporizadores = [];
  document.getElementById('escenario').dataset.dir = n >= actual ? 'adelante' : 'atras';
  const anterior = diapos[actual];
  if (anterior) {
    pararDemo(anterior);
    anterior.classList.add('sale');
    setTimeout(() => anterior.classList.remove('sale'), 700);
  }
  diapos.forEach((s, i) => {
    const activa = i === n;
    s.classList.toggle('activa', activa);
    s.setAttribute('aria-hidden', String(!activa));
    s.inert = !activa;
  });
  diapos[n].classList.remove('sale');
  actual = n;
  activarDemo(diapos[n]);
  const d = expo.diapositivas[n];
  const numero = numeroVisible(n);
  document.getElementById('contador').textContent = numero + '/' + totalVisible();
  document.getElementById('progreso').style.setProperty('--p', (n + 1) / diapos.length);
  document.getElementById('notas').textContent = d.nota;
  document.getElementById('anuncio').textContent = 'Diapositiva ' + numero + ': ' + d.etiqueta;
  document.getElementById('anterior').disabled = n === 0;
  document.getElementById('siguiente').disabled = n === diapos.length - 1;
  document.title = d.etiqueta + ' · Exposición ALJIBE';
  history.replaceState(null, '', '#' + (n + 1));
}

// Los pasos de la demostración cuentan como la diapositiva 6 (6.1, 6.2…)
function numeroVisible(n) {
  let num = 0;
  let sub = 0;
  for (let i = 0; i <= n; i++) {
    if (expo.diapositivas[i].tipo === 'demo') sub++;
    else { num++; sub = 0; }
  }
  return sub ? num + '.' + sub : String(num);
}
function totalVisible() {
  return expo.diapositivas.filter((d) => d.tipo !== 'demo').length;
}

function alternarNotas() {
  const notas = document.getElementById('notas');
  notas.hidden = !notas.hidden;
  document.getElementById('boton-notas').setAttribute('aria-expanded', String(!notas.hidden));
}

function pantallaCompleta() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  else document.exitFullscreen?.();
}

// Cronómetro: cuenta atrás de 8 minutos; al pasarse, muestra el exceso con signo
let reloj = null;
let inicio = 0;
function minutos(seg) {
  const abs = Math.abs(seg);
  return (seg < 0 ? '+' : '') + Math.floor(abs / 60) + ':' + String(abs % 60).padStart(2, '0');
}
function pintarReloj() {
  const resto = expo.duracionSegundos - Math.floor((Date.now() - inicio) / 1000);
  document.getElementById('reloj-texto').textContent = minutos(resto);
  document.getElementById('reloj').classList.toggle('pasado', resto < 0);
}
function alternarReloj() {
  const b = document.getElementById('reloj');
  if (reloj) {
    clearInterval(reloj);
    reloj = null;
    b.setAttribute('aria-pressed', 'false');
    b.classList.remove('pasado');
    document.getElementById('reloj-texto').textContent = minutos(expo.duracionSegundos);
    return;
  }
  inicio = Date.now();
  reloj = setInterval(pintarReloj, 250);
  b.setAttribute('aria-pressed', 'true');
  pintarReloj();
}

// Los mandos se apartan cuando no se usa el ratón, para no tapar la diapositiva
let reposo;
function despertar() {
  const m = document.getElementById('controles');
  m.classList.remove('mandos--reposo');
  clearTimeout(reposo);
  reposo = setTimeout(() => {
    if (!m.contains(document.activeElement) && document.getElementById('notas').hidden) m.classList.add('mandos--reposo');
  }, 2500);
}

function teclas(e) {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const enBoton = e.target.closest && e.target.closest('button, a');
  const k = e.key;
  if (['ArrowRight', 'PageDown', 'ArrowDown'].includes(k) || (k === ' ' && !enBoton)) { e.preventDefault(); ir(actual + 1); }
  else if (['ArrowLeft', 'PageUp', 'ArrowUp'].includes(k)) { e.preventDefault(); ir(actual - 1); }
  else if (k === 'Home') { e.preventDefault(); ir(0); }
  else if (k === 'End') { e.preventDefault(); ir(diapos.length - 1); }
  else if (k === 'n' || k === 'N') { e.preventDefault(); alternarNotas(); }
  else if (k === 't' || k === 'T') { e.preventDefault(); alternarReloj(); }
  else if (k === 'f' || k === 'F') { e.preventDefault(); pantallaCompleta(); }
}

function prepararMandos() {
  const poner = (id, ico) => document.getElementById(id).prepend(icono(ico));
  poner('salir', 'inicio');
  poner('anterior', 'izquierda');
  poner('siguiente', 'derecha');
  poner('boton-notas', 'notas');
  poner('completa', 'ampliar');
  poner('pdf', 'descarga');
  document.getElementById('pdf').href = raiz() + expo.pdf;
  document.getElementById('reloj-texto').textContent = minutos(expo.duracionSegundos);
  document.getElementById('anterior').addEventListener('click', () => ir(actual - 1));
  document.getElementById('siguiente').addEventListener('click', () => ir(actual + 1));
  document.getElementById('boton-notas').addEventListener('click', alternarNotas);
  document.getElementById('reloj').addEventListener('click', alternarReloj);
  document.getElementById('completa').addEventListener('click', pantallaCompleta);
  document.addEventListener('keydown', teclas);
  document.addEventListener('pointermove', despertar);
  // Clic en la diapositiva: los dos tercios de la derecha avanzan, el resto retrocede
  document.getElementById('escenario').addEventListener('click', (e) => {
    if (e.target.closest('a, button')) return;
    ir(e.clientX > window.innerWidth / 3 ? actual + 1 : actual - 1);
  });
  let x0 = null;
  document.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) ir(actual + (dx < 0 ? 1 : -1));
    x0 = null;
  });
  despertar();
}

async function iniciar() {
  document.documentElement.classList.add('js-anima');
  try {
    expo = await datos('exposicion');
    const escenario = document.getElementById('escenario');
    const total = expo.diapositivas.length;
    const pasos = expo.diapositivas.filter((d) => d.tipo === 'demo').length;
    let paso = 0;
    expo.diapositivas.forEach((d, i) => {
      const s = seccion(d, i + 1, total);
      if (d.tipo === 'demo') paso++;
      TIPOS[d.tipo](d, s, paso, pasos);
      escenario.appendChild(s);
      diapos.push(s);
    });
    escalar();
    window.addEventListener('resize', () => {
      escalar();
      const s = diapos[actual];
      const info = demos.get(s);
      if (info && info.listo) activarDemo(s, true);
    });
    prepararMandos();
    const n = Number(location.hash.slice(1)) || 1;
    ir(n - 1);
    // La web de la demostración se carga en segundo plano, una página tras otra
    [...demos.values()].forEach((info, k) => setTimeout(() => cargar(info), 300 + k * 400));
  } catch (err) {
    const p = el('p', 'sin-js', 'No se ha podido cargar la exposición. ' + err.message + ' Usa el PDF de emergencia: ' + raiz() + 'descargas/aljibe-exposicion-emergencia.pdf');
    document.getElementById('escenario').appendChild(p);
  }
  document.documentElement.classList.add('listo');
}

iniciar();
