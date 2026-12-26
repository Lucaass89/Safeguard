# Grabación del recorrido de la app

`npm run recorrido` graba la app de SafeGuard tal como se ve en Android y arma el video por capítulos que muestra
`/personas` ("Así funciona la app en tu celular"). Usarlo cuando cambia alguna de esas pantallas.

## Qué hace

1. Entra con una cuenta y datos inventados (`datos.js`): "Ana Prueba" y tres revisiones anteriores, con el color que les
   da el detector de verdad. Contesta en lugar de Supabase, así que no lee ni escribe la base y no hace falta ninguna
   contraseña. Lo demás sale igual que en la app: el color lo da el detector del sitio, Faro contesta las preguntas listas
   en el navegador y `safelink-enriquecer` lee las dos páginas inventadas de `sitios/` con el mismo código que la función
   publicada (`pagina.js`). Para cualquier otra dirección contesta que el dominio no existe.
2. Graba siete capítulos en tema oscuro y claro: QR (desde el botón del medio), enlace, mensaje, PDF, Faro, ingreso y
   perfil. Cada uno es una grabación real de la app, cuadro por cuadro, a resolución completa. El reloj del navegador
   arranca a las 10:30 de Buenos Aires del día en que se graba, así la bienvenida y el inicio dicen "Buen día". Si ese día
   todavía se muestran las estafas de la semana (`estafasSemana.js`), arranca el primer día en que ya vencieron: así la
   tarjeta "Ojo hoy" muestra un consejo que sirve todo el año y el video no queda viejo.
3. El QR se lee con una cámara de prueba de Chrome que muestra `cartel-qr.png`, un cartel de estacionamiento con un QR
   a `https://mercadopago-cobro.com/pagar`. El PDF es `aviso-cuenta.pdf`, un aviso falso de Banco Nación con un enlace a
   `bna-acceso.com`. Las dos direcciones son inventadas.
   La foto de "Así se ve el sitio" se saca antes de empezar, abriendo las páginas de `sitios/` en el mismo navegador, y las
   zonas marcadas salen de `api/_lib/leerPagina.js`, el código que usa la función de la vista previa. `darFoto` contesta en
   lugar de `/api/vista-previa`.
4. Une los capítulos en `public/capturas/recorrido-{oscuro,claro}.mp4`, saca la foto fija
   `recorrido-{oscuro,claro}.webp` (el inicio de la app, al final del capítulo de ingreso) y escribe en
   `src/data/recorridoApp.json` el segundo en el que arranca cada capítulo. Los textos de cada paso están en
   `src/lib/recorridoApp.js`.

## Qué hace falta

- Node 22, `ffmpeg` y `ffprobe`.
- Playwright con Chromium. No es una dependencia del proyecto; se instala aparte:
  `npm install --no-save playwright` y `npx playwright install chromium`.
- El sitio corriendo (`npm run dev`) y `.env.local` con `VITE_SUPABASE_URL`. El script contesta en lugar de esa
  dirección, así que los pedidos no llegan a la base. No hace falta ninguna cuenta.

## Cómo se corre

```bash
npm run recorrido
```

Variables opcionales: `SG_BASE` (por defecto `http://localhost:5173`) y `SG_TEMAS` (por defecto `oscuro,claro`).

Después, revisar el video, correr `npm test` y subir los archivos que cambiaron.
