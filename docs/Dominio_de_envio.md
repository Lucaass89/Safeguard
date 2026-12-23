# Dominio propio de envío

Estado al 29/11/2026: **el código está listo, falta el dominio y el proveedor**. Hoy los correos salen por la
cuenta de Gmail (`GMAIL_USER`). Mandar simulaciones desde Gmail puede ir contra sus políticas y la cuenta puede
quedar bloqueada, así que este cambio es requisito antes del primer cliente pago.

## Qué ya hace el código

`supabase/functions/_shared/correo.ts` elige cómo mandar. Lo usan `phishguard-avisar-campana` (el correo de la
simulación y el kit) y `phishguard-avisar-caida` (el aviso a quien administra).

- Si están los secretos `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` y `SMTP_FROM`, usa ese servidor.
  - `SMTP_PORT` es opcional: 465 usa TLS directo y 587 usa STARTTLS.
- Si no están, sigue con Gmail (`GMAIL_USER` y `GMAIL_APP_PASSWORD`), como hasta ahora.
- El nombre visible sigue siendo el de la plantilla. La dirección es la de `SMTP_FROM`, siempre del dominio de
  SafeGuard, nunca la de un banco ni la de ARCA.

## Pasos que faltan (los hace el equipo)

1. **Comprar el dominio.**
   - Un `.com.ar` en NIC Argentina o un `.com` en cualquier registrador.
   - Conviene mandar desde un subdominio, por ejemplo `avisos.<dominio>`, para que la reputación de los envíos
     no afecte al dominio principal.
2. **Elegir un proveedor de correo transaccional con SMTP.**
   - Por ejemplo Brevo, Resend o Amazon SES. Varios tienen un plan gratis con un tope diario: revisar el precio y
     el tope vigentes.
   - Leer su política sobre simulaciones de phishing. Algunos la prohíben aunque haya un convenio firmado.
3. **Cargar en el DNS del dominio los registros que da el proveedor:**
   - **SPF:** un registro TXT con `v=spf1 include:<lo que indique el proveedor> ~all`.
   - **DKIM:** uno o más registros (CNAME o TXT) con la clave que genera el proveedor.
   - **DMARC:** un registro TXT en `_dmarc.<dominio>`.
     - Empezar con `v=DMARC1; p=none; rua=mailto:<correo del equipo>` para mirar los reportes unas semanas.
     - Después pasar a `p=quarantine`.
4. **Verificar el dominio en el proveedor** y crear el usuario SMTP.
5. **Cargar los secretos en Supabase** (Edge Functions → Secrets): `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`,
   `SMTP_PASSWORD` y `SMTP_FROM` (por ejemplo `simulaciones@avisos.<dominio>`). No van en el repositorio.
6. **Probar** con una campaña a una cuenta propia y mirar en "Mostrar original" que SPF, DKIM y DMARC digan PASS.
7. **Pedirle a cada organización cliente que autorice el dominio** en su servidor de correo antes de la primera
   campaña.
   - En Google Workspace y en Microsoft 365 existe una opción para simulaciones de phishing ("advanced delivery"
     en Microsoft). Sin eso, el filtro puede mandar el correo a spam.
   - Ese paso conviene sumarlo al convenio.
8. **Actualizar los documentos.**
   - Propuesta: "Dominio propio de envío" pasa a Implementada.
   - Sacar el riesgo de Gmail de "Límites hoy".
   - CLAUDE.md.

## La página de la práctica también necesita otro dominio

Desde el 23/12/2026, la página que se abre al tocar el enlace de una simulación (`/simulacion/…`) imita la de una marca
inventada, pide datos y no dice de entrada que es una práctica. Está en la misma dirección que el resto del sitio. Si
Google Safe Browsing o Vercel la toman por phishing, pueden marcar o bajar todo el sitio, también SafeLink y la app.

Para que eso no pase, antes de la primera campaña con un cliente conviene:

- Comprar un segundo dominio solo para las prácticas. Un subdominio del dominio principal no alcanza, porque la marca
  puede caer sobre los dos.
- Publicar ahí solo las páginas de la práctica (`/simulacion/…` y `/bien/…`), en un proyecto aparte, y armar con esa
  dirección los enlaces de las campañas. Hoy salen de la dirección del panel (`origen` en `phishguard-avisar-campana` y
  `enlaceDePractica` en `frontend/src/lib/enviosCampana.js`).
- Leer las condiciones de uso de Vercel sobre simulaciones de phishing.
