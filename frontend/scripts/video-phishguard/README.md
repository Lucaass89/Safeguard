# Video de PhishGuard

`npm run video:phishguard` graba el video de la sección "Mirá cómo se usa" de `/empresas`.

## Qué hace

1. Abre el panel de PhishGuard en Chromium, en tema claro y oscuro, con una sesión y datos inventados (`datos.js`): la
   empresa "Distribuidora del Sur", 24 personas en 4 áreas y 3 campañas. Responde en lugar de Supabase, así que no lee
   ni escribe la base.
2. Recorre cinco capítulos con un cartel abajo que explica cada paso: el panel, armar una campaña (sin crearla), lo que
   ve la persona que toca el enlace, el tablero y el informe. Los títulos de los capítulos están en
   `src/lib/videoPhishguard.js`. Como la sesión es de quien administra, el guion esconde la barra "Así la ve la
   persona de tu equipo", que la persona no ve.
3. Deja `public/capturas/phishguard-{claro,oscuro}.mp4`, la foto fija `.webp` y escribe en
   `src/data/videoPhishguard.json` el segundo en el que arranca cada capítulo.

## Qué hace falta

- Node 22, `ffmpeg` y `ffprobe`.
- Playwright con Chromium (`npm install --no-save playwright`).
- El sitio corriendo (`npm run dev`) y `.env.local` con `VITE_SUPABASE_URL`. No hace falta ninguna cuenta.

## Cómo se corre

```bash
npm run video:phishguard
```

Variables opcionales: `SG_BASE` (por defecto `http://localhost:5173`) y `SG_TEMAS` (por defecto `claro,oscuro`).

Si cambian esas pantallas del panel, volver a correrlo, después `npm test`, y subir los archivos que cambiaron.
