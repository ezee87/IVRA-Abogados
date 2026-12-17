# Comparación previa e implementación

## Diagnóstico previo

- La referencia utiliza una capa final de diseño y navegación que no existe en esta copia: barra flotante, menú independiente con desenfoque y submenús de apertura explícita.
- Su composición de inicio incluye presentación editorial, trayectoria en panel oscuro, clientes por categorías, tarjetas de práctica redondeadas y retratos compactos. La copia actual conserva sectores en el espacio de clientes y retratos 3:4 altos.
- Las interiores de la referencia están en construcción. Se conservará íntegramente el contenido personalizado de las interiores actuales y se reorganizará en componentes editoriales.
- La banda inferior procede del padding-bottom de 84 px aplicado al body por el CSS del asistente. Debe eliminarse en su origen y reservarse espacio dentro del footer para el acceso flotante.
- Solo existen recursos de marca, retratos y fotografías del despacho. No hay logotipos de clientes, fecha de fundación ni cifras de asuntos o clientes verificables. No se importarán datos de la referencia.
- El proyecto es estático, sin dependencias de frontend. Ya incorpora GSAP y perfiles modales accesibles. Se mantendrán el asistente de cuatro pasos, sus parámetros de área y el registro opcional de categorías.

## Alcance

Recuperar proporciones, tipografía editorial, navegación flotante, ritmos de sección y estados interactivos en la paleta verde. Crear Equipo y Sectores con los datos existentes y redirigir las rutas antiguas. Preparar clientes e historia sin atribuir relaciones ni resultados inexistentes.

## Mejoras recuperadas

- Navegación flotante con marca centrada en escritorio, disposición compacta en móvil, panel independiente alineado a la barra, desenfoque, submenús, cierre exterior y con Escape, control de foco y restauración del scroll.
- Tipografía editorial con fuentes locales, fotografías redondeadas, proporciones y espaciados compartidos.
- Panel verde oscuro con métricas comprobables, tarjetas de práctica completamente clicables y retratos compactos con encuadres consistentes.
- Footer equilibrado con filas de navegación, contacto e información legal. Se eliminó el padding inferior del body en el archivo del asistente que originaba la franja; la reserva para el botón flotante ahora pertenece al footer.

## Desarrollo nuevo

- Firma: presentación visual, enfoque en fondo oscuro, forma de trabajo en columnas y presentación del equipo.
- Seis áreas: hero propio, índice interno, servicios, alcance, coordinador en acordeón, áreas relacionadas y contacto contextualizado. Párrafos y asuntos originales preservados.
- Contacto: composición institucional con canales existentes y guía integrada del asistente. Se conservan sus cuatro pasos, validación, regreso, resumen, parámetros de área y registro opcional. El aviso de privacidad describe ahora este comportamiento existente.
- Equipo: cuatro perfiles originales con sus especialidades y biografías modales intactas.
- Sectores: los cuatro sectores del inicio trasladados íntegramente a una página editorial independiente.
- Cursos y Oportunidades redirigen a Equipo y Sectores; enlaces de header y footer actualizados.
- Apariciones progresivas, microinteracciones y respeto a prefers-reduced-motion. Se retiró el parallax del hero.
- Fuentes compartidas para header/footer y build estático sin dependencias nuevas de frontend, con comprobación de JavaScript y actualización de hashes de caché.

## Archivos modificados o incorporados

### Páginas

- index.html
- la-firma/index.html
- areas-de-practica/index.html
- areas-practica/constitucional-y-amparo/index.html
- areas-practica/civil-y-mercantil/index.html
- areas-practica/corporativo/index.html
- areas-practica/regulatorio/index.html
- areas-practica/recuperacion-de-cartera/index.html
- areas-practica/familiar/index.html
- contacto/index.html
- equipo/index.html (nuevo)
- sectores/index.html (nuevo)
- aviso-de-privacidad/index.html
- 404.html
- cursos/index.html y oportunidades/index.html (compatibilidad y redirección)

### Sistema compartido y herramientas

- templates/header.html y templates/footer.html (nuevos)
- assets/css/editorial-*.css (nuevo)
- assets/js/editorial-navigation-*.js y assets/js/editorial-*.js (nuevos)
- assets/js/ivra-assistant-*.css (corrección en origen y nuevo hash)
- wp-content/themes/ivra-theme/dist/assets/main-*.js (retirada del manejador de navegación obsoleto y del parallax; nuevo hash)
- assets/data/institution.json (nuevo)
- assets/fonts/ (fuentes locales y licencias)
- scripts/build.mjs y scripts/visual-check.py (nuevos)
- scripts/server.mjs, scripts/validate.ps1 y vercel.json
- .gitignore y README.md

Los archivos con hash se renombran cuando cambia su contenido. Las fotografías y logotipos propios permanecen intactos.

## Validación

- Build estático: node scripts/build.mjs.
- Validación estructural y HTTP: scripts/validate.ps1, con el servidor local en el puerto 4176. Recursos, importaciones, MIME JavaScript, perfiles, redirección de áreas, ruta 404 y API con solicitudes válidas e inválidas.
- Navegador Chrome: 14 páginas en 1920, 1440, 1366, 1024, 768 y 390 px: 84 combinaciones. Sin desbordamientos, recortes laterales de tarjetas, imágenes rotas, contenido pendiente de revelado ni errores JavaScript. El borde inferior del footer coincide con el final del documento, con la tolerancia de redondeo de un píxel.
- Menú, submenú, Escape, foco y restauración del contenido comprobados en las 84 combinaciones.
- Perfiles y asistente comprobados en escritorio y móvil. Resumen, validación, respuesta conservada al volver, enlaces de correo y mensajería preparados sin enviar mensajes externos. Área preseleccionada, reduced-motion y contacto sin JavaScript comprobados.
- Capturas de página completa, seis hojas de comparación y resultados JSON en validation/; esta evidencia y dist/ están excluidas de Git.

## Contenido pendiente

- Historia, fecha de fundación, años de experiencia y cifras de clientes o asuntos: no existen datos verificables en el material actual. Campos preparados como null y sin publicar. Solo se muestran seis áreas y cuatro profesionales, recuentos comprobados.
- Clientes: no existen logotipos propios disponibles. El catálogo está vacío; el build admite categorías y grillas en escala de grises cuando se aporten recursos aprobados. No se atribuyen marcas ni relaciones comerciales ajenas.
- Ubicación: se conserva la dirección de ejemplo sin crear un mapa para una localización ficticia.

No se ejecutaron commits, pushes ni despliegues.

## Cierre de integridad

Se compararon los hashes SHA-256 de los 285 archivos de la carpeta de referencia, incluidos sus metadatos de repositorio: 0 archivos añadidos, eliminados o modificados. También se verificó que los logotipos y fotografías propios coinciden con los originales del proyecto.

Pruebas adicionales en los seis anchos: cierre desde el botón y desde el fondo, ciclo de foco, restauración del scroll, menú visible al abrirlo desde una posición desplazada y enlaces internos sin quedar detrás del navbar. Todas superadas. La salida estática coincide con las páginas fuente.
