# IVRA Abogados

Sitio de demostración de un estudio jurídico ficticio.
El texto y las imágenes se generaron para un proyecto de portfolio.
Los datos de contacto son ejemplos; no representan canales de atención reales.

## Estructura

- `index.html`: portada y perfiles del equipo.
- Carpetas de páginas: firma, áreas, cursos, oportunidades y contacto.
- `areas-de-practica/`: página principal de las áreas.
- `areas-practica/`: alias y páginas de especialidad.
- `wp-content/themes/ivra-theme/`: estilos, interacción, marca e iconos.
- `wp-content/uploads/2026/10/`: imágenes y variantes optimizadas.
- `assets/js/`: navegación accesible.
- `scripts/`: servidor de desarrollo y validación.
- `vercel.json`: rutas y cabeceras de caché del alojamiento estático.

## Vista local

Se requiere Node.js y PowerShell para ejecutar las herramientas incluidas.
Desde la raíz, ejecute `node .\scripts\server.mjs`.
Abra `http://127.0.0.1:4173/` y mantenga el servidor activo.
No se necesita un proceso de compilación ni instalar dependencias.

## Validación

Ejecute `powershell -ExecutionPolicy Bypass -File .\scripts\validate.ps1`.
La herramienta revisa residuos, rutas, recursos y datos de los perfiles.
La inspección visual y las pruebas de interacción se realizan en el navegador.

## Recursos

Los nombres con hash identifican el contenido de CSS, JavaScript e imágenes.
Al editar un recurso versionado, actualice su hash y todas las referencias.
Las imágenes conservan datos de procedencia de IA; los derivados la declaran.
El sitio funciona como archivos estáticos, sin formularios ni servicios propios.

## Asistente de consultas

El asistente clasifica en cuatro pasos y muestra un resumen antes de abrir WhatsApp o correo. No solicita datos personales ni texto libre. Los enlaces funcionan aunque falle el registro opcional.

Configuración única: `assets/js/ivra-config-91cd04e28d03.js` (número de demostración, correo y endpoint). Listas compartidas por navegador y API: `assets/js/ivra-consultas-data-22212ef6ae34.mjs`. Si edita un recurso, recalcule el hash y sus referencias. Sin JavaScript, el enlace WhatsApp lleva a `/contacto/`, donde se muestra el correo.

Para activar el registro, ejecute `supabase/schema.sql` en su proyecto Supabase y configure `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` en Vercel. Nunca exponga la clave en el navegador. `.env.example` contiene solo variables vacías; `.gitignore` excluye `.env*`. RLS permanece activado sin políticas públicas.

El servidor local valida POST `/api/consultas`, devuelve 204 y registra únicamente que recibió una categoría válida, sin guardar datos. En producción, la función devuelve 503 mientras falten variables. Vercel conserva la configuración original de URLs limpias, barras finales y caché; las funciones de `/api/` mantienen sus rutas.
