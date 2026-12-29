# Dominio propio de envío

Estado al 29/12/2026: **el dominio elegido es `somossafeguard.com.ar`; falta comprarlo, y falta el
servidor de correo de las simulaciones**. El código está listo. Hoy los correos salen por la
cuenta de Gmail (`GMAIL_USER`). Las políticas de Gmail prohíben usarla para phishing y Google la puede bloquear, así que
este cambio es requisito antes del primer cliente pago.

## Antes de contratar un proveedor: casi todos prohíben las simulaciones

La versión anterior de este documento ponía de ejemplo a Brevo, Resend y Amazon SES. **Ninguno de los tres sirve**: el
24/12/2026 buscamos en sus páginas oficiales y no aceptan simulaciones de phishing.

| Proveedor | Qué dicen sus condiciones |
| --- | --- |
| Brevo | No acepta servicios de seguridad que hacen simulaciones de phishing, aunque sean legales |
| Resend | Las prohíbe aunque la organización que se prueba las haya autorizado, y no da excepciones. Para los avisos sí sirve |
| Amazon SES | El phishing simulado es un motivo para revisar o frenar la cuenta |
| SMTP2GO | Prohíbe el phishing falso para un entrenamiento o una prueba |
| Twilio SendGrid | Prohíbe las pruebas de seguridad, con el phishing simulado nombrado |
| Mailgun, Postmark, SocketLabs | No encontramos nada sobre simulaciones: hay que preguntarles |

Las condiciones cambian: leer el texto vigente antes de decidir. Quedan tres caminos:

1. **Pedir permiso por escrito** a un proveedor que no las prohíba. Contarle qué hace PhishGuard, que cada organización
   firma un convenio y que nunca se guarda lo que la persona escribe. Sin un "sí" por escrito, no contratar.
2. **Un servidor de correo propio** en un proveedor de hosting que acepte por escrito simulaciones autorizadas. Necesita
   una dirección IP fija, su DNS inverso y el puerto 25 abierto hacia afuera. Es lo que más trabajo lleva, y la
   reputación arranca de cero.
3. **Que cada organización preste una cuenta de su propio correo** para mandarle a su gente. Es lo que mejor llega y no
   depende de un tercero, pero hoy no se puede: el código usa un solo servidor para todas las organizaciones.

Mientras tanto, los pilotos salen por Gmail. Si `GMAIL_USER` es la misma cuenta que usan para el contacto
(saafeguardd@gmail.com), conviene pasar las simulaciones a otra cuenta de Gmail: si Google bloquea la de contacto, se
pierden también los pedidos de piloto y el acceso a Mercado Pago y Firebase.

## Empezar por los avisos, que no son simulaciones

Los avisos a quien administra (un ingreso nuevo, alguien que tocó el enlace, el refuerzo que salió, el plan que termina) y
los pedidos de piloto son correos comunes. Pueden salir por su propio servidor, así que no hay que esperar a resolver las
simulaciones para usar el dominio:

1. **Comprar `somossafeguard.com.ar`** en [NIC Argentina](https://nic.ar), a nombre de quien vaya a quedar a cargo.
2. **Crear la zona DNS.** NIC Argentina no guarda los registros: hay que cargarlos en otro servicio, por ejemplo una cuenta
   de Cloudflare. Ahí se agrega el dominio, y los dos servidores de nombres que da se cargan en NIC con "Delegar".
3. **Crear una cuenta en [Resend](https://resend.com)** y agregar el dominio `avisos.somossafeguard.com.ar`. El plan gratis
   da 100 correos por día y 3.000 por mes.
4. **Copiar en el DNS los registros que muestra Resend.** Los valores son propios de cada cuenta: se copian de ahí. El
   nombre completo de cada uno queda así, y Cloudflare le agrega solo el dominio al final:

   | Tipo | Nombre | Valor |
   | --- | --- | --- |
   | TXT | `resend._domainkey.avisos.somossafeguard.com.ar` | la clave DKIM que da Resend |
   | MX | `send.avisos.somossafeguard.com.ar` | el servidor que da Resend, con su prioridad |
   | TXT | `send.avisos.somossafeguard.com.ar` | el SPF que da Resend |
   | TXT | `_dmarc.somossafeguard.com.ar` | `v=DMARC1; p=none;` |

5. **Crear una clave** en Resend que solo pueda mandar, y cargar estos secretos en Supabase (Edge Functions → Secrets). La
   clave no se pasa por chat ni va en el repositorio.

   | Secreto | Valor |
   | --- | --- |
   | `AVISOS_SMTP_HOST` | `smtp.resend.com` |
   | `AVISOS_SMTP_USER` | `resend` |
   | `AVISOS_SMTP_PASSWORD` | la clave de Resend |
   | `AVISOS_SMTP_FROM` | `avisos@avisos.somossafeguard.com.ar` |

6. **Probar** con un pedido desde `/piloto` y mirar en "Mostrar original" que SPF, DKIM y DMARC digan PASS. Antes tienen
   que estar publicadas las funciones con este cambio.

`avisos@…` no tiene casilla: si alguien responde un aviso, la respuesta va a saafeguardd@gmail.com.

Las simulaciones y los kits de WhatsApp y SMS, que llevan el texto de la simulación, nunca salen por ahí. Tampoco hay que
mandarlas a mano por esa cuenta: Resend las prohíbe y puede cerrarla. Conviene que cada servidor use un subdominio
distinto, para que un problema con las simulaciones no arrastre a los avisos.

## Qué ya hace el código

`supabase/functions/_shared/correo.ts` elige cómo mandar. Por ahí sale todo: las campañas, los refuerzos, los avisos a
quien administra y los pedidos de piloto.

- Si están los secretos `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` y `SMTP_FROM`, usa ese servidor.
- `SMTP_PORT` es opcional. **Usar 465** (TLS directo), que es el que viene por defecto. Supabase no deja que las
  funciones salgan por los puertos 25 y 587. Si el servidor no tiene 465, sirve otro con STARTTLS, por ejemplo 2525.
- Si además están los `AVISOS_SMTP_*`, los avisos y los pedidos de piloto salen por ese otro servidor. Si falta alguno
  de los cuatro obligatorios, salen por el mismo que las simulaciones.
- Si no están los `SMTP_*`, sigue con Gmail (`GMAIL_USER` y `GMAIL_APP_PASSWORD`), como hasta ahora.
- El nombre visible es el de la plantilla. La dirección es la de `SMTP_FROM`, siempre del dominio de SafeGuard, nunca la
  de un banco ni la de un organismo.

**Direcciones que no existen.** Si el servidor rechaza una dirección en el momento, el panel lo dice al lado de esa
persona. Gmail casi nunca la rechaza al mandar: el rebote llega un rato después a la casilla de `GMAIL_USER`, y en el
panel esa persona figura como enviada. Después de cada campaña conviene mirar esa casilla.

## Pasos que faltan (los hace el equipo)

1. **Comprar el dominio.** Un `.com.ar` en NIC Argentina (se paga por año y pide CUIT o CUIL con Clave Fiscal; queda a
   nombre de quien hace el trámite) o un `.com` en cualquier registrador. Conviene mandar desde un
   subdominio que no diga que es una práctica, por ejemplo `correo.somossafeguard.com.ar`, y que no sea el de los avisos.
2. **Elegir por dónde se manda**, con los tres caminos de arriba. Tiene que dar una dirección IP fija: Microsoft 365 la
   pide para dejar pasar las simulaciones.
3. **Cargar en el DNS del dominio** los registros que da el proveedor o el servidor:
   - **SPF:** un registro TXT con `v=spf1 include:<lo que indique el proveedor> ~all`.
   - **DKIM:** uno o más registros (CNAME o TXT) con la clave que firma los correos.
   - **DMARC:** un registro TXT en `_dmarc.<dominio>`. Empezar con
     `v=DMARC1; p=none;` y, cuando los correos pasen SPF y DKIM durante unas semanas, cambiar a `p=quarantine`. Los
     reportes (`rua=mailto:…`) tienen que ir a una casilla del mismo dominio: a una de Gmail la mayoría no los manda.
4. **Crear el usuario** con el que se manda.
5. **Cargar los secretos en Supabase** (Edge Functions → Secrets): `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` y
   `SMTP_FROM` (por ejemplo `mensajes@correo.somossafeguard.com.ar`). No van en el repositorio.
6. **Probar** con una campaña a una cuenta propia y mirar en "Mostrar original" que SPF, DKIM y DMARC digan PASS.
7. **Pedirle a cada organización que deje pasar los correos** antes de la primera campaña. Sin eso, el filtro los puede
   mandar a spam.
   - En Microsoft 365: Defender → Directivas y reglas → Directivas de amenazas → Entrega avanzada → Simulación de
     phishing. Pide el dominio de envío y la dirección IP.
   - En Google Workspace, quien administra el correo tiene que autorizar la IP o el dominio.
   - El convenio ya lo prevé en la cláusula 7.3.
8. **Actualizar CLAUDE.md** y este documento.

## Mensaje para pedir el permiso por escrito

Para Mailgun, Postmark, SocketLabs o un hosting, por su formulario de soporte, antes de pagar nada:

> Hola. Somos SafeGuard, de Argentina. Tenemos un servicio de concientización: las empresas e instituciones educativas nos
> contratan para mandarle a su propio personal correos de phishing simulado y enseñarle a reconocerlos.
>
> - Cada organización firma un convenio antes de empezar, y solo se manda a dominios y direcciones que aprobamos a mano.
> - Usamos un dominio nuestro como remitente, nunca el de un banco ni el de otra empresa.
> - La página no guarda ni recibe lo que la persona escribe, y enseguida le explica que era un ejercicio.
> - Son pocos correos: pilotos de hasta 50 personas, una o dos veces por mes.
>
> ¿Sus condiciones de uso permiten este envío? Si es así, ¿nos lo confirman por escrito? También necesitamos saber si
> tendríamos una dirección IP fija y si podemos conectarnos por el puerto 465 o el 2525.

En inglés:

> Hello. We are SafeGuard, based in Argentina. We run a security awareness service: companies and schools hire us to send
> simulated phishing emails to their own staff and teach them how to spot them.
>
> - Every organization signs an agreement first, and we only send to domains and addresses we have approved by hand.
> - We send from a domain we own, never from a bank's or another company's domain.
> - The landing page does not store or receive what people type, and it then explains that it was an exercise.
> - Volume is low: pilots of up to 50 people, once or twice a month.
>
> Does your acceptable use policy allow this? If so, could you confirm it in writing? We also need to know whether we would
> get a dedicated IP address and whether we can connect on port 465 or 2525.

## La página de la práctica también necesita otro dominio

Desde el 23/12/2026, la página que se abre al tocar el enlace de una simulación (`/simulacion/…`) imita la de una marca
inventada, pide datos y no dice de entrada que es una práctica. Está en la misma dirección que el resto del sitio. Si
Google Safe Browsing o Vercel la toman por phishing, pueden marcar o bajar todo el sitio, también SafeLink y la app.

Las condiciones de uso de Vercel prohíben el phishing y hacerse pasar por otro, y no dicen nada de simulaciones
autorizadas. Antes de la primera campaña con un cliente conviene:

- Preguntarle a Vercel por escrito si acepta simulaciones autorizadas. Si dice que no, publicar estas páginas en otro
  proveedor que sí las acepte.
- Comprar un segundo dominio solo para las prácticas. Un subdominio del dominio principal no alcanza, porque la marca
  puede caer sobre los dos.
- Publicar ahí solo las páginas de la práctica (`/simulacion/…` y `/bien/…`), en un proyecto aparte, y armar con esa
  dirección los enlaces de las campañas. Hoy salen de `SITIO` y `origenDeEnlaces` en `supabase/functions/_shared/envios.ts`
  y de `enlaceDePractica` en `frontend/src/lib/enviosCampana.js`.

## De dónde sale esto

Leído el 24/12/2026, y las de Resend el 29/12/2026. A la de Vercel y las de Resend entramos directo; las demás las leímos con un buscador, así que hay que abrirlas
antes de contratar.

- [Brevo, política antispam](https://www.brevo.com/legal/antispampolicy/)
- [Resend, uso aceptable](https://resend.com/legal/acceptable-use),
  [SMTP](https://resend.com/docs/send-with-smtp), [dominios](https://resend.com/docs/dashboard/domains/introduction) y
  [precios](https://resend.com/pricing)
- [Amazon SES, revisión de envíos](https://docs.aws.amazon.com/ses/latest/dg/faqs-enforcement.html)
- [SMTP2GO, condiciones](https://www.smtp2go.com/terms/)
- [Twilio, política de correo](https://www.twilio.com/en-us/legal/service-country-specific-terms/email)
- [Vercel, uso aceptable](https://vercel.com/legal/acceptable-use-policy)
- [Supabase, límites de las funciones](https://supabase.com/docs/guides/functions/limits)
- [Microsoft 365, entrega avanzada](https://learn.microsoft.com/en-us/defender-office-365/advanced-delivery-policy-configure)
