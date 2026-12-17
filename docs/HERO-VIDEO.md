# Fondo cinematográfico del hero

Intervención limitada al hero del inicio. Los textos, CTA y navbar se conservan. Las demás páginas y secciones no cambian.

## Recursos

El máster de 16 segundos está en `hero-video/ivra-hero-cinematic.mp4`. La portada utiliza los derivados de `assets/media/hero/`. Cada variante conserva los cuatro planos, 30 FPS, H.264, yuv420p y fast start, sin audio. La imagen de espera WebP se extrae del primer fotograma de cada variante.

| Pantalla | Resolución del video | Peso del video | Peso del póster |
| --- | --- | --- | --- |
| Escritorio | 1920 × 1080 | 1,74 MB | 134 KB |
| Tablet | 1056 × 960 | 1,26 MB | 81 KB |
| Móvil | 576 × 960 | 681 KB | 33 KB |

La versión de escritorio reduce el peso del máster un 59 %. El VMAF muestreado cada cuatro fotogramas fue de 95,7 en escritorio, 96,4 en tablet y 95,6 en móvil frente al máster con el encuadre y la resolución correspondientes. En las variantes estrechas, el recorte sigue el letrero de recepci?n durante el desplazamiento lateral.

## Comportamiento y carga

- autoplay, muted, loop y playsinline; sin controles nativos.
- Poster responsive con precarga prioritaria, visible desde el inicio y durante la espera del primer fotograma decodificado.
- Solo se descarga el video que corresponde al ancho actual: escritorio desde 1100 px, tablet entre 768 y 1099 px, móvil hasta 767 px.
- Fallback estático ante bloqueo de autoplay, error de carga o ausencia de JavaScript.
- Con prefers-reduced-motion no se asigna el origen del video ni se descarga. Los cambios de preferencia se atienden en tiempo real.
- Pausa cuando el hero queda fuera de pantalla o la pestaña se oculta; reanudación al volver.
- Se neutraliza únicamente en este hero la escala inicial del contenedor aplicada por el bundle anterior. No hay parallax, zoom ni desplazamientos añadidos al video.

## Archivos de esta intervención

- index.html: medios y referencias exclusivas del hero.
- assets/css/hero-video-*.css y assets/js/hero-video-*.js: estilos y comportamiento aislados.
- assets/media/hero/: tres videos y tres posters optimizados.
- scripts/server.mjs: MIME de video, Content-Length y peticiones Range para reproducción y búsqueda locales.
- scripts/build.mjs: incluye los derivados y excluye la carpeta de producci?n hero-video/ y las dos copias originales de la salida pública; los originales siguen en la raíz.
- scripts/hero-video-check.py: prueba enfocada del hero.

No se modificaron el CSS compartido, el bundle del tema, las plantillas, otras páginas ni la configuración de Vercel. Las rutas absolutas de assets se mantienen iguales en desarrollo y en dist. El alojamiento estático de Vercel puede servir estos archivos directamente, sin una API para video.

## Verificación

Build: `node scripts/build.mjs`.

Prueba enfocada: `python scripts/hero-video-check.py http://127.0.0.1:4176`.

Comprobación general: `powershell -ExecutionPolicy Bypass -File scripts/validate.ps1 -BaseUrl http://127.0.0.1:4176`.

Se revisaron 1920, 1440, 1366, 1024, 768 y 390 px, con capturas en distintos momentos del recorrido de cámara. Se verificaron reproducción automática, cruce real del final del loop, legibilidad, cartel, encuadre, menú y submenú, pausa fuera de pantalla, reanudación, ausencia de desbordamientos y saltos de layout.

Las pruebas de respaldo incluyen autoplay bloqueado, error de red, carga lenta, movimiento reducido, ausencia de JavaScript, cambios de preferencia y cambio de fuente al redimensionar. Los doce casos pasaron sin fallos.

Los tres MP4 responden con MIME video/mp4 y peticiones parciales HTTP 206; moov precede a mdat. Los archivos de dist coinciden con los derivados fuente. La validación general de módulos, recursos, perfiles, rutas y API sigue pasando.

Se comprobaron por hash los originales y los 285 archivos de la carpeta de referencia: permanecen intactos. Sin commits, pushes ni despliegues. Evidencia en validation/hero-video/.

