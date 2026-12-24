# Publicar la extensión y la app en sus tiendas

Estado al 24/12/2026: **pendiente**. Las cuentas las abre el equipo, porque piden el documento y el pago de una persona.
Cuando estén, los cambios de código de esta lista se pueden hacer acá. Las reglas son las de esa fecha: antes de pagar,
mirar que sigan igual.

## Lo que tiene fecha: la app bajada del sitio

En 2027 Android empieza a frenar en todo el mundo las apps de quien no verificó su identidad, también las que se bajan de
un sitio y no de una tienda, como la nuestra. Ya pasa en Brasil, Indonesia, Singapur y Tailandia para las tiendas. Para
el resto Google habla de enero a marzo de 2027, sin nombrar a la Argentina.

Si no hacemos nada, para instalar SafeGuard una persona va a tener que activar un permiso avanzado y esperar un día.

- **Alcanza con la cuenta gratis** si la van a usar pocas personas: la cuenta "de distribución limitada" es para
  estudiantes, no pide documento y sirve para hasta 50 celulares.
- **Para cualquier persona** hace falta la cuenta completa: USD 25 una sola vez y verificar la identidad. Es la misma
  cuota que Google Play, así que si van a publicar en Google Play conviene abrir esa cuenta directamente.
- En las dos hay que registrar el paquete `com.safeguard.app` y mandar un APK firmado con nuestra clave (la del alias
  `safeguard`). Sin esa clave no se puede registrar.

## Extensión en Chrome Web Store

**Lo que hace el equipo**

1. Abrir la cuenta de desarrollador. Se paga una sola vez (USD 5).
2. Subir `frontend/public/safelink.zip`, que se arma con `npm run extension:zip`.
3. Completar la ficha: el ícono de 128 × 128 ya está. Hace falta al menos una captura de 1280 × 800 (hasta cinco) y
   conviene una imagen chica de 440 × 280.
4. Elegir "No listada" al principio: la instala quien tenga el enlace. La revisión es la misma que para publicarla del
   todo y suele tardar unos días, a veces semanas, porque la extensión lee todas las páginas.

**Antes de subirla hay que cambiar**

- La descripción del `manifest.json` termina con "La revisión se hace en tu compu". No es del todo así: la dirección de
  las páginas que no dan verde se manda a nuestro servidor. La tienda pide que eso se diga claro en la ficha y en la
  ventanita.
- En Privacidad falta la frase que pide la tienda: que esos datos se usan solo para eso y cumplen su política de uso
  limitado.

**Textos para copiar en la pestaña de privacidad**

- **Propósito único:** Avisar si la página que estás viendo o un enlace parece una estafa.
- **`tabs`:** para leer la dirección de la pestaña activa y mostrar su color.
- **`storage`:** para guardar tus preferencias y la lista de sitios peligrosos.
- **`notifications`:** para avisarte cuando entrás a un sitio que da rojo.
- **`contextMenus`:** para la opción "Revisar con SafeLink" del clic derecho.
- **Acceso a los sitios:** para marcar los enlaces peligrosos dentro de la página y los resultados de los buscadores.
- **Código remoto:** no usa.
- **Datos que junta:** historial web. La dirección de las páginas que no dan verde se manda a nuestro servidor, sin lo
  que va después de `#`, para revisarla. No se guarda, no se vende y no se usa para otra cosa.
- **Política de privacidad:** `https://safeguard-ar.vercel.app/privacidad`.

## App en Google Play

**Lo que hace el equipo**

1. Abrir la cuenta en Play Console: USD 25 una sola vez y verificar la identidad.
2. Juntar **12 personas que prueben la app durante 14 días seguidos**. Es obligatorio en las cuentas personales nuevas
   antes de publicarla para todos.
3. Al configurar la firma, **subir nuestra clave** en lugar de dejar que Google cree otra. Si no, quien la bajó del sitio
   tiene que desinstalarla para actualizar desde la tienda.
4. Completar los formularios: seguridad de los datos, público, clasificación de contenido y una cuenta de prueba para
   que la revisen.

**Lo que hay que cambiar en el código para la versión de la tienda**

- **Sacar el pago de PhishGuard.** Google cobra su comisión por los servicios digitales que se pagan dentro de la app y
  no deja usar Mercado Pago ni enlazar a una página para pagar. La app puede mostrar el plan y decir que se paga en la
  web, sin enlace. Hoy se puede ir a pagar desde Empresas, el pedido de piloto, PhishGuard, Tu empresa y
  Campañas.
- **Sacar el botón "Actualizar"**, que baja el APK de nuestro sitio. Una app de Google Play solo se puede actualizar
  desde Google Play.
- **Sumar una página para pedir que se borre la cuenta** sin tener la app. Dentro de la app ya se puede, desde Perfil.
- Compilar el formato que pide la tienda (AAB). Hoy la tarea de GitHub arma solo el APK.

Lo que ya cumple: apunta a Android 17 (nivel 37) y la tienda pide 16 (nivel 36) o más.

## De dónde sale esto

Leído el 24/12/2026. A las dos primeras entramos directo; las demás las leímos con un buscador.

- [Verificación de desarrolladores, preguntas](https://developer.android.com/developer-verification/guides/faq)
- [Verificación de desarrolladores, fechas](https://developer.android.com/developer-verification/guides/distributor-resources)
- [Google Play, pagos](https://support.google.com/googleplay/android-developer/answer/10281818)
- [Google Play, actualizaciones por fuera de la tienda](https://support.google.com/googleplay/android-developer/answer/16559646)
- [Google Play, 12 personas durante 14 días](https://support.google.com/googleplay/android-developer/answer/14151465)
- [Google Play, nivel de Android](https://support.google.com/googleplay/android-developer/answer/11926878)
- [Google Play, borrar la cuenta](https://support.google.com/googleplay/android-developer/answer/13327111)
- [Google Play, firma de la app](https://support.google.com/googleplay/android-developer/answer/9842756)
- [Chrome Web Store, pestaña de privacidad](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy)
- [Chrome Web Store, imágenes](https://developer.chrome.com/docs/webstore/images)
- [Chrome Web Store, revisión](https://developer.chrome.com/docs/webstore/review-process)
