# Segunda etapa de refinamiento del Inicio

## Alcance

Se conservaron el HTML del hero cinematográfico, el navbar y sus interacciones. Los cambios concurrentes del otro trabajo en los estilos de hero y navegación se conservaron según la indicación del usuario. Los ajustes de composición están aislados en `assets/css/home-refinement-*.css`.

La firma mantiene su fotografía, textos, dos columnas y bordes redondeados; la imagen vuelve a proporción 4:3. Trayectoria utiliza el marcado original de GRSS: reparto 38/62, tres filas con separadores, cifras editoriales e inserción lateral de las cifras. Se incorporaron exactamente los textos y cifras solicitados.

Clientes muestra ocho identidades ficticias, cuatro por sector, con una aclaración visible. El catálogo se genera desde `assets/data/institution.json`. Los PNG a color se conservan y la página utiliza derivados WebP con transparencia y márgenes recortados.

Las áreas conservan iconos, nombres y rutas, con introducción a la izquierda y seis tarjetas en tres columnas por dos filas en escritorio. Tablet pasa a dos columnas; en 768 px el bloque ocupa el ancho y permite tres columnas; móvil utiliza dos y pantallas menores de 360 px, una. Las tarjetas conservan el icono arriba, título debajo y flecha en la esquina inferior derecha, con desplazamiento y sombra al pasar el cursor.

Equipo conserva las fotografías, nombres y accesos al perfil. Se retiraron únicamente las áreas de las tarjetas del Inicio; los perfiles y sus biografías permanecen. La descripción original se equilibra con `max-width` y `text-wrap: balance`. En escritorio el acceso al directorio acompaña la descripción a su derecha.

El cierre usa el contenido «PRIMER PASO» solicitado, fondo institucional oscuro y dos columnas. Su botón utiliza `data-ivra-open`, exactamente el disparador del asistente existente. No se añadió un formulario ni un flujo. La única edición en el módulo del asistente es el texto público de privacidad del resumen.

El footer compartido mantiene navegación, canales y privacidad; se eliminó el aviso público de demostración y el relleno inferior excesivo. Las páginas cortas distribuyen el espacio antes del footer para que tampoco aparezca un vacío después de él. Se retiraron menciones públicas a demostración, ficción y contenido ilustrativo en HTML, metadatos, textos alternativos y resumen del asistente. Se conservaron la documentación técnica interna, los canales configurados y las advertencias de privacidad; no se inventaron datos institucionales o legales.

## Referencia original

Se inspeccionaron directamente, sin modificarlos:

- `../GRSS/grss-vercel-demo/index.html`: trayectoria, clientes y áreas.
- `../GRSS/grss-vercel-demo/wp-content/themes/grss-theme/dist/assets/main-Ko42oQYr.css`: distribución y comportamiento responsive de clientes y áreas.
- `../GRSS/grss-vercel-demo/wp-content/themes/grss-theme/dist/assets/grss-redesign.css`: proporciones definitivas, filas de trayectoria, tarjetas y tamaños de logotipos.

El chequeo específico compara los hashes de los archivos del proyecto original con el registro previo guardado en `validation/refinement-baseline.json`. Ningún archivo de GRSS se modificó.

## Validación

Alturas medidas a 1366 × 768, con 110 px reservados al navbar flotante:

| Sección | Altura | Altura con reserva |
| --- | ---: | ---: |
| La firma | 543 px | 653 px |
| Trayectoria | 604 px | 714 px |
| Clientes | 624 px | 734 px |
| Áreas | 514 px | 624 px |
| Equipo | 643 px | 753 px |
| Primer paso | 341 px | 451 px |

Se verificaron 1920 × 1080, 1440 × 900, 1366 × 768, 1024 × 768, 768 × 1024 y 390 × 844. En móvil las secciones conservan su altura natural. No se añadieron alturas fijas de sección ni scroll snapping.

Comprobaciones ejecutadas:

- `node scripts/build.mjs`: 17 páginas estáticas, sintaxis JavaScript y recursos con hash; salida `dist/`.
- `powershell -ExecutionPolicy Bypass -File scripts/validate.ps1 -BaseUrl http://127.0.0.1:4176`: recursos locales, módulos, rutas, perfiles y API correctos. La auditoría previa de marcas se ajustó para permitir exclusivamente la reutilización autorizada del catálogo de clientes.
- `python scripts/home-refinement-check.py http://127.0.0.1:4176`: seis tamaños, capturas por sección, tres indicadores, ocho logotipos, seis áreas, composición del equipo en escritorio, cuatro perfiles y los dos CTA con el mismo diálogo. Verificación de validación, regreso, resumen y restauración de foco; sin enviar consultas ni abrir servicios externos.
- `python scripts/visual-check.py http://127.0.0.1:4176`: 84 combinaciones de página/ancho sin fallos geométricos ni errores de JavaScript. Menús, perfiles, asistente, movimiento reducido y contacto sin JavaScript correctos.

Evidencia en `validation/refinement/`, `validation/responsive-audit.json` y `validation/interactions.json`; todos son artefactos locales excluidos de Git. La revisión visual se realizó con capturas de Chrome headless; el acceso al navegador visible no estuvo disponible.

Versión local: `http://127.0.0.1:4176/`. No se realizaron commits, pushes ni despliegues.
