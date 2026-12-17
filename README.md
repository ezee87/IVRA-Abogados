# IVRA Abogados

Sitio estático de demostración de un estudio jurídico ficticio. Se conservan los textos, perfiles, imágenes y canales de ejemplo del proyecto personalizado.

## Desarrollo local

Requiere Node.js. No hay dependencias de frontend que instalar.

```powershell
node scripts/server.mjs
```

Abrir http://127.0.0.1:4173/. Para otro puerto: `$env:PORT='4176'` antes de iniciar el servidor.

## Edición y build

- Las páginas HTML siguen siendo archivos estáticos, disponibles sin compilación en desarrollo.
- `templates/header.html` y `templates/footer.html` son las fuentes compartidas de navegación y pie.
- `assets/css/editorial-*.css` centraliza tipografía, colores, radios, composición y puntos de quiebre.
- `assets/js/editorial-navigation-*.js` controla el panel accesible y `editorial-*.js`, las apariciones.
- El bundle del tema conserva GSAP y los perfiles modales, sin parallax del hero.

Después de editar, ejecutar:

```powershell
node scripts/build.mjs
```

Sincroniza header y footer, incorpora el catálogo institucional validado, comprueba la sintaxis JavaScript, recalcula hashes y referencias, y genera `dist/`. Solo elimina y regenera esa carpeta de salida local. No publica ni ejecuta operaciones de Git.

## Contenido institucional

`assets/data/institution.json` contiene ocho identidades ficticias, cuatro por sector. El Inicio identifica las cifras de experiencia y clientes como ejemplos y muestra las seis áreas de práctica de la demo.

- `history`: texto aprobado o `null`.
- `metrics.experience`, `metrics.clients`, `metrics.cases`: cifras aprobadas o `null`; el Inicio conserva las tres filas originales en su HTML.
- `clients`: entradas con `name`, `category` y `logo`, una ruta absoluta local dentro de `/wp-content/`. El build genera categorías y grillas con logotipos en escala de grises.

La dirección y los canales existentes son ficticios; no se incorpora un mapa que los presente como una ubicación real.

## Navegación

`/equipo/` sustituye Cursos y `/sectores/` sustituye Oportunidades. Las rutas antiguas conservan redirecciones 308 en el servidor local y en Vercel, además de páginas de compatibilidad estática. `/areas-practica/` mantiene su alias hacia `/areas-de-practica/`.

## Verificación

```powershell
powershell -ExecutionPolicy Bypass -File scripts/validate.ps1
python scripts/visual-check.py http://127.0.0.1:4173
```

La primera herramienta valida recursos, módulos, perfiles y API. La segunda requiere Python, Playwright y Chrome; recorre 14 páginas en 1920, 1440, 1366, 1024, 768 y 390 px, genera capturas y comprueba geometría, menús, perfiles y asistente. Guarda la evidencia en `validation/`, excluida de Git. El informe de cambios está en `docs/OPTIMIZACION.md`.

La comprobación específica de esta segunda etapa se ejecuta con `python scripts/home-refinement-check.py http://127.0.0.1:4176`. Incluye 1366 × 768 y 1920 × 1080, capturas por sección, altura disponible con navbar, los ocho logotipos, los encuadres del equipo y ambos accesos al mismo asistente. Véase `docs/REFINAMIENTO-INICIO.md`.

## Asistente de consultas

Se mantienen las cuatro selecciones, validación, navegación hacia atrás, resumen y apertura voluntaria de WhatsApp o correo. No solicita datos personales ni texto libre. Los enlaces funcionan aunque falle el registro opcional.

Configuración única: `assets/js/ivra-config-91cd04e28d03.js`. Listas compartidas: `assets/js/ivra-consultas-data-22212ef6ae34.mjs`. El build actualiza sus referencias si cambia un hash. Sin JavaScript, Contacto conserva el enlace de correo.

Para el registro opcional, ejecutar `supabase/schema.sql` en el proyecto Supabase y configurar `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` en Vercel. La clave nunca se expone al navegador. RLS permanece activado sin políticas públicas. El servidor local valida categorías sin guardarlas; producción devuelve 503 si no están configuradas las variables.

## Recursos

Las fotografías y sus derivados conservan su procedencia de IA. Las fuentes locales DM Sans e Instrument Serif se distribuyen con sus licencias OFL en `assets/fonts/`. Los recursos versionados conservan nombres basados en su contenido y las cabeceras de caché existentes.
