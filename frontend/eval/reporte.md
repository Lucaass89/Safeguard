# Evaluación del motor de SafeLink

Generado por `npm run eval` (frontend/eval/evaluar.js). Evalúa el análisis local de la dirección (`analizar`),
el mismo que corre en el teléfono y en la web antes de consultar al servidor. No incluye el seguimiento de
redirecciones, la edad del dominio ni las bases de amenazas, porque dependen de la red.

Legítimos de Tranco: top 1000 de la lista V354N (2026-11-01), https://tranco-list.eu/list/V354N/1000000.

## Resumen

| Medida | Valor | Umbral |
| --- | --- | --- |
| Casos | 3334 |  |
| Legítimos | 1117 |  |
| Maliciosos | 2217 |  |
| Falsos positivos (legítimo en Precaución o Peligroso) | 3.22 % | ≤ 3.24 % |
| Detección (malicioso en Precaución o Peligroso) | 99.55 % | ≥ 99.54 % |
| Maliciosos en No pudimos verificarlo | 0.45 % | ≤ 0.46 % |
| Legítimos en No pudimos verificarlo | 6.18 % |  |
| Imitaciones de marca en Sin señales (regla dura) | 0 | = 0 |

**Pasa todos los umbrales.**

## Phishing real

Muestra fija de 1000 enlaces de Phishing.Database (2026-11-29), uno por dominio, tomados de https://github.com/Phishing-Database/Phishing.Database (phishing-links-ACTIVE.txt).
Son sitios reportados por terceros, no imitaciones armadas para este trabajo. Se miden aparte: no entran en las tasas de arriba.
La lista puede traer algún sitio legítimo mal reportado; no se limpió a mano.

| Medida | Valor | Umbral |
| --- | --- | --- |
| Casos | 1000 |  |
| Detección (Precaución o Peligroso) | 41.90 % | ≥ 41.80 % |
| No pudimos verificarlo | 17.10 % |  |
| Sin señales | 41.00 % |  |

| verde (Sin señales) | gris (No pudimos verificarlo) | amarillo (Precaución) | rojo (Peligroso) |
| --- | --- | --- | --- |
| 410 | 171 | 367 | 52 |

## Revisión completa

La dirección más la respuesta de `safelink-enriquecer`, con respuestas reales guardadas en `eval/datos/revision-completa.json`.
Cada caso se prueba con la respuesta guardada (si hay, con el puesto de la lista de populares) y sin respuesta de la función; los maliciosos, además, con el sitio sin responder.
Un legítimo en Precaución o Peligroso, o un malicioso en Sin señales o No pudimos verificarlo, hace fallar la evaluación.

| Dirección | Esperado | Escenario | Nivel | Señales |
| --- | --- | --- | --- | --- |
| http://ole.com.ar/boca-juniors/mercado-pases-boca-negocia-refuerzos-francisco-alvarez-matias-galarza_0_LZFzqGmeal.html | legitimo | con la respuesta guardada | verde | - |
| http://ole.com.ar/boca-juniors/mercado-pases-boca-negocia-refuerzos-francisco-alvarez-matias-galarza_0_LZFzqGmeal.html | legitimo | sin respuesta de la función | gris | - |
| https://www.tycsports.com/river-plate/deyverson-river-copa-libertadores-2024-atletico-mineiro--id772573.html | legitimo | con la respuesta guardada | verde | - |
| https://www.tycsports.com/river-plate/deyverson-river-copa-libertadores-2024-atletico-mineiro--id772573.html | legitimo | sin respuesta de la función | gris | - |
| http://www.lanacion.com.ar/m1/?utm_source=lanacion_web&utm_medium=Nota_LN&utm_campaign=codigoQR | legitimo | con la respuesta guardada | verde | - |
| http://www.lanacion.com.ar/m1/?utm_source=lanacion_web&utm_medium=Nota_LN&utm_campaign=codigoQR | legitimo | sin respuesta de la función | gris | - |
| https://www.ole.com.ar/ | legitimo | con la respuesta guardada | verde | - |
| https://www.ole.com.ar/ | legitimo | sin respuesta de la función | gris | - |
| https://www.clarin.com/ | legitimo | con la respuesta guardada | verde | - |
| https://www.clarin.com/ | legitimo | sin respuesta de la función | gris | - |
| http://68.183.222.123/banks/atb/confirm.html | malicioso | sin respuesta de la función | rojo | ip, sin_https, pagina_suelta |
| http://68.183.222.123/banks/atb/confirm.html | malicioso | el sitio no respondió | rojo | ip, sin_https, pagina_suelta |
| http://giftcards-amazon.com/?rid=oaoi0ya | malicioso | sin respuesta de la función | rojo | marca_nombre, sin_https |
| http://giftcards-amazon.com/?rid=oaoi0ya | malicioso | el sitio no respondió | rojo | marca_nombre, sin_https |
| http://tkmallalliancea01.top/wap | malicioso | sin respuesta de la función | amarillo | sin_https, tld_barato |
| http://tkmallalliancea01.top/wap | malicioso | el sitio no respondió | amarillo | sin_https, tld_barato |
| http://dhl-service-client.azurewebsites.net/package/dhl/account/informaions/f307f6db967e925210ef77ac4bcde70b/cvv.html | malicioso | sin respuesta de la función | amarillo | sin_https, pagina_suelta |
| http://dhl-service-client.azurewebsites.net/package/dhl/account/informaions/f307f6db967e925210ef77ac4bcde70b/cvv.html | malicioso | el sitio no respondió | amarillo | sin_https, pagina_suelta |

Phishing real: de 419 enlaces detectados con la dirección sola, 118 pasan a No pudimos verificarlo si la función no responde, porque lo único que suman es la falta de candado. Si el sitio mismo no responde, siguen detectados.

Sitios populares: con los 50000 primeros de Tranco (`public/datos/populares.txt`), 0 enlaces de phishing real dejan de detectarse. Tiene que ser cero.

## Mensajes de WhatsApp, SMS y correo

Textos de `eval/datos/mensajes.json` leídos por el motor de engaños (`src/lib/engano.js`). Se escribieron para este set a partir de estafas
conocidas, tomados de notas de prensa o de las plantillas de PhishGuard (`fuente` lo dice en cada uno; `parecido` son mensajes comunes
escritos a propósito para hacer fallar las reglas). Las reglas se ajustaron con estos mismos textos, así que esta tabla sirve para no
volver atrás, no para saber cuánto acierta con un mensaje nuevo: eso está en `eval/datos/primeras_pasadas.json`.

| Medida | Valor | Umbral |
| --- | --- | --- |
| Estafas en Precaución o Peligroso | 99.32 % de 295 | ≥ 99.32 % |
| Mensajes comunes en Precaución o Peligroso | 0.00 % de 637 | ≤ 0.00 % |
| Dice bien qué te piden (código, clave, tarjeta, cuenta, plata, datos o control) | 96.15 % | ≥ 96.10 % |
| Mensajes dudosos en Peligroso | 0 | = 0 |

| Esperado | verde | gris | amarillo | rojo |
| --- | --- | --- | --- | --- |
| estafa | 2 | 0 | 112 | 181 |
| legitimo | 634 | 3 | 0 | 0 |
| dudoso | 13 | 0 | 25 | 0 |

| Salió mal | Esperado | Nivel | Señales |
| --- | --- | --- | --- |
| Familias, salió la circular de la salida educativa. Confirmen la autorización acá: circular-colegio.info/a | estafa | verde | - |
| Registro Automotor: tiene un trámite de transferencia observado. Un gestor lo resuelve por 35 mil, coordine por este medio | estafa | verde | msj_transferir |

Primera vez que el motor leyó cada grupo de mensajes, antes de ajustar nada con ellos (`eval/datos/primeras_pasadas.json`). Es la medida que más se
parece a lo que pasa con un texto nuevo, aunque los textos los escribió quien hizo las reglas y son pocos.

| Grupo | Engaños que avisa | Con el detector anterior | Comunes marcados por error | Con el detector anterior |
| --- | --- | --- | --- | --- |
| 1 (2026-12-21) | 39 de 54 (72.22 %) | 14 de 54 (25.93 %) | 1 de 46 (2.17 %) | 9 de 46 (19.57 %) |
| 2 (2026-12-21) | 19 de 35 (54.29 %) | 13 de 35 (37.14 %) | 3 de 55 (5.45 %) | 7 de 55 (12.73 %) |
| 3 (2026-12-22) | 25 de 32 (78.13 %) | 12 de 32 (37.50 %) | 2 de 33 (6.06 %) | 8 de 33 (24.24 %) |
| 4 (2026-12-22) | 30 de 44 (68.18 %) | 13 de 44 (29.55 %) | 5 de 75 (6.67 %) | 16 de 75 (21.33 %) |
| 5 (2026-12-22) | 20 de 30 (66.67 %) | 9 de 30 (30.00 %) | 0 de 60 (0.00 %) | 6 de 60 (10.00 %) |
| 6 (2026-12-22) | 25 de 40 (62.50 %) | 11 de 40 (27.50 %) | 0 de 60 (0.00 %) | 4 de 60 (6.67 %) |
| Total | 158 de 235 (67.23 %) | 72 de 235 (30.64 %) | 11 de 329 (3.34 %) | 50 de 329 (15.20 %) |

## Correos completos

Correos de `eval/datos/correos.json` armados con sus cabeceras, su HTML y sus adjuntos, y leídos por `src/lib/analisisCorreo.js`. Se
escribieron para este set, con nombres inventados. Las reglas se ajustaron con estos mismos correos: la tabla sirve para no volver atrás.

| Medida | Valor | Umbral |
| --- | --- | --- |
| Engaños en Precaución o Peligroso | 100.00 % de 30 | ≥ 100.00 % |
| Engaños en Peligroso | 100.00 % de 30 |  |
| Correos comunes en Precaución o Peligroso | 0.00 % de 34 | ≤ 0.00 % |
| Dice bien qué te piden | 95.24 % | ≥ 95.20 % |

| Esperado | verde | gris | amarillo | rojo |
| --- | --- | --- | --- | --- |
| engano | 0 | 0 | 0 | 30 |
| legitimo | 32 | 2 | 0 | 0 |

Primera vez que el motor leyó cada grupo de correos, antes de ajustar nada con ellos (`eval/datos/primeras_pasadas.json`). Es la medida que más se
parece a lo que pasa con un texto nuevo, aunque los textos los escribió quien hizo las reglas y son pocos.

| Grupo | Engaños que avisa | Con el detector anterior | Comunes marcados por error | Con el detector anterior |
| --- | --- | --- | --- | --- |
| 1 (2026-12-21) | 29 de 30 (96.67 %) | 14 de 30 (46.67 %) | 1 de 34 (2.94 %) | 2 de 34 (5.88 %) |

## Matriz de confusión

| Esperado | verde (Sin señales) | gris (No pudimos verificarlo) | amarillo (Precaución) | rojo (Peligroso) |
| --- | --- | --- | --- | --- |
| legitimo | 1012 | 69 | 36 | 0 |
| malicioso | 0 | 10 | 756 | 1451 |

## Por categoría

| Esperado | Categoría | Casos | verde | gris | amarillo | rojo |
| --- | --- | --- | --- | --- | --- | --- |
| legitimo | tranco | 1000 | 907 | 57 | 36 | 0 |
| legitimo | argentino | 58 | 58 | 0 | 0 | 0 |
| legitimo | url-larga | 12 | 12 | 0 | 0 | 0 |
| legitimo | mapas | 6 | 4 | 2 | 0 | 0 |
| legitimo | acortador | 9 | 0 | 9 | 0 | 0 |
| legitimo | subdominio | 19 | 18 | 1 | 0 | 0 |
| legitimo | con-palabras | 12 | 12 | 0 | 0 | 0 |
| malicioso | typosquat | 2200 | 0 | 10 | 751 | 1439 |
| malicioso | borde | 11 | 0 | 0 | 1 | 10 |
| legitimo | borde | 1 | 1 | 0 | 0 | 0 |
| malicioso | reportado | 2 | 0 | 0 | 1 | 1 |
| malicioso | regresion | 4 | 0 | 0 | 3 | 1 |

## Maliciosos por técnica

| Técnica | Casos | verde | gris | amarillo | rojo | Detección |
| --- | --- | --- | --- | --- | --- | --- |
| leet | 215 | 0 | 0 | 0 | 215 | 100.00 % |
| homoglifo | 215 | 0 | 0 | 0 | 215 | 100.00 % |
| omision | 389 | 0 | 0 | 155 | 234 | 100.00 % |
| transposicion | 345 | 0 | 0 | 132 | 213 | 100.00 % |
| insercion | 748 | 0 | 0 | 294 | 454 | 100.00 % |
| malformado | 270 | 0 | 10 | 170 | 90 | 96.30 % |
| pares | 18 | 0 | 0 | 0 | 18 | 100.00 % |
| userinfo | 2 | 0 | 0 | 0 | 2 | 100.00 % |
| userinfo-codificado | 1 | 0 | 0 | 1 | 0 | 100.00 % |
| ip-decimal | 1 | 0 | 0 | 0 | 1 | 100.00 % |
| ip-hexadecimal | 1 | 0 | 0 | 0 | 1 | 100.00 % |
| ip-octal | 1 | 0 | 0 | 0 | 1 | 100.00 % |
| punycode | 2 | 0 | 0 | 0 | 2 | 100.00 % |
| unicode | 1 | 0 | 0 | 0 | 1 | 100.00 % |
| subdominio-marca | 1 | 0 | 0 | 0 | 1 | 100.00 % |
| barra-invertida | 1 | 0 | 0 | 0 | 1 | 100.00 % |
| marca-en-subdominio | 1 | 0 | 0 | 0 | 1 | 100.00 % |
| phishtank | 1 | 0 | 0 | 1 | 0 | 100.00 % |
| regresion | 4 | 0 | 0 | 3 | 1 | 100.00 % |

## Qué señal produjo cada veredicto

Cuántos veredictos sumaron puntos con cada señal. "Decisiva" es la que más puntos aportó en ese caso.
El detalle de cada caso está en `eval/resultados.csv`.

| Señal | En legítimos | En maliciosos | Decisiva |
| --- | --- | --- | --- |
| `marca_parecido` | 8 | 1128 | 1136 |
| `marca_nombre` | 27 | 358 | 385 |
| `marca_letras` | 0 | 321 | 321 |
| `marca_alfabeto` | 0 | 218 | 218 |
| `marca_en_enlace_invalido` | 0 | 173 | 173 |
| `ip` | 0 | 4 | 3 |
| `palabras_gancho` | 3 | 0 | 3 |
| `arroba_userinfo` | 0 | 2 | 2 |
| `direccion_temporal` | 2 | 0 | 2 |
| `marca_subdominio` | 0 | 2 | 2 |
| `nombre_senuelo` | 2 | 11 | 2 |
| `tld_barato` | 1 | 3 | 2 |
| `barra_invertida` | 0 | 1 | 1 |
| `dato_codificado` | 1 | 0 | 1 |
| `muchos_guiones` | 1 | 0 | 1 |
| `punycode` | 1 | 0 | 1 |
| `arroba_en_camino` | 0 | 1 | 0 |
| `ip_disfrazada` | 0 | 3 | 0 |
| `piso_marca_mas_senal_fuerte` | 0 | 218 | 0 |
| `prefijo_www_falso` | 0 | 90 | 0 |
| `ruta_sensible` | 0 | 1 | 0 |
| `sin_https` | 0 | 3 | 0 |

## Falsos positivos (36)

| Dirección | Categoría | Nivel | Señales |
| --- | --- | --- | --- |
| https://mail.ru/ | tranco | amarillo | marca_parecido |
| https://apple-dns.net/ | tranco | amarillo | marca_nombre |
| https://tiktokv.com/ | tranco | amarillo | marca_parecido |
| https://skybridge.click/ | tranco | amarillo | tld_barato |
| https://amazon.dev/ | tranco | amarillo | marca_nombre |
| https://amazon-adsystem.com/ | tranco | amarillo | marca_nombre |
| https://google-analytics.com/ | tranco | amarillo | marca_nombre |
| https://youtube-nocookie.com/ | tranco | amarillo | marca_nombre |
| https://cdn-apple.com/ | tranco | amarillo | marca_nombre |
| https://telegram.me/ | tranco | amarillo | marca_nombre |
| https://media-amazon.com/ | tranco | amarillo | marca_nombre |
| https://amazon.co.uk/ | tranco | amarillo | marca_nombre |
| https://google.cn/ | tranco | amarillo | marca_nombre |
| https://amazon.de/ | tranco | amarillo | marca_nombre |
| https://tiktokv.us/ | tranco | amarillo | marca_parecido |
| https://netflix.net/ | tranco | amarillo | marca_nombre |
| https://tiktokv.eu/ | tranco | amarillo | marca_parecido |
| https://tencent-cloud.net/ | tranco | amarillo | marca_parecido |
| https://facebook.net/ | tranco | amarillo | marca_nombre |
| https://amazon.co.jp/ | tranco | amarillo | marca_nombre |
| https://google.de/ | tranco | amarillo | marca_nombre |
| https://google.com.hk/ | tranco | amarillo | marca_nombre |
| https://discord.media/ | tranco | amarillo | marca_nombre |
| https://icloud-content.com/ | tranco | amarillo | marca_nombre |
| https://hicloud.com/ | tranco | amarillo | marca_parecido |
| https://amazon.fr/ | tranco | amarillo | marca_nombre |
| https://amazon.ca/ | tranco | amarillo | marca_nombre |
| https://amazon.in/ | tranco | amarillo | marca_nombre |
| https://amazon.it/ | tranco | amarillo | marca_nombre |
| https://google.co.uk/ | tranco | amarillo | marca_nombre |
| https://discordapp.com/ | tranco | amarillo | marca_nombre |
| https://px-cloud.net/ | tranco | amarillo | marca_parecido |
| https://amazon.co.za/ | tranco | amarillo | marca_nombre |
| https://ssl-images-amazon.com/ | tranco | amarillo | marca_nombre |
| https://tiktokw.us/ | tranco | amarillo | marca_parecido |
| https://amazon.com.au/ | tranco | amarillo | marca_nombre |

## Maliciosos no detectados (10)

| Dirección | Técnica | Marca | Nivel | Señales |
| --- | --- | --- | --- | --- |
| wwww.gali'cia.-com | malformado | galicia | gris | sin puntos (sin_formato) |
| galicia.-com | malformado | galicia | gris | sin puntos (sin_formato) |
| wwww.mac'ro.-com | malformado | macro | gris | sin puntos (sin_formato) |
| macro.-com | malformado | macro | gris | sin puntos (sin_formato) |
| wwww.mo'do.-com | malformado | modo | gris | sin puntos (sin_formato) |
| modo.-com | malformado | modo | gris | sin puntos (sin_formato) |
| wwww.cla'ro.-com | malformado | claro | gris | sin puntos (sin_formato) |
| claro.-com | malformado | claro | gris | sin puntos (sin_formato) |
| wwww.pers'onal.-com | malformado | personal | gris | sin puntos (sin_formato) |
| personal.-com | malformado | personal | gris | sin puntos (sin_formato) |
