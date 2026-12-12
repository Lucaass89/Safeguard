# Lista de sitios populares

`public/datos/populares.txt` tiene los primeros 50.000 dominios de la lista [Tranco](https://tranco-list.eu),
uno por línea y en orden: el número de línea es el puesto. La función `safelink-enriquecer` la lee desde el sitio
publicado y devuelve `puesto_popular`; `src/lib/populares.js` decide si cuenta como dato a favor.

Para actualizarla:

```bash
npm run populares -- <id de la lista>
```

El id está en https://tranco-list.eu (por ejemplo `V354N`). Si ya bajaste el CSV, pasalo como segundo argumento.
Después cambiá `POPULARES.id` y `POPULARES.fecha` en `src/lib/populares.js`.
