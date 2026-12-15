# Web del prototipo de ALJIBE

Web completa del prototipo con las cuatro pantallas (Inicio, Servicios, Fiesta del Vino y Decisiones), los entregables de cada servicio para el Ayuntamiento de Alhama de Granada y un modo presentación para la clase.

## Cómo verla

Con servidor (recomendado, activa la API):

```
cd web
npm start            # http://localhost:8080
npm test             # 17 pruebas: cálculos y API
```

Necesita Node 18 o superior y no instala dependencias.

Sin servidor: la carpeta `web/` funciona también como web estática (GitHub Pages, cualquier alojamiento o la página publicada en claude.ai). En ese caso los cálculos se hacen en el navegador y lo que se registra en la Agenda o en el formulario de contacto se guarda solo en ese navegador. El pie de cada página indica en qué modo está.

No se puede abrir con doble clic (`file://`), porque el navegador bloquea la lectura de los JSON.

### Publicada en GitHub Pages

La web está en **https://degallo.github.io/ALJIBE/**. El flujo `.github/workflows/pages.yml` la vuelve a publicar cada vez que cambia `web/` en `main`, después de pasar las pruebas (si fallan, no se publica). Deja fuera el servidor, las pruebas y las capturas. También se puede lanzar a mano desde **Actions → Publicar la web en GitHub Pages → Run workflow**.

## Presentar en clase

- Pulsa **P** o el botón **Presentar en clase** de la barra lateral.
- **→**, **Espacio** o **Av Pág** avanzan; **←** o **Re Pág** retroceden. Funciona con mandos de presentación.
- **N** muestra las notas para quien presenta; **F** pone pantalla completa; **−** y **+** (teclas o botones de la barra) cambian el tamaño y **0** lo devuelve al de partida; **Esc** sale.
- Son 18 pasos que recorren la web de principio a fin y resaltan cada sección. En el paso del conteo, el día de la fiesta se reproduce solo.
- **Modo proyector:** al presentar, la web se amplía según el ancho de la pantalla (1,2 veces en un proyector Full HD; en portátiles de 1.366 px no se amplía) y oculta la barra lateral, las pestañas y el pie, para que se lea desde el fondo del aula. Al salir vuelve a su tamaño. El ajuste con − / + se recuerda en ese equipo.
- El guion completo está en `docs/guion-presentacion.md` y los pasos en `datos/presentacion.json`.

## Exposición

`presentacion.html` (botón **Exposición** en Inicio y en la barra lateral) es la exposición de 8 minutos: las diapositivas del equipo (`docs/exposicion/presentacion-aljibe.pdf`, en `exposicion/` como imágenes, sin el índice) y, en el lugar de la 6, **una demostración en directo del prototipo de 2 minutos**. Todo pasa en la misma página, así que no se sale de la pantalla completa.

- **La demostración:** la diapositiva 6 enseña la web real dentro del navegador de vuestro diseño. Con → se recorren cinco pasos sobre la Fiesta del Vino de Alhama: *Recogemos* (memoria de 2026), *Transformamos* (previsión 2027), *Convertimos* (radar semanal: la línea de 2027 se dibuja y va un 6 % por delante de 2026, con sus alertas), *Programación* (sube el peso de la presencia local y el ranking de artistas se reordena en directo) y *Suscripción* (cuadro de mando de una sala). En cada paso una cámara se acerca a lo que importa y las cifras cuentan desde cero.
- Las páginas de la demostración se cargan en segundo plano al abrir la exposición. Mientras cargan se ve una captura (`exposicion/demo/`), así que nunca queda un hueco vacío.
- **→**, **Espacio**, **Av Pág** o clic avanzan (sirve un mando de presentación); **←**, **Re Pág** o clic en el tercio izquierdo retroceden; en móvil se desliza.
- **N** abre las notas de cada diapositiva, con lo que hay que decir en la demostración; **T** pone en marcha la cuenta atrás de 8:00, que se vuelve naranja y suma con «+» si os pasáis; **F** pantalla completa.
- Guion y tiempos en `datos/exposicion.json` (unos 6 minutos para las diapositivas y 2 para la demostración; una prueba comprueba que cabe).
- **PDF de emergencia:** `descargas/aljibe-exposicion-emergencia.pdf` (también desde el botón de descarga): vuestras diapositivas originales y, en el lugar de la 6, una página por cada paso de la demostración. Si cambia la web, regeneradlo con el servidor en marcha: `npm run pdf` (necesita Playwright con Chromium y Poppler). El mismo comando actualiza las capturas de `exposicion/demo/`.

## Pantallas y entregables

- **Memoria de resultados** (`entregables/memoria.html`): el producto principal. Asistencia de la Fiesta del Vino 2026 contada en los accesos, gasto en los comercios del pueblo y comparación con 2025, con el nivel de evidencia de cada cifra (medido o estimado), el método y el enlace a la siguiente fase (previsión 2027). Textos en `datos/memoria.json`; cifras de `datos/impacto.json` y del histórico de `datos/fiesta-2027.json`.

| Página | Qué es |
| --- | --- |
| `index.html` | Inicio |
| `servicios.html` | Catálogo de servicios, Paquete Fiesta, Agenda ALJIBE (funcional) y formulario de diagnóstico |
| `fiesta-del-vino.html` | Cuadro de mando de la Fiesta del Vino 2027 |
| `decisiones.html` | Panel de decisiones con los tres casos de `docs/diseno-panel-decisiones.md` |
| `entregables/index.html` | Todo lo que recibe el Ayuntamiento, con el calendario del Paquete Fiesta |
| `entregables/informe-pleno.html` | **Entregable principal**: informe para el pleno en 5 hojas A4 (balance 2026, previsión y plan 2027, presupuesto, propuestas de acuerdo). Se imprime o se descarga en PDF (`entregables/descargas/`) |
| `entregables/radar.html` | Radar de temporada: índice semanal de intención frente a 2026 |
| `entregables/programacion.html` | Estudio de programación: ranking de artistas con pesos ajustables y ranking de fechas |
| `entregables/patrocinio.html` | Informe de patrocinio: dossier y calculadora de paquetes |
| `entregables/conteo.html` | Paquete Fiesta: simulación del conteo del día de la fiesta |
| `entregables/sala.html` | Suscripción esencial: cuadro de mando automático (sala de ejemplo) |
| `entregables/simulador.html` | Suscripción avanzada: previsión de demanda y simulador de escenarios |
| `entregables/impacto.html` | Proyectos a medida: informe de impacto con nivel de evidencia |

## Estructura

```
web/
  css/        estilos.css (tokens de marca y base), componentes.css, entregables.css, informe.css
  js/
    nucleo/   formato.js (formato español), calculos.js (lo usan navegador y servidor), api.js, dom.js, iconos.js
    marco.js  barra lateral común, pie con el estado del servidor
    efectos.js, presentacion.js
    paginas/  un módulo por pantalla
  datos/      todos los datos en JSON
  servidor/   servidor.js (sin dependencias)
  pruebas/    node --test
  logos/      copia exacta de marca/logos
```

## API

| Método y ruta | Qué hace |
| --- | --- |
| `GET /api/estado` | Comprueba que el servidor responde |
| `GET /api/datos/:nombre` | Devuelve un JSON de `datos/` |
| `POST /api/decisiones/:caso` | Recalcula un caso con `{ "activas": [...] }` |
| `GET /api/agenda/comprobar?fecha=AAAA-MM-DD` | Eventos, festivos, lluvia y riesgo de una fecha |
| `GET /api/agenda/eventos` y `POST /api/agenda/eventos` | Lista y registra eventos en la Agenda |
| `POST /api/contacto` | Guarda una petición de diagnóstico |

El servidor valida los datos, limita el tamaño de los envíos y el número de envíos por minuto, no publica su propio código ni lo que guarda (`servidor/almacen/`, fuera de git) y envía cabeceras de seguridad (CSP, `nosniff`).

## Cambiar los datos por datos reales

Las pantallas no llevan cifras escritas en el código: todo sale de `datos/*.json`. Para pasar a datos reales basta con sustituir esos archivos manteniendo los mismos campos. Tras cambiar `decisiones.json`, `agenda.json` o `fiesta-2027.json`, ejecuta `npm test`: las pruebas comprueban que los cálculos siguen cuadrando con lo que muestran las pantallas.

### Datos nuevos que hay que validar

Las cifras de los diseños y de la especificación de Decisiones se mantienen exactas. Para los entregables que no tenían diseño se han simulado datos nuevos, coherentes con los anteriores, que el equipo debe revisar:

- `radar.json`: índice semanal (2026 y 2027), señales y alertas.
- `programacion.json`: cinco opciones de artista anónimas, sus puntuaciones y cachés.
- `patrocinio.json`: edades, procedencia, gasto medio (17 €), alcance en redes (52.000) y precios de los paquetes.
- `conteo.json`: llegadas por hora, aforo (3.500) y vasos por persona.
- `sala.json`: sala de ejemplo (aforo, últimos conciertos, próximos conciertos y modelo del simulador). Sus KPIs son los del caso 3 de Decisiones.
- `impacto.json`: balance de 2026 (6.900 asistentes y −7 % del histórico; 27 familias, 4.000 l, 3.200 €, 38 % y 41 noticias del diseño; el resto, nuevo).
- `agenda.json`: eventos de la provincia y festivos de 2027, ajustados para que coincidan con las cuatro fechas del cuadro de mando.
- `informe-pleno.json`: textos del informe, calendario y propuestas de acuerdo.

## Caché tras publicar

Al publicar en GitHub Pages, el flujo añade `?v=<commit>` a todos los JS y CSS (`servidor/versionar.js`) y los datos JSON se piden con `cache: 'no-cache'`. Así el navegador nunca mezcla archivos del despliegue anterior con los nuevos (un `marco.js` viejo rompía el paso 8 del recorrido).
