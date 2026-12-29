# SafeGuard

Trabajo Final de Carrera (Analista de Sistemas) de Lucas Acosta, Fermín Lavin y Mauricio Matos.
SafeGuard es una plataforma contra el phishing con dos módulos:

- **PhishGuard** (puerta Empresas, `/empresas`): campañas de phishing simulado por correo (SMTP),
  kit de texto para WhatsApp/SMS (no se envía), página de enseñanza en el momento (`/simulacion/:token`,
  `/bien/:token`), tablero, informe, alta/baja de empleados por planilla y cobro con Mercado Pago
  (función `phishguard-mercadopago`). La enseñanza (paso `leccion` de `pages/Simulacion.jsx` y `/bien/:token` en
  `pages/Reconocimiento.jsx`) usa `components/LeccionSimulacion.jsx` (prefijo `lec-`): "Tranqui: era un ejercicio de tu
  organización", el mensaje que llegó con las pistas marcadas a mano y numeradas (`lib/pistasMensaje.js`: quién lo manda, el
  apuro, el pedido de plata o datos y el enlace; en WhatsApp y SMS no hay asunto), la pista del caso (`textoDeLeccion`), tres
  consejos y "Entendido"; quien no tocó el enlace ve un festejo en verde con una medalla y las mismas señales. Faro saluda arriba de la
  lección y festeja al lado de la medalla.
  El clic (desde el 23/12/2026) se cuenta al abrir el enlace, no al tocar un botón de adentro. El enlace abre una página trampa según la
  categoría de la plantilla (`components/PaginaTrampa.jsx`, datos en `lib/paginaTrampa.js`: banco, organismo, envío, colegio, portal interno,
  pagos, centro de ayuda o la tienda Vitrina), con el nombre del remitente y sus propios colores en los dos temas (`Simulacion.css`), y nunca
  dice que es una práctica. `clic` se registra con la primera señal de una persona (`lib/senalPersona.js`): un gesto real (`isTrusted`) del
  mouse, el teclado o la pantalla, volver a la pestaña después de 10 segundos o, en un celular, 5 segundos a la vista. En una compu el tiempo
  solo no alcanza, porque los antivirus de correo abren los enlaces, y un navegador automático nunca cuenta: ahí queda solo
  `pagina_abierta`. Por eso `api/_lib/capturar.js` tiene que seguir anunciándose como automático (la prueba falla si no): si no, pegar el
  enlace en SafeLink contaría como clic. Enviar el formulario o pagar en la tienda deja `datos`; eso, "Cancelar" o volver a la pestaña sin haber escrito
  llevan a la explicación, y quien abre el enlace otra vez va directo a ella. Lo que escribe la persona no sale del navegador. Con la sesión
  de quien administra nada cuenta (queda solo `pagina_abierta`) y arriba lo dice una barra (`VistaDeAdministracion`); las dos páginas comparten `lib/useSimulacion.js`.
  Campañas (`lib/enviosCampana.js`) muestra aparte los enlaces que se abrieron sin señales de una persona y ofrece "Copiar la explicación"
  para quien tocó el enlace y no la terminó. No es infalible, y así lo dicen las preguntas de `/empresas`.
  Se empieza con un **piloto gratis** (desde el 24/12/2026): 60 días y hasta 50 personas, sin tarjeta. El público lo pide en `/piloto` y el
  equipo lo habilita a mano en el SQL Editor de Supabase con `select phishguard_habilitar_piloto('correo@ejemplo.com');` (nombre, personas y días
  son opcionales; esa cuenta de SafeGuard ya tiene que existir), con el convenio firmado. Deja a la organización en `prueba_gratis`. Para que
  pueda cargar a su equipo hay que aprobarle el dominio, ahí mismo con `p_dominio => 'empresa.com.ar'` o después.
  Después se paga **de a un mes** (30 días; los que quedan se suman, y si el mes nuevo cuesta más, valen menos en proporción al precio). Paga solo
  quien ya administra una organización: sin eso, `/adquirir` ofrece el piloto y la función de cobro no crea el pago (así ningún desconocido compra
  sin convenio). `organizaciones.plan_hasta` dice hasta cuándo dura; vacío es sin vencimiento, como las organizaciones del equipo. Al terminar
  no se borra nada ni se cobra solo: el tablero, los informes y el equipo se siguen viendo, y las campañas y los refuerzos quedan en pausa. Lo hace
  cumplir la base (disparadores `campanas_exigir_plan` y `eventos_exigir_plan`, error `SG002`). En la web todo sale de `lib/planPhishguard.js`
  (`vigenciaDelPlan`: `sin_fecha`, `vigente`, `por_terminar` a 7 días o menos, y `terminado`). El pago lo acredita `phishguard_acreditar_pago`,
  una sola vez por número de pago. Migración `20261224120000_phishguard_plan_piloto_y_envios.sql`.
  El precio del mes sale de los tramos: USD 1,18 por persona de 1 a 100, USD 1,00 de 101 a 300, USD 0,83 de 301 a
  600 y USD 0,65 desde 601, con un mínimo de USD 29,42 por mes, pasado a pesos con USD 1 = ARS 1.690
  (desde el 15/12/2026, redondeado a pesos enteros; `src/lib/precioPhishguard.js`, `precio.ts` de la función y `phishguard_precio_centavos` en la base tienen que coincidir). Desde el 11/12/2026 los tramos cubren
  el 15 % que se descuenta de cada cobro (`COMISION_PORCENTAJE`): son los anteriores (1 / 0,85 / 0,70 / 0,55 y mínimo 25)
  divididos por 0,85 y redondeados hacia arriba. Los precios de las páginas salen de `precioPhishguard.js`. La cantidad queda en
  `organizaciones.usuarios_contratados` y el panel de la empresa la muestra contra las personas activas (RF-07).
  Límite: hasta un 10 % más de personas activas que las contratadas, redondeado hacia arriba (sin cantidad guardada
  cuentan 25). Lo hace cumplir el disparador `empleados_respetar_limite` en la base (error `SG001`), y
  `limitePersonas` en `precioPhishguard.js` tiene que dar lo mismo que `phishguard_limite_personas`.
  Datos de la empresa: antes de pagar se completa `FormEmpresa` (nombre, tipo PyME o educativa, CUIT opcional,
  responsable y áreas). La función de cobro los valida con `phishguard_empresa_normalizada`, los guarda en
  `phishguard_solicitudes` y los aplica al aprobarse el pago; el panel los edita con `phishguard_guardar_empresa`.
  La validación del navegador (`datosEmpresa.js`) tiene que coincidir con la de la base. `organizaciones` no se
  escribe desde el navegador. Lo que queda a medio escribir en `/adquirir` se guarda en esa pestaña (`guardarBorrador`) y vuelve solo si los datos
  guardados siguen siendo los mismos (`leerBorrador`): si se cambiaron en Tu empresa, valen esos.
  Los pagos de ARS 37.500 hechos antes cuentan como 25 personas, los viejos de prueba de ARS 500 siguen valiendo y
  `montosAceptados` también acepta un pago hecho con USD 1 = ARS 1.500, con los tramos de hoy o los anteriores.
  Los cobros van a la cuenta de Mercado Pago de SafeGuard (saafeguardd@gmail.com, desde el 29/11/2026): la función lee el
  Access Token del Vault (`mercado_pago_access_token`) y solo si no está usa el secreto `MERCADO_PAGO_ACCESS_TOKEN`.
  Si la vuelta de Mercado Pago no llega, `verificarPago.js` consulta el pago cuando la persona vuelve a entrar a PhishGuard y le suma el mes
  (`lib/vueltaDelPago.js` arma lo que dice cada caso). No hay suscripción automática ni pago anual.
  Correos aprobados: una organización solo carga personas, y solo les manda simulaciones, en los dominios y las direcciones que aprobó el equipo
  (`organizaciones.dominios_aprobados` y `correos_aprobados`), para que nadie use PhishGuard contra gente de afuera. El dominio vale exacto (un
  subdominio se aprueba aparte) y uno de correo personal no se puede aprobar: esas personas van de a una. Tampoco hay que aprobar el que comparte
  mucha gente, como el de una universidad. Se hace en el SQL Editor con
  `select phishguard_aprobar_correos('quien@administra.com', 'empresa.com.ar', 'juan@gmail.com');`, y se saca con `phishguard_quitar_correos`. El
  pedido tiene que venir del correo de quien administra: el panel arma ese mensaje. Lo hace cumplir la base al cargar o reactivar a alguien
  (`empleados_correo_aprobado`, error `SG003`) y otra vez justo antes de mandar (`phishguard_tomar_envio`, que anota el texto de `ENVIO_SIN_APROBAR`).
  El panel lo explica con `lib/correosAprobados.js`. Al quitar a una persona se olvida su dirección. Además hay un tope de correos por organización
  cada 24 horas: tres por cada persona de su límite, con un mínimo de 50 (error `SG004`); lo que el servidor de correo no llegó a mandar no cuenta.
  Migración `20261228180000_dominios_aprobados.sql`.
  Envío de campañas: el correo sale de a tandas (40 personas o 25 segundos por llamada). `phishguard_tomar_envio` le da cada persona a una sola tanda,
  así nadie lo recibe dos veces; el navegador (`lib/mandarCampana.js`) llama a `phishguard-avisar-campana` hasta que no falte nadie y muestra el avance.
  Si se corta, la campaña ofrece «Mandar los que faltan», y una dirección que no existe queda anotada en `eventos_simulacion.envio_error`. El tablero
  no cuenta a quien todavía no le salió. El mensaje se arma en `_shared/mensajeCampana.js` y se manda con `_shared/envios.ts`, que usan la función de campañas y
  la tarea diaria.
  Refuerzo: a quien tocó el enlace se le programa otra práctica a los 21 días. La manda sola `phishguard-diario`, una tarea de `pg_cron`
  (lunes a viernes a las 10:07, 11:07 y 12:07 de Argentina) con la clave `phishguard_diario_clave` del Vault: por correo le llega a la persona; por
  WhatsApp o SMS, los mensajes le llegan a quien administra. También avisa que salió el refuerzo y que el plan está por terminar o terminó
  (`avisos.js`). Un refuerzo que lleva más de 15 días atrasado no sale solo. `textoDelRefuerzo` y `salidaDelRefuerzo` (`mandarCampana.js`) dicen en
  Campañas qué día sale: si cambia el horario de la tarea, hay que cambiarlo también ahí.
  Sin verificación en dos pasos: se sacó el 27/11/2026 (componente `DosPasos`, el aviso del perfil y el punto de la lista).
  `phishguard_org_id()` devuelve la organización con cualquier sesión (migración `20261127120000_phishguard_sin_dos_pasos.sql`).
  Los factores TOTP que alguien ya había creado quedan en `auth.mfa_factors` pero la app no los pide.
- **SafeLink** (puerta Personas, `/personas`, gratis): detector propio que devuelve un semáforo
  (verde, amarillo, rojo, gris) con el motivo, para URL, QR, PDF, correo, WhatsApp y cualquier otro archivo.
  Sin cuenta (desde el 23/12/2026): `/revisar` y `/revisar/qr` dan el color, los motivos y qué hacer sin iniciar sesión, en la web y en la app, y no guardan
  nada. La cuenta suma el historial, la foto del sitio y escribirle a Faro; sin cuenta Faro solo contesta las preguntas listas
  (`SALUDO_SIN_CUENTA`). La caja "¿Qué te llegó?" es `components/CajaRevisar.jsx` (no importa el detector); en la portada y en `/personas` la usa
  `components/CajaPublica.jsx`, que deja lo pegado en memoria (`dejarParaRevisar` en `lib/revisionPendiente.js`) y abre `/revisar`, que lo revisa
  solo. Lo que se revisa nunca va en la dirección ni en `history.state`; `?url=` solo completa la caja. El cartel fijo que ofrece la app en los
  celulares (`components/InstalarApp.jsx`) espera mientras haya una caja a la vista (`lib/cajaALaVista.js`) y sale recién al bajar, para no tapar
  «Revisar»; va dentro del `Suspense` de `App.jsx`, así no se asoma antes que la página. Si alguien ingresa desde un resultado, vuelve
  a `/revisar` y se revisa de nuevo, ya con su cuenta (`ingresoDesde`, `retomarRevision`); con Google el texto espera en `sessionStorage`
  (`sg-revision`) y se borra al volver. "Atrás" muestra de nuevo lo último que se revisó.
  **Faro** es el chat que
  explica cada resultado (función `safelink-faro`), en la web y en la app; las preguntas listas y las escritas «¿a dónde me lleva?» y «¿qué era ese enlace?» (`pideResumen` en `lib/faro.js`) se contestan en el navegador con los datos del caso, sin la IA; su personaje es un faro con cara
  (`components/FaroPersonaje.jsx`: `cara` para el avatar del chat, `sinLuz` y `pensando`; `animo` cambia la cara entre `contento`,
  `feliz`, `alerta`, `dudando` y `guino`, y `brazos` le pone brazos que saludan, señalan o festejan, con los valores de `lib/animoFaro.js`;
  cada Faro se mece y parpadea con su propio ritmo, `faseDe` según su `useId`, salvo la `cara`).
  En el chat y en el buscador sin cuenta pone la cara según el color (`animoDeNivel`: el verde no lo pone feliz, porque no ver señales no es
  lo mismo que seguro). También aparece en las pantallas vacías del panel y de la app, la bienvenida, el inicio de la app, la portada, el pie
  de las páginas, `/personas`, `/ingresar`, el juego «¿Estafa o real?», la lección de PhishGuard y la página 404.
  No consulta VirusTotal ni Google Safe Browsing en el veredicto.
  Marcas: las direcciones oficiales están en `src/data/marcas.json`. Red Link (`redlink.com.ar`) es una más, porque ahí tienen su home
  banking el Nación, el Ciudad y otros bancos, y el del Provincia es `bancainternet.com.ar`; `aclaracion` explica una marca que por el nombre no
  se reconoce. Un sitio oficial que no se pudo abrir sigue en gris, pero el motivo dice que la dirección es la oficial (`fraseOficial` y
  `porQueSinVerificar` en `veredicto.js`).
  APK: un enlace a un `.apk` da rojo, salvo desde el sitio oficial de una marca de `marcas.json` o de `descargaConfiable`
  (F-Droid y el sitio de SafeGuard), que da amarillo; nunca verde. En un WhatsApp o un correo, un APK (enlace, adjunto o
  nombre de archivo) siempre da rojo. Si subís el APK, se lee su manifiesto en el navegador (los permisos que pide, el nombre del paquete).
  Mensajes: `lib/engano.js` dice qué te quieren sacar (`PIDE`: código, clave, tarjeta, plata, datos, que prestes tu cuenta o control del aparato) y con qué cuento.
  Las reglas están en `lib/reglasEngano.js` (y las de inglés en `reglasIngles.js`): cada una tiene id, peso, grupo, `pide`, patrones y
  excepciones (`salvo`, `con`, `sin`, `si`), y se leen sobre el texto sin tildes (`aplanar` en `textoPlano.js`). `COMBINACIONES` suma cuando
  se juntan dos o más. Lo usan los mensajes, los correos, los PDF, los documentos y los QR con texto. Qué conviene hacer sale de
  `consejos.js`, según lo que piden. Un texto de menos de tres palabras y sin señales da gris y pide el mensaje entero (`POCO_TEXTO`). Los mensajes nunca se mandan a una IA. Una regla nueva va con su frase para Faro en `frasesFaro.js` (la
  prueba falla si falta).
  Varios enlaces (`variosEnlaces.js`): de un mensaje, un correo o un documento se abren hasta cinco sitios (`ENLACES_QUE_SE_ABREN`): primero los
  denunciados, después los acortadores y después el resto. Los dominios de todos se buscan en `amenazas` y el color lo decide el peor. El de darse de baja
  de un correo no se abre si hay otro. Si trae más de los que se pueden mirar (`ENLACES_MAXIMOS` en `ordenes.js`, 3.000) da gris y lo dice.
  Correos: se pega el original o se sube el `.eml` o `.msg` (`correoMime.js`, `correoOutlook.js`, `htmlCorreo.js`); `remitente.js` compara
  quién dice ser con el dominio, SPF, DKIM y DMARC, y los adjuntos pasan por el lector de archivos.
  Archivos: `tipoArchivo.js` reconoce el tipo real por los bytes, y `inspeccionArchivo.js` mira por dentro sin ejecutar ni subir nada: programas
  (`programas.js`), APK (`manifiestoApk.js`), Office con macros (`ole.js`, `documentosOffice.js`), comprimidos (`zip.js`,
  `comprimidos.js`), documentos de LibreOffice y libros electrónicos, accesos directos y scripts (`ordenes.js`), páginas HTML y SVG (`paginaAdjunta.js`) e
  imágenes con QR (`codigosDeFoto`, pesen lo que pesen). PDF: `pdfCrudo.js` lee los objetos aunque estén comprimidos, `pdfCifrado.js` abre los cifrados que no
  piden contraseña y `pdfEstructura.js` busca JavaScript, acciones al abrir y adjuntos. No es un antivirus: marca
  señales. El enlace a VirusTotal solo se abre si lo tocan, con la huella del archivo, y no cambia el color. Los APK propios
  se reconocen por su huella (`src/data/apkPropios.json`).
  Los enlaces de un documento salen también de los campos de Word, las fórmulas de Excel, las relaciones, los marcos y las direcciones incompletas de una página
  (`enlacesOffice.js`, `direccionCompleta` en `htmlCorreo.js`), y lo que viene metido adentro (una planilla, un PDF, un programa) se abre y se mira igual
  (`verDocumento` en `inspeccionArchivo.js`). `textoDeArchivo.js` saca lo que dice una agenda, un contacto, un CSV, un JSON o un XML sin tomar como enlaces los
  nombres de adentro del formato, y `ecuaciones.js` separa una ecuación común de Word de la que usan los virus. El teléfono de otro país cuenta solo en un mensaje, no en
  un documento.
  Lo que no se pudo mirar nunca da verde: da gris y dice qué fue (un 7-Zip, algo con contraseña, cortado, roto o vacío, una foto que el navegador no abre, un adjunto que no
  llegó entero). Sale de `sinMirar` e `ilegible`, `notaDeLoQueFalto` arma el motivo y `consejos.js` (`segunLoQueFalto`), qué hacer. Lo que viene adentro
  comparte una sola cuenta (`nuevaCuenta` en `inspeccionArchivo.js`: 60 MB abiertos, 2,5 segundos, 6 niveles y 3.000 archivos) y las hojas de un PDF tienen 30 segundos con la
  página a la vista (`relojVisible` en `paginasPdf.js`). Un patrón que lee un archivo o un mensaje no puede tardar el cuadrado de lo que mide: `textosLargos.test.js` arma los que
  lo trababan y falla si alguno vuelve a tardar. Tampoco puede repetir una clase de letras sobre muchos megas, porque el navegador se queda sin lugar: para eso está
  `corridas.js`, y si a un lector igual no le alcanza, `inspeccionarArchivo` da gris (`mirarCon`).
  QR: `qrContenido.js` reconoce lo que trae (web, pago, Wi-Fi, contacto, SMS, mapa, evento…) y `codigosDeAcceso.js`, los que le abren tu
  cuenta o tu celular a otro (vincular WhatsApp, Telegram o Discord, llaves de acceso, `microsoft.com/devicelogin`): dan rojo o amarillo también
  como enlace. En el historial solo quedan los QR que llevan a una web.
  Vista previa: cada resultado muestra lo que revisaste (`components/VistaPrevia.jsx`, prefijo `vpr-`): el mensaje en su burbuja, el correo sin enlaces que
  se puedan tocar (`iframe` con `sandbox`), las páginas del PDF (los números van al margen, `numerosAlMargen` en `vistaPdf.js`, para no tapar palabras), lo que trae el archivo o el código leído, con las partes raras
  marcadas y los mismos números que los motivos (`marcasVista.js`). De un enlace muestra una foto del sitio con los campos que piden datos
  marcados (`VistaSitio.jsx`, `useFotoDelSitio.js`) y una ficha con el dominio, la edad y lo que pide (`fichaSitio.js`). La foto sale sola en los
  enlaces y los QR, y con "Sacarle una foto" en lo demás; pide una cuenta: sin ella, `SinCuenta` de `VistaSitio.jsx` muestra solo la ficha y una línea para entrar. Si la página pide algo que no se veía, el color puede subir, nunca
  bajar (`resultadoConFoto`). Si el sitio no deja ver la página (un control de «no soy un robot», un 403 o un error, `comoAbrio` en
  `paginaTapada.js`), la ficha dice que no se sabe qué pide; si no dejó entrar ni al servidor ni a la foto y no es oficial ni popular, el
  verde pasa a gris. Un control falso que hace pegar una orden (Windows + R) da rojo. La saca `api/vista-previa.js` (ver Estructura).
  Sitios populares: `public/datos/populares.txt` tiene los primeros 50.000 dominios de Tranco (lista `POPULARES` en
  `src/lib/populares.js`, se rearma con `npm run populares`). `safelink-enriquecer` la lee del sitio publicado y devuelve
  `puesto_popular`; en el dominio mismo o con `www.`, sin plataformas, imitación de marca, APK ni redirección a otro dominio,
  las señales débiles dejan de sumar (las medias y fuertes siguen). La evaluación falla si la lista tapa algún phishing real.
  Listas externas: `safelink-listas` baja cada 6 horas la lista pública de OpenPhish (solo uso no comercial, ver
  `docs/Revision_legal_pendiente.md`), la filtra con `listas.js` (nunca un sitio de los 50.000 populares, una plataforma entera ni
  un acortador; sí la página de alguien dentro de una plataforma) y la carga en `amenazas` con origen `openphish` y `visto_en`.
  Lo que deja de aparecer por 3 días se borra, salvo que alguien lo haya reportado. La llama `pg_cron` con la clave
  `safelink_listas_clave` del Vault (migración `20261212120000_safelink_listas_externas.sql`); se publica con `verify_jwt` apagado.
  `plataformas.json` de la función es copia de `src/data/plataformas.json` (la prueba falla si difieren). Los dominios de listas
  externas no generan plantillas de PhishGuard. El motivo dice de qué lista sale.
  La lista guarda el sitio entero (`ingreso.trucho.com`), así que siempre se busca con `nombresParaBuscar` (`enlace.js`): el dominio y cada subdominio, sin el
  `www.`. Buscar solo el dominio dejaba afuera a casi uno de cada cuatro; `listasExternas.test.js` falla si algo que carga la lista no se encuentra.
  Tu propia red (`redPropia.js`): una dirección como `http://192.168.0.1`, `http://localhost:3000` o `http://router.local` da gris y dice que es algo de tu casa o de
  tu trabajo (`deTuRed`); en un documento no cuenta y nadie la puede denunciar para los demás. Si trae algo después de un `?`, un usuario, un programa o el número
  escrito disfrazado sigue en rojo, y también si un sitio te manda ahí (`analizarDestino`). En la extensión alcanza con un nombre solo (`http://intranet/`), porque la
  página ya está abierta (`analizar(url, { abierta: true })`).
  Un dominio que está en `amenazas` solo porque lo reportó alguien (`origen` `reporte`) no pinta de rojo un sitio oficial ni una plataforma
  entera, en la web y en la extensión (`amenazaCreible` en `analisis.js`).
- **Portada** (`/`, `pages/Landing.jsx`, `Portada.css`, prefijo `sgp-`): presenta a SafeGuard como marca madre y deja revisar algo ahí
  mismo. Menú: `components/Cabecera.jsx` (`Cabecera.css`, prefijo `cab-`), la misma que usa
  `Marco.jsx` en todas las demás páginas: Enfoque (`/#enfoque`), SafeLink, PhishGuard, Precios y Contacto al centro, el tema e
  Ingresar a la derecha; con sesión, en `Marco` muestra "Panel" y el menú de la cuenta (dentro del panel, en lugar de "Panel" va la barra de secciones), y en la portada "Mi panel". El pie de
  `Marco` (`.pie`) está en el mismo CSS y empieza con la cara de Faro y "Nunca te vamos a pedir claves ni códigos" (dentro del panel no
  aparece). Bloques: hero en dos columnas (a la izquierda el título, la caja "¿Qué te llegó?" funcionando (`CajaPublica`, que entra entera en la primera pantalla de una compu y de un celular común; en uno bajo, como el iPhone SE, se ve hasta «Revisar»), la nota de que es gratis, sin cuenta y no se guarda, el enlace "Cómo funciona SafeLink" → `/personas` y "Conocer PhishGuard" → `/empresas`; a la derecha una escena ilustrativa, sin funciones: un WhatsApp de un envío retenido bajo un haz de luz, con las tres trampas marcadas a mano y numeradas, el veredicto rojo y una tarjeta de PhishGuard, sobre una grilla de puntos, las barras del logo y el brillo azul y cian, y Faro
  abajo con su haz, que señala el mensaje y se alarma cuando sale el rojo), "Para quién es" (dos bloques con un dibujo cada uno: el chat de una familia con un mensaje reenviado que da rojo y una bandeja con la
  simulación de PhishGuard), "Te presentamos a Faro" (`components/ConoceAFaro.jsx`, prefijo `caf-`: el cielo de la hora con el mar de
  `Paisaje`, Faro sobre su roca y cinco preguntas de `lib/conoceAFaro.js` que contesta en un globo, con un gesto distinto cada una), "Nuestro enfoque"
  (`#enfoque`: tres pilares con íconos y la nota de cómo se decide el color, que ningún detector acierta siempre y qué datos se guardan), "Quiénes estamos" (nombres e historia en `lib/equipo.js`, con iniciales en lugar de fotos; sin nombres la sección no
  aparece) y el pie, que empieza con "Nunca te vamos a pedir claves ni códigos" al lado de la cara de Faro.
  Las estafas que circulan hoy (`CarruselEstafas`) están en `/personas`.
- **Páginas cortas** (desde el 29/12/2026): la portada, `/personas` y `/empresas` se acortaron porque repetían lo mismo. Cada cosa se cuenta una sola
  vez, y lo que le sirve solo a algunos va cerrado en `components/Desplegable.jsx` (prefijo `desp-`: un `details` que se abre al tocarlo, anda con el
  teclado y pausa sus videos al cerrarse). No llevan banda de cierre. En el celular no se ven los dibujos que repiten lo de arriba. Antes de sumar un
  bloque, fijarse si no va en lugar de otro.
- **Sistema de diseño** (`src/Marca.css`, se carga último en `main.jsx`; desde el 12/12/2026 reemplaza al tema "ejecutivo" y al beige):
  tokens de tipografía (Inter para el texto, Plus Jakarta Sans para títulos y cifras grandes con `--sg-titulos` y `.sg-cifra-grande`,
  `--sg-mano` para las notas marcadas (desde el 17/12/2026 es Plus Jakarta Sans en 600, derecha; ya no se usa Caveat), JetBrains Mono para datos (`--sg-mono`, sin pilas de letra sueltas), cifras con `tabular-nums`), espaciado (`--sg-esp-*`, `--sg-seccion` de 64 a
  128 px), contenedor de 1200 px, radios (`--sg-radio-sm` 8, `md` 12, `lg` 16, `xl` 24) y la paleta de cada tema, que alimenta las
  variables viejas (`--sg-bg`, `--sg-surface`, `--pe-*`, `--em-*`, `--c-*`, `--ct-*`). Oscuro: fondo `#071120`, secciones `#0B192E`,
  superficies `#10233F` (`#152D50` al pasar), divisores `rgb(56 189 248 / 12%)`, texto `#F1F5F9` y `#94A3B8` (notas `--sg-tinta-3`: `#8495AD`), primario `#2563EB`
  (`#3B82F6` al pasar), PhishGuard cian `#06B6D4` con letra oscura. Claro: fondo `#F8FAFC`, secciones `#F1F5F9`, superficies blancas
  con sombra suave y borde `#E2E8F0`, texto `#0F172A` y `#475569` (notas `#5E6E85`), primario `#1D4ED8`, PhishGuard `#0E7490` (el `#0891B2` no llega
  a AA con letra blanca). Semáforo `#10B981`, `#F59E0B`, `#EF4444` para puntos y rellenos; en textos del claro, `#047857`, `#B45309`
  y `#B91C1C`. Botones: `.sg-boton` (sólido), `.sg-boton-sec` (fondo tintado, sin borde), `.sg-boton-pg` (PhishGuard),
  `.sg-boton-chico` (filas y listas) y `.sg-enlace`; en las páginas públicas (`.sgp`, `.sg-landing`) son píldoras y dentro del
  panel (`.panel-lienzo`) tienen 12 px (`--sg-radio-boton`). `.sg-tarjeta` para el único nivel de elevación. Rótulos: `.sg-chip`
  (`-pg`, `-verde`, y `-amarillo`, `-rojo` y `-gris` para los estados de `ChipEstado`), sin mayúsculas espaciadas ni numeración 01–04. Íconos: Phosphor en duotono (`@phosphor-icons/react`, cada uno
  importado desde `dist/csr/`, que es lo que deja recortar sus variantes al compilar) en un círculo tintado con `components/IconoDuo.jsx` (`.sg-icono-duo`, tonos `pg`, `verde`,
  `amarillo` y `rojo`, tamaños `grande` y `chico`). `.sg-invertida` usa la paleta del otro tema para alternar bandas claras y oscuras. Áreas de PhishGuard: cada área
  tiene uno de cinco tonos (`.sg-tono-area-0` a `-4` y `.sg-avatar-area`), según su lugar en orden alfabético (`tonoDeArea` y
  `areasOrdenadas` en `lib/tonoArea.js`). La app Android (`AppShell.css`) usa la misma letra y, desde el 17/12/2026, la regla
  60/30/10 con sus propias variables: `--app-dominante` (60 %, el fondo: `#071120` oscuro, `#F1F5F9` claro), `--app-secundario`
  (30 %, una sola superficie para todas las tarjetas: `#10233F` y blanco; lo anidado dentro de una tarjeta vuelve al dominante) y
  `--app-acento` (10 %, el azul `#2563EB`/`#1D4ED8`, solo para la acción principal de cada pantalla, la pestaña activa y Faro).
  Las tarjetas no llevan tintes ni degradados propios; el rojo, el amarillo y el verde quedan para resultados y respuestas.
  Los dibujos son imágenes con sus propios colores y no cuentan para la regla: están en `components/Ilustraciones.jsx` (prefijo
  `ilu-`, SVG hechos a mano, sin emojis ni imágenes generadas; se animan solo sin movimiento reducido).
  Movimiento (`src/Movimiento.css`, `components/Revelar.jsx` y `lib/revelar.js`): en las páginas públicas (no en el panel, las privadas
  ni la app) cada bloque de `SELECTORES_REVELAR` aparece al llegar a la pantalla, subiendo y aclarándose de a 80 ms (como mucho 480 ms),
  y lo que se anima adentro espera a que aparezca; la prueba falla si una clase de la lista ya no existe. Los brillos de los hero derivan,
  el celular de `/personas` y la tarjeta de PhishGuard de la portada flotan,
  la cabecera toma sombra al bajar y los botones se hunden al tocarlos. Todo eso se apaga con movimiento reducido y al imprimir se ve todo.
  Nada sigue al cursor: el brillo que tenían las tarjetas de `/empresas` se sacó el 26/12/2026.
  Letra de 15 px como mínimo en textos de lectura, áreas táctiles de 48 px, sin mayúsculas espaciadas. Mientras la app carga
  el sitio se ve la pantalla de arranque de `index.html` (`.sg-arranque` dentro de `#root`, solo con `SafeGuardApp` en el user agent):
  el degradado cian, azul y añil con las barras del logo. En Android, `drawable/arranque.xml` (fondo de la ventana), la vista
  `arranque` de `activity_main.xml` (se oculta en `onPageFinished` o si falla la carga), `windowSplashScreen*` en Android 12 o más
  nuevo y los colores nativos nuevos de `res/values` llegan a los celulares con la 1.8.
- **Personas** (`/personas`, `pages/Personas.jsx`, `Personas.css`): la página de cómo usar SafeLink a fondo, en secciones abiertas
  a todo el ancho (`pe-seccion`, alternando fondo). Hero con los botones de la app y la extensión, un celular dibujado (`components/Celular.jsx`) con un resultado rojo y, al
  lado, "Probalo ahora, sin cuenta" (`#revisar`, `components/BuscadorPortada.jsx`): la misma `CajaPublica` y, si pegás un enlace, el color de la dirección al instante con la cara de Faro; "Revisar" abre `/revisar` con el resultado completo (`respuestaDelBuscador` en `lib/buscadorPortada.js` dice "Seguro" solo si es
  el sitio oficial de una marca, como el resultado completo; los demás verdes dicen "Sin señales de riesgo" o, si vio algo chico, "Sin señales
  fuertes" con el motivo, y un enlace envuelto por Google, Outlook o Facebook se revisa por el sitio al que lleva); qué significa cada color (tres paneles llenos de color y la nota del gris); las estafas que
  circulan hoy (`CarruselEstafas` con `lib/carruselEstafas.js`: cada ejemplo dibujado como un chat, un SMS, un correo o un enlace con las
  trampas marcadas a mano y numeradas, y el color que da el detector); debajo, en un `Desplegable`, el juego "¿Estafa o real?" (`components/JuegoEstafaOReal.jsx`,
  prefijo `eor-`, con Faro de anfitrión que duda al preguntar y se alegra o se preocupa según tu respuesta (`animoDeRespuesta`), con los 13 mensajes de `lib/estafaOReal.js`: el mensaje dibujado como correo, WhatsApp o SMS con `dibujoDelMensaje`, dos
  botones grandes y, al responder, las pistas marcadas a mano y numeradas, la lección, lo que daría SafeLink con el enlace
  (`safelinkDelMensaje`), la racha y los aciertos; en la web no manda nada, lo visto y la racha quedan en `localStorage`, y lo dice la
  sección 4 de Privacidad); el recorrido de la app (`PantallasApp` con `conBoton={false}`); la
  extensión en un navegador dibujado con los círculos en los resultados de búsqueda (`#instalar`), con los seis pasos y el video en un `Desplegable` que
  se abre solo al tocar "Descargar la extensión"; Faro en una conversación de ejemplo y cuidar a un familiar con el aviso entre dos celulares (banda
  invertida), con el botón para crear la cuenta. Los dibujos están en `components/DibujosPersonas.jsx` (prefijo `dp-`) con sus datos en `lib/dibujosPersonas.js`, que usa el
  detector de verdad. El botón de la app baja el archivo que dice
  `public/app/version.json` (`useApk`, `lib/apk.js`), así que no hay que tocar la página al publicar una versión.
- **Empresas** (`/empresas`, `pages/Empresas.jsx`, `Empresas.css`): secciones abiertas a todo el ancho (`em-seccion`), con botones
  `sg-boton-pg`. Los dibujos están en `components/DibujosEmpresas.jsx` (prefijo `de-`) y sus datos ficticios en `lib/ejemploPhishguard.js`,
  que copia el correo, las lecciones y las plantillas de las migraciones y usa las etiquetas, áreas y
  recomendaciones de `analisisEquipo.js` (la prueba falla si dejan de coincidir). Hero con la historia de una campaña superpuesta (el correo
  trampa de Banco Aurora con el clic, la explicación y el tablero atrás, numerados del 1 al 4 con la leyenda a mano); "Una campaña, cuatro
  pasos" (`pasosCampana.js`) con una mini pantalla por paso (armar, bandeja, registro y explicación) unidas por una línea (en el celular, sin las pantallas) y, en un `Desplegable`, el video "Mirá cómo
  se usa el panel" dentro de una notebook (`components/VideoPhishGuard.jsx` con `notebook`,
  `public/capturas/phishguard-{claro,oscuro}.mp4`, capítulos en `lib/videoPhishguard.js` y segundos en `data/videoPhishguard.json`;
  se graba con `npm run video:phishguard`, ver `scripts/video-phishguard/README.md`, con datos inventados y sin tocar la base;
  si cambian esas pantallas del panel hay que volver a grabarlo); "Qué tenés en el panel" en banda invertida (el tablero y el informe dibujados y, en
  texto, el aviso, la planilla, los mensajes listos y el soporte); la banda de colegios e institutos con las dos plantillas
  de colegio; los precios con `components/CalculadoraPrecio.jsx` (precio grande en vivo, los tramos como
  escalones y un deslizador cuyos cuartos son los tramos, hasta 2.000 personas, `lib/deslizadorPrecio.js`; el campo acepta hasta 10.000 y el
  botón «Pedí un piloto gratis» lleva a `/piloto?personas=…`; quien ya tiene un piloto o un plan tiene abajo el enlace a `/adquirir`); preguntas frecuentes, con "Pedí un piloto gratis" y "Escribinos" al lado. El soporte de los planes de hasta 100 personas es solo por correo (respuesta en 2 días hábiles y una guía escrita); desde 101 personas suma WhatsApp y la primera campaña juntos. Sale de `docs/Costos_y_equilibrio_PhishGuard.xlsx`: si cambia, revisar el texto de soporte y la pregunta "¿Cómo es el soporte?". Si cambian los precios o las
  reglas del plan, revisar también los textos de esta página.
- **Ingresar** (`/ingresar`, `pages/Ingresar.jsx`, `Ingresar.css`): a la izquierda qué da la cuenta en SafeLink y PhishGuard con una
  escena (`components/EscenaIngresar.jsx`, prefijo `ei-`): un celular con lo último revisado en SafeLink (los colores salen del detector,
  `lib/escenaIngresar.js`) y la tarjeta del tablero de PhishGuard (`TarjetaTablero` de `DibujosEmpresas.jsx`) sobre un haz de luz (se
  oculta en el celular); a la derecha la tarjeta con Google, las pestañas y el formulario.
- **Pedir un piloto** (`/piloto`, `pages/Piloto.jsx`, `Piloto.css`, prefijo `pil-`): el formulario para pedirlo, los cuatro pasos que siguen, un calendario
  de 60 días con dos simulaciones y sus refuerzos (`lib/calendarioPiloto.js`) y qué pasa cuando termina. Los datos se revisan con `lib/pedidoPiloto.js`,
  que tiene que ser igual a `pedido.js` de la función `phishguard-pedir-piloto` (la prueba falla si difieren). La función no guarda nada: le manda un correo
  al equipo con el pedido y la línea lista para habilitarlo, y si no sale, la página ofrece mandarlo por correo o WhatsApp ya escrito
  (`lib/pedirPiloto.js`). A quien ya está en una organización le muestra que ya lo tiene.
- **Pagar un mes** (`/adquirir`, `pages/Adquirir.jsx`, `Adquirir.css`, prefijo `adq-`): solo para quien ya tiene un piloto o un plan. Tres pasos numerados unidos por
  una línea (cuántas personas con `ElegirCantidad` de `CalculadoraPrecio.jsx`, los datos de la empresa con `FormEmpresa`, y pagar, con la casilla que acepta
  los términos) y al lado un resumen fijo con el total en pesos, hasta cuándo queda el plan con ese pago (`phishguard_ver_pago`), el detalle del precio
  (`detalleDelPrecio` en `deslizadorPrecio.js`) y el sello de Mercado Pago; en el celular el resumen va arriba. El botón dice el monto ("Pagar $ … con
  Mercado Pago"). Sin sesión dice "Entrá para pagar"; sin organización, "Primero probalo gratis"; y a quien no administra, "Paga quien administra".
- **Contacto** (`/contacto`, `pages/Contacto.jsx`, `Contacto.css`): hero con las tarjetas de correo y WhatsApp al lado, tres motivos con el mensaje
  ya escrito y el aviso de que nunca se piden claves, en una franja roja. El correo y el número salen de `CONTACTO` en `lib/contacto.js`: se
  cambian solo ahí. El correo es saafeguardd@gmail.com y `whatsapp` es la lista de los tres números del equipo (el primero es el de los botones de cada motivo); con la lista vacía la página no muestra nada de WhatsApp (`hayWhatsapp`).
- **Guía de PhishGuard** (`/guia`, `pages/Guia.jsx`, usa `Legal.css` y `components/Legal.jsx`): la guía escrita que promete el soporte
  por correo, paso a paso desde pedir el piloto hasta pagar otro mes. El texto está en `lib/guiaPhishguard.js`; la prueba falla si un botón que
  nombra (`botones`) ya no existe en las pantallas o si el soporte que promete deja de coincidir con Empresas. Si cambian esas pantallas,
  actualizar la guía. Enlazada desde las preguntas de `/empresas` y el pie. Los puntos de "En corto" llevan su ícono en `Guia.jsx`
  (`EnCorto` necesita `{ icono, texto }`).
- **Términos** (`/terminos`, `pages/Terminos.jsx`, `Legal.css`): franja con la descarga del convenio
  (`public/convenio-piloto-safeguard.pdf`), índice fijo al costado, "En corto" con un ícono grande en duotono por cada punto (`EnCorto`
  recibe `{ icono, texto }`) y las secciones numeradas, separadas por una línea y sin caja.
  **Privacidad** (`/privacidad`, `pages/Privacidad.jsx`) usa el mismo diseño, con "En corto" armado solo con lo que dice
  el texto. Las dos comparten `Legal.css` (prefijo `lg-`) y `components/Legal.jsx` (`Seccion`, `Indice`, `EnCorto`, `Marca`).
  La sección 7 de Privacidad dice dónde están los datos (Supabase en us-west-2, Vercel, Firebase, Mercado Pago), cómo
  ejercer los derechos y la leyenda de la AAIP. Cambiar el diseño no cambia el texto legal; si cambia lo que hace el código con los datos, hay que actualizar Privacidad.

## Estructura del repo

- `frontend/` — la aplicación: React 19, Vite 8, react-router 8, supabase-js. JavaScript/JSX, un CSS por página.
  - `src/pages/` pantallas, `src/components/` piezas comunes, `src/lib/` lógica y pruebas, `src/data/` marcas y plataformas.
  - Carga (desde el 22/12/2026): cada página se baja recién al abrirla (`alAbrir` en `src/App.jsx`, con `lazy`). En la carga inicial van
    `main.jsx`, los marcos de la web (`PanelShell`, `Layout`, `PhishGuardAcceso`, `RutaPrivada`), `MetaPagina`, `Revelar` e `InstalarApp`;
    el marco de la app (`AppShell`) se baja aparte y, en la app, junto con la primera página (`PAGINAS_DE_LA_APP` y `paginaPara` en
    `lib/precarga.js`). Mientras baja, la app muestra la misma pantalla de arranque (`components/CargandoPagina.jsx`, que sigue el latido del
    logo sin saltar) y la web no muestra nada. Si después de una publicación nueva falta el archivo de una página, `conRecarga`
    (`lib/cargaDiferida.js`) recarga una vez y, si vuelve a fallar dentro de 15 segundos, se ve `components/ErrorDeCarga.jsx` con Faro sin
    luz y "Probar de nuevo". El CSS no se separa: `src/estilos.js` importa todas las hojas antes de `App`, en el orden de siempre, para que
    `TemaOscuro.css`, `Noche.css`, `Diseno.css`, `Marca.css` y `Movimiento.css` sigan pisando a las de cada página. Lo arma
    `npm run estilos` (`lib/ordenEstilos.js`) y la prueba falla si quedó atrasado. Lo que usan solo las rutas va en archivos livianos
    (`lib/redirecciones.js`, `components/Paisaje.jsx`) para no traer el detector a la carga inicial. Una página nueva se suma con
    `alAbrir`; si trae CSS, hay que correr `npm run estilos`. La portada baja 568 KB de JavaScript (170 KB comprimidos) en vez de 1.558 KB (486 KB comprimidos): nada de la portada importa el detector, que se baja al tocar la caja (la prueba `portadaLiviana.test.js` falla si eso cambia).
  - Íconos (desde el 22/12/2026): cada ícono de Phosphor trae seis variantes (`bold`, `duotone`, `fill`, `light`, `regular` y `thin`) y la
    app dibuja una o dos. Al compilar, `soloVariantesUsadas` (en `vite.config.js`) deja en cada uno solo las que se dibujan:
    `lib/variantesIconos.js` sigue cada ícono desde que se importa (etiquetas, props, listas, objetos, funciones que lo devuelven y lo que se
    exporta) hasta la etiqueta que lo dibuja y lee su `weight` (sin `weight` es `regular`). Si en algún punto no puede seguirlo, a ese ícono
    le deja todas las variantes que aparecen escritas en el código, y a todos si la app usa `cloneElement`, `Children`, `isValidElement` o
    `createElement` de React (no sigue un ícono ya dibujado que se vuelve a armar leyendo su `.type`). Mira solo los archivos que usa la
    app desde `src/main.jsx`; si un ícono se importa de otra forma que `@phosphor-icons/react/dist/csr/<Nombre>` no recorta nada, y con
    `npm run dev` tampoco. La variante se escribe en el código: no puede salir de datos que se bajan. La prueba falla si el análisis deja de
    seguir los íconos de la app o si el recorte cambia alguna variante que queda. Saca 225 KB del JavaScript: el panel de SafeLink baja
    1.322 KB en vez de 1.417 KB.
  - Rutas en `src/App.jsx`: `/revisar` y `/revisar/qr` sin cuenta y `/panel/*` con cuenta en la web; `/safelink`, `/phishguard/*` y `/perfil` solo dentro de la app Android (`esAppNativa`). En la app `/safelink` y `/safelink/qr` tampoco piden cuenta.
    Una dirección que no existe muestra en la web `pages/NoEncontrada.jsx` (un 404 con Faro sin luz, sin indexar: `existeRuta` en
    `metaPaginas.js`); en la app vuelve al inicio.
    En la app, `/safelink/enlaces`, `/whatsapp`, `/correo` y `/pdf` llevan a `/safelink` (con `?url=` pasa a revisarse solo, `destinoSafeLink`);
    `/safelink/qr` sigue siendo el lector (`pages/PanelQr.jsx`): con la cámara apagada muestra una escena dibujada (`DibujoEscanear`: un
    parquímetro con una calcomanía de QR y el celular que la lee) y tres pasos con íconos (en la web, tres consejos). La cámara
    (`components/VisorQr.jsx`, prefijo `vqr-`, `lib/useEscaner.js`) marca el código cuando lo encuentra, tiene linterna, acercamiento y foco al tocar, y se abre sola en la
    app si ya le diste permiso; al leer, la imagen queda congelada. Un QR web va a `PantallaResultado` con su recorte; lo demás se dibuja según el
    tipo (`CodigoQr.jsx` y `DibujoDelCodigo.jsx`, prefijos `cqr-` y `dqr-`). Si hay varios códigos, se elige cuál. La pantalla de revisar de la app tiene "Pegar lo
    que copiaste" con un dibujo (`DibujoRevisar`), los tipos que reconoce la caja como chips (se marca el que detecta) y, con cuenta, la
    actividad en un anillo de tres colores (`tramosDelAnillo`, `titularActividad`). En la app, el resultado ocupa la pantalla con el color del semáforo (`PantallaResultado` en
    `pages/SafeLink.jsx`, `SafeLink.css`): el símbolo, el sello, la frase grande de `fraseDeNivel`, qué se revisó y el motivo principal
    (`avisoDelResultado` en `lib/safelinkApp.js`), y al deslizar, el detalle de `Resultado`, con una barra fija para Faro y "Revisar otra cosa".
    En la web, al entrar por primera vez en la sesión se ve la bienvenida a pantalla completa (`components/Bienvenida.jsx`): el saludo
    grande ("Buen día, [nombre]") sobre un cielo según la hora (`momentoDelDia` en `lib/saludo.js`: sol de 5 a 11, atardecer de 12 a 19 y
    noche con luna y estrellas) con el mar y Faro sobre una roca; a quien administra le muestra dos tarjetas, SafeLink y PhishGuard, con un
    dato real de cada una (`cifraSafeLink` y `cifraPhishGuard` en `lib/elegirApp.js`), y a los demás sus revisiones y "Continuar" (en la
    app, siempre "Continuar", y sale solo si la abrís en el inicio: si compartiste algo, tocaste un aviso o volvés a donde estabas, no tapa lo que
    ibas a ver, `lib/bienvenida.js`).
    `/panel` abre según el rol (`fasePanel` en `lib/fasePanel.js`): quien administra entra directo a PhishGuard
    y quien no, directo a SafeLink a pantalla completa, con un enlace chico abajo a `/empresas` ("¿Sos de sistemas en tu
    empresa?"). Quien administra vuelve a la pantalla partida de `components/ElegirApp.jsx` con "Inicio del panel" del menú de la cuenta o, desde
    las páginas públicas, con el botón "Panel" de arriba (llegan con `state.elegir`, `fasePedida`), aunque ya esté dentro del panel; no hay botón "Elegir otra aplicación": a todo el
    ancho, con un brillo azul (SafeLink) y cian (PhishGuard) con los colores de `Marca.css`, un dato real de cada una (`lib/elegirApp.js`) y un
    dibujo de cada producto (el celular con un resultado rojo y el correo trampa con el tablero, `CorreoYTablero`); el lado que señalás o
    enfocás se agranda y todo el lado es el botón. PhishGuard abre `components/PhishGuardWeb.jsx`: franja con el nombre de la organización, la frase de la última
    campaña, el anillo grande con el % que tocó el enlace contra la anterior, que se llena al entrar, "Para hacer hoy" (lista con casillas grandes, lo urgente
    primero con el rótulo "Urgente" y cada pendiente con su botón; hasta tres de `pendientesPhishguard`: el piloto o el plan que está por terminar o terminó, cargar el equipo, la primera
    campaña, quienes cayeron y no terminaron la explicación, un mes sin simulaciones y los lugares del plan), los cuatro pasos del plan, la última campaña con
    el mismo embudo del tablero, y las áreas para reforzar en colores de calor (`lib/resumenPhishguard.js`, con los datos de `phishguard_tablero`). Tu empresa, Campañas, Tablero e Informe
    usan `components/CabeceraPhishGuard.jsx` (franja de PhishGuard con un degradado azul y cian; dentro de la app, la cabecera de siempre) y sus
    estilos de tarjetas, tablas, campos y botones; al imprimir, el informe se ve sobre blanco, sin la franja de color ni los botones, y desde la app tampoco lleva sus barras.
    Tablero e Informe usan `components/AnalisisEquipo.jsx` y `lib/analisisEquipo.js`: la última campaña en grande (`Protagonista`: el %
    que cuenta hasta su valor con `components/CifraQueCuenta.jsx` y `lib/contar.js`, salvo con movimiento reducido, la tendencia, cuatro cifras
    chicas y el embudo de `embudoCampana`: lo recibieron, tocaron el enlace, cargaron datos y terminaron la explicación), "Qué hacer ahora" en
    tarjetas con ícono y su botón (recomendaciones armadas con los datos; el refuerzo abre Campañas con `state.area`), evolución por
    campaña (el gráfico dibuja las últimas `PUNTOS_DEL_GRAFICO`, 8; la portada y las cuentas del informe usan todas), "Por área" como mapa de calor (`mapaDeCalor`: el % que tocó el enlace en cada área en las últimas cuatro campañas y,
    en la última columna, según el último resultado de cada persona, con los niveles de `NIVELES_CALOR` y el rótulo "Reforzar") y la tabla
    por persona con filtros y búsqueda (el informe, sin filtros). Cómo le fue a cada persona sale de una sola cuenta, `resumirEquipo` en
    `lib/tableroEquipo.js`, que usan el tablero, el informe, los pendientes, las áreas y las recomendaciones: `resultado` es el de la última
    campaña que recibió (`cayo`, `mejoro` si había caído antes y esa vez no, `nocayo` o `sin`), `veces` y `recibio` guardan el historial y
    `falta` dice si no terminó la explicación de la última vez que cayó. Una campaña con menos de `DIAS_PARA_CERRAR` (3) días solo cuenta para quien
    ya tocó el enlace o reconoció el engaño, y no se compara con la anterior (`recienSalio`). Las campañas también cuentan a quien ya no está en
    el equipo, así que debajo de la tabla sale una nota (`notaDeQuienesNoEstan`). El pendiente "no terminó la explicación" abre el tablero con ese filtro
    (`state.filtro`); la prueba falla si el pendiente y el filtro no cuentan a las mismas personas.
    El informe empieza con una portada (`PortadaInforme` en `pages/PanelInforme.jsx`, `pages/Informe.css`, textos de `lib/informe.js`): la
    organización, el período, cuántas campañas, el % de la última y dos cifras. Al imprimir ocupa sola la primera hoja, vertical u horizontal, también con un nombre de
    120 letras (`letraDelNombre` achica los largos). Safari toma `vw`, `vh` y `@media` de la ventana y no de la hoja: por eso ahí la portada lleva medidas fijas y saca el
    alto de la hoja de una cadena de `height: 100%` que empieza en `html`. Para saber si la hoja es ancha se hacen cuentas con `100%` dentro de `clamp()` (`auto-fit` en la
    tarjeta de la última campaña) y no con `@container`, que Firefox dibuja mal al imprimir.
    Al imprimir nada queda solo en una hoja: cada tabla va dentro de `.inf-larga`, que guarda 82 mm para que el título pase de hoja con sus dos primeras
    filas, y la última fila guarda el lugar de lo que va después de la tabla (`--inf-lugar`: los colores y la nota de "Por área", la nota de quienes ya no están y la
    frase final, `.informe-cierre`, que tiene que ir justo después de la última tabla); si alguno de esos textos se alarga, hay que agrandar ese lugar. Se guarda lugar
    porque Firefox y Safari no hacen caso de `break-after: avoid`. La tarjeta se cierra en cada hoja (`box-decoration-break: clone`): sin eso, Firefox puede dejar una
    hoja vacía. En lo que puede seguir en otra hoja no va una grilla ni una caja con barra de desplazamiento, porque Firefox y Safari las cortan mal. Safari además no
    cierra las tarjetas y parte las filas entre dos hojas: solo ahí
    (`@supports (hanging-punctuation: first)`, que los demás no entienden) el recuadro lo dibujan el título, cada fila y la nota, cada uno con su borde, y cada fila se
    imprime como un bloque entero, con el ancho de las columnas escrito en `Informe.css`; si una tabla suma o pierde una columna, hay que revisar esos anchos. "Por área"
    con pocas áreas entra siempre en una hoja, así que ahí las filas llevan línea recién desde seis.
    Campañas (`lib/armarCampana.js`, `pages/Campanas.css`) tiene dos pestañas: "Nueva campaña" y "Tus campañas". La nueva se arma de a
    un paso por pantalla (`PASOS_CAMPANA`): canal (tarjetas dibujadas), mensaje (tarjetas con vista previa, filtros por categoría arriba con `categoriasDePlantillas` y `filtrarPorCategoria`, y Cebo abajo), a quiénes (por área, al azar o de a
    una) y revisar y crear (resumen con "Cambiar" y el nombre opcional). Al lado de cada paso, "Así le llega" (`components/AsiLeLlega.jsx`, prefijo `all-`,
    `lib/asiLeLlega.js`) muestra el mensaje como le llega a cada persona, en un celular (WhatsApp o SMS) o una bandeja (correo), y a quiénes
    va, y cambia mientras elegís; si se llega con `state.area` (el refuerzo del tablero o del inicio), esa área ya viene elegida. Arriba, la guía de pasos (círculos numerados unidos por una línea) solo deja saltar hasta el
    primero que falta (`puedeIrAlPaso`). Las plantillas que guarda Cebo llevan `organizacion_id`: solo las ve y las usa esa organización y solo las guarda quien administra; las comunes y las de dominios reportados quedan con `null` (migración `20261214120000_plantillas_de_la_organizacion.sql`, que también hace que el refuerzo no tome plantillas ajenas). Si te vas a otra sección con una campaña a medio armar, al volver sigue como estaba (`lib/borradorCampana.js`, en memoria: se olvida al crearla o al recargar). Solo el botón "Crear campaña" crea; Enter en un paso pasa al siguiente. Con el plan terminado, "Nueva campaña" muestra la pausa y el botón para pagar (`pausaDelPlan`). Tu empresa (`pages/Empresa.css`) muestra hasta cuándo dura el plan (`estadoDelPlan` y `accionDelPlan`) y el plan como
    lugares (`lib/lugaresPlan.js`: un punto por persona, o por grupo si el límite del plan pasa de 120, lleno si está ocupado y el margen del 10 % punteado), los
    datos de la empresa como resumen con "Editar" (muestra solo lo guardado y avisa si quedó algo sin guardar), "Sumar personas" con pestañas (la planilla de Excel o CSV se
    suelta en una zona grande) y la lista con búsqueda, avatares y el tono de cada área; aprobar o rechazar varias juntas toca solo a las que se ven
    (`lib/aprobarPersonas.js`). SafeLink abre
    directo el diseño propio de compu (`components/SafeLinkWeb.jsx`, también con `?app=safelink` o `?url=`), que es el mismo de `/revisar` (`pages/Revisar.jsx`): una franja a todo
    el ancho con brillo azul, "¿Qué te llegó?" y una barra tipo buscador (Enter revisa, Shift+Enter agrega una línea, se puede
    soltar cualquier archivo; vacía y sin foco escribe sola ejemplos de lo que te puede llegar, `lib/ejemplosEscritos.js`, salvo con movimiento
    reducido) con Pegar lo copiado, Subir un archivo y Foto de un QR dentro de la misma caja; abajo, sin cuenta, cuatro ejemplos para probar con un toque
    (`EJEMPLOS_PARA_PROBAR` en `lib/carruselEstafas.js`) y qué suma tener una, y con cuenta, lo último que revisaste
    como tabla (resultado, qué, tipo y cuándo) y tu actividad en un anillo de tres colores con el total y "Frenaste N engaños"
    (`tramosDelAnillo`, `titularActividad`). El resultado usa `Resultado` con `variante="web"` (`ResultadoWeb.css`, prefijo `vweb-`):
    a todo el ancho, un campo del color con el veredicto y qué hacer, y al lado la dirección con las partes sospechosas marcadas y
    numeradas (`pistasDominio.js`), los motivos con los mismos números y Faro una sola vez. El panel se navega con la barra de secciones que va
    pegada debajo de la cabecera (`components/MenuPanel.jsx`, prefijo `mp-`, `lib/menuPanel.js`, desde el 29/12/2026): PhishGuard (Resumen, Campañas, Tablero, Informe y Tu
    empresa), solo para quien administra, y SafeLink (Revisar, Leer un QR e Historial). Sale con cualquier sesión, también en `/revisar`; sin cuenta no está, y en la app tampoco,
    que tiene la suya abajo. Marca dónde estás; si no entra, se desliza de costado con la sección actual al medio. En pantallas de hasta 900 px, o bajas, al deslizar queda solo la
    barra. El alto de la cabecera está en `--cab-alto`, y lo que tapa al bajar, en `--cab-fijo` (`MenuPanel.css`): lo que se pega o se acomoda debajo usa esas variables y no un
    número. Por eso las pantallas no llevan "Volver" (sí el lector de QR sin cuenta) y `/panel` lleva en la dirección qué se abrió (`?app=`). Tocar de nuevo una sección de
    SafeLink la empieza de cero (`empiezaDeNuevo`). El Perfil sigue en el menú de la cuenta (con Inicio del panel e Historial de SafeLink). `/panel/historial` tiene la franja azul con contadores por color que filtran, búsqueda, lo
    revisado agrupado por día como línea de tiempo (el ícono del tipo sobre una línea vertical, el motivo corto, revisar de nuevo y borrar), de a 200 con
    "Ver más antiguas", y tus reportes (`MisReportes`, `lib/reportesPropios.js`: lo que mandaste con "Reportar", que está en `safelink_errores`, y lo que haya en `safelink_reportes`). La lógica de revisar es la misma que la app (`revisarSafeLink.js`, `revisados.js`). `/panel/enlaces`, `/whatsapp`, `/pdf` y `/correo` llevan a `/revisar` y conservan `?url=`
    (`destinoRevisar`), que solo completa la caja, y `/panel/qr` lleva a `/revisar/qr`; ninguna pide la cuenta.
  - `eval/` — set de URLs etiquetadas que mide el detector. El build falla si no pasa los umbrales (`eval/umbrales.json`).
    Aparte se mide una muestra fija de 1000 sitios de phishing real (`eval/datos/phishing-database-2026-11-29-1000.txt`,
    de Phishing.Database, uno por dominio) con su propio umbral `deteccionRealMin` (hoy 41,9 % en amarillo o rojo).
    Si se cambia la muestra, hay que actualizar `PHISHING_REAL` en `casos.js`.
    También mide 970 mensajes (`eval/datos/mensajes.json`; los de `fuente` `parecido` son mensajes comunes escritos para hacer fallar las reglas) y 64 correos completos (`eval/datos/correos.json`): cuántas estafas avisa,
    cuántos mensajes comunes marca por error y si dice bien qué te piden. Las reglas se ajustaron con esos textos, así que esas cifras sirven
    para no volver atrás. Lo que acierta con textos nuevos está en `eval/datos/primeras_pasadas.json` (la primera vez que leyó cada
    grupo, sin ajustar nada): avisa 158 de 235 estafas y marca por error 11 de 329 mensajes comunes. Un grupo nuevo se mide una vez,
    se anota ahí y recién después se usa para ajustar.
- `api/` — función de Vercel (Node 22, con su propio `package.json`) que saca la foto del sitio: `vista-previa.js` recibe `POST {url}` con la
  sesión, y `_lib/navegador.js` abre un Chromium (`puppeteer-core` y `@sparticuz/chromium`) que solo sale a internet por
  `_lib/salida.js`, un intermediario que no deja llegar a redes internas. No guarda nada: devuelve la imagen, qué campos pide la página y dónde están.
  Tope con `safelink_vista_previa_pasar`: 20 cada 10 minutos y 60 por día por cuenta, y 150 por día en total, para no pasar las 4 horas de
  procesador por mes del plan gratuito de Vercel (si se pasa, Vercel puede pausar el sitio); con otro plan, se sube el total ahí y en
  `_lib/permiso.js`. Sin la migración, cuenta en memoria. Usa
  `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` de Vercel. `vercel.json` le da 30 segundos y suma el Chromium empaquetado. `navegador.js` completa `AWS_LAMBDA_JS_RUNTIME`
  antes de importarlo, porque sin eso Chromium no encuentra sus librerías en Node 22 (`libnspr4.so`). Con `npm run dev` no
  existe: la vista previa muestra solo la ficha.
- `supabase/` — `migrations/` (SQL) y `functions/` (edge functions en TypeScript/Deno).
- Inicio de la app (`src/pages/Inicio.jsx`) no revisa nada: lo compartido desde WhatsApp y el enlace copiado se mandan a SafeLink. Lo
  compartido llega en `/#compartido=…` desde la 1.9, así no viaja al servidor, y en `/?compartido=…` en las anteriores (`lib/compartido.js`); se deja
  en memoria (`dejarParaRevisar`) y no queda en la dirección. Arriba de todo, el saludo sobre el cielo de la hora con el mar y Faro (`components/Paisaje.jsx`) y el
  globo "¿Te llegó algo raro?"; debajo, dos atajos grandes dibujados: "Revisar un mensaje o enlace" (`DibujoRevisar`) y "Leer un código QR"
  (`DibujoQr`). La barra de abajo dice Inicio, Revisar, Leer QR, Empresas (PhishGuard para quien administra) y Perfil
  (`destinosDe` en `AppShell.jsx`). Muestra solo lo de hoy: "Ojo hoy", la estafa del momento (`estafasSemana.js` o `consejoDelDia.js`)
  dibujada como el mensaje, el SMS, el correo o el cartel con las trampas marcadas a mano y numeradas (`lib/ojoHoy.js` con `marcasDeEjemplo`
  del carrusel; las marcas de los consejos están en `consejoDelDia.js`), "¿Te pasó algo?" con un salvavidas (`mePaso.js`), ¿Estafa o real?
  con el mensaje dibujado (`dibujoDelMensaje`), las pistas marcadas al responder y los botones "Es una estafa" y "Es real" (guarda cada
  respuesta con `registrarRespuesta` de `entrenamiento.js`; el mismo juego está en `/personas`, sin mandar nada), las lecciones
  (`lecciones.js`) como lista con una miniatura dibujada de cada una (`MiniaturaLeccion`) y la barra de avance, tu equipo con un anillo
  del % que cayó y las novedades de
  `src/data/novedades.json` (para avisar mantenimientos o funciones nuevas, se agrega ahí). La lista "Tu cuenta, más
  segura" (`listaSeguridad.js`) está en el Perfil (`components/CuidadosCuenta.jsx`, prefijo `prog-`).
- PhishGuard en la app (`src/pages/PhishGuard.jsx`, `PhishGuard.css`): para quien administra, la última campaña con un anillo del %
  que tocó el enlace (con `CifraQueCuenta`), la tendencia contra la anterior (`Tendencia`) y el embudo (`Embudo` de `AnalisisEquipo.jsx`);
  "Para reforzar" con las iniciales en el tono de cada área (`tonoDeArea` con las áreas de las campañas leídas) y si cargó datos o solo
  tocó el enlace; sin campañas, un sobre con un anzuelo (`DibujoAnzuelo`). Quien no administra ve cómo pedir un piloto (`PhishGuardPago`).
- Notificaciones (app 1.3 o más nueva): Firebase Cloud Messaging, proyecto `safeguard-3b268`
  (`android/app/google-services.json`). La web pide activarlas con `safeguard://notificaciones?anuncios=1&estafas=1&phishguard=1`
  (`src/lib/avisos.js`, `useAvisos.js`); la app se anota a los temas `anuncios` y `estafas` y devuelve el token con el evento
  `sg-push`. Con sesión, el token se guarda con `push_registrar` en `push_dispositivos` y `phishguard-avisar-caida` avisa al
  celular de quien administra. Los mantenimientos se mandan con la tarea `.github/workflows/avisar.yml` (a mano: título, texto, tema y pantalla) o desde la consola de Firebase al tema `anuncios`; las estafas
  de la semana, con `.github/workflows/avisar-estafas.yml` cuando cambia la fecha de `EDICION`. Las dos cosas necesitan
  el secreto `FCM_SERVICE_ACCOUNT` (cuenta de servicio de Firebase) en Supabase y en GitHub.
- Actualizar la app: `public/app/version.json` dice cuál es la última (`version` = número de `SafeGuardApp/N` del user agent,
  `nombre`, `archivo` y `novedades`) y el APK va en `public/app/`. Si la app instalada tiene un número menor, Inicio y Perfil
  muestran "Actualizar", que baja el APK con el gestor de descargas de Android (`actualizarApp.js`, `useActualizacion.js`).
  Para publicar una versión: subir `versionCode`/`versionName` en `android/app/build.gradle.kts` y el número de
  `SafeGuardApp/N` en `MainActivity`, compilar, copiar el APK a `public/app/` y actualizar `version.json`.
  `firmaDesde` en `version.json` (hoy 4) hace que solo a quien tiene una versión anterior a la firma propia se le pida
  desinstalar (`hayQueDesinstalar`). La última publicada es la 1.10 (`versionCode` 12, `SafeGuardApp/11`,
  `safeguard-1.10.apk`, desde el 29/12/2026), que abre el ingreso con Google en el navegador, con la dirección a la vista; cómo funciona está más abajo, en `android/`, igual que
  lo que trajo la 1.9. La 1.9.1 arregló que la página quedara trabada al cancelar una impresión.
  La 1.8 sumó la pantalla de arranque nueva y la 1.7 dejó la sesión y los datos fuera de la copia de seguridad de Android. Al publicar una versión se cambian `version.json`, `APK_POR_DEFECTO` (`lib/apk.js`), la huella SHA-256 del APK en `src/data/apkPropios.json`, `NOMBRES` de
  `actualizarApp.js` y el `SafeGuardApp/N` de `scripts/recorrido/grabar.js`.
  Firma: desde la 1.4 todas las versiones se firman con la clave de publicación propia (alias `safeguard`, huella SHA-256
  `26:BE:D1:08:…:44:B0:63`). La clave no está en el repo: está en los secretos de GitHub `SG_FIRMA_BASE64` (el `.jks` en
  base64) y `SG_FIRMA_CLAVE`, y la guarda el equipo. `.github/workflows/android-apk.yml` compila el APK firmado
  (`assembleRelease`) al cambiar `android/` o a mano, y lo deja como artefacto. Para compilar en una compu: variables
  `SG_FIRMA_ARCHIVO` (ruta al `.jks`) y `SG_FIRMA_CLAVE`. Sin la clave, el APK de publicación sale sin firmar. Si se pierde,
  las apps instaladas no se pueden actualizar sin desinstalar.
- Perfil de la app (`src/pages/PerfilApp.jsx`): tarjeta de la cuenta, la lista "Tu cuenta, más segura" plegada, lo revisado por color
  como un semáforo y el menú agrupado con íconos de Phosphor en duotono (Seguridad y avisos, Tu actividad, La app, Ayuda y
  cuenta) con subpantallas `/perfil/:seccion` (seguridad, avisos, familia, reportes, apariencia, datos, version, ayuda, cuenta; familia
  empieza con el dibujo de los dos celulares y el aviso, `DibujoFamilia`);
  las de configuración reusan `PanelPerfil` con `seccion`. En la web, `/panel/perfil` usa su propio diseño en `PanelPerfil` (`CabeceraPerfilWeb`,
  `pages/PerfilWeb.css`): franja con foto, nombre, correo y chips (rol y forma de entrar) y, al lado, lo revisado por color con "Ver
  historial" y los reportes enviados (`LoQueRevisaste`); debajo, una tarjeta con Cuenta, Organización, Apariencia y Tus datos, y al lado
  Seguridad, la lista "Tu cuenta, más segura" abierta (`estadoLista` con `enWeb`, sin la tarea del portapapeles) y la zona de peligro. Los
  logros y el nivel de protección se sacaron de la web y de la app el 26/12/2026; la racha queda solo en el juego «¿Estafa o real?». "Celulares con avisos" usa `push_mis_dispositivos` y `push_borrar_otros`.
  "Cuidar a un familiar" (`familia.js`): la persona cuidada crea un código de 6 letras que vence a los 30 minutos
  (`familia_crear_codigo`), quien cuida lo carga (`familia_aceptar`), y cuando la persona cuidada guarda un análisis rojo
  la función `familia-avisar` manda un aviso al celular de quien la cuida (como mucho uno cada 10 minutos). Mientras el código está en
  pantalla, la app mira cada 15 segundos si alguien lo usó y ahí lo saca y dice quién quedó cuidando (`nuevoCuidador`). Migración
  `20261118120000_perfil_familia.sql`.
- `android/` — contenedor WebView en Java (`com.safeguard.app`) que carga el sitio publicado; usa la cámara para QR.
  Desde la 1.9 (`MainActivity`): adentro se abren solo el sitio y Mercado Pago (`Destinos.java`); lo demás va al navegador (hasta la 1.9.1, el ingreso con Google también se abría adentro). Girar el
  celular, agrandar la letra o cambiar el tema, el fondo de pantalla o el idioma no recarga la página, y si Android cierra la app de fondo vuelve a donde estaba, con el
  sitio al día (`abrirDondeEstaba` lo vuelve a pedir, porque la página guardada puede ser de una versión vieja). Si se cae el proceso
  de la página, se abre de nuevo sola; si se cae otra vez enseguida, sale un aviso con "Reintentar". La web le pide cosas con direcciones `safeguard://`, que
  solo se atienden desde el sitio: `notificaciones`, `portapapeles`, `pegar` (contesta con el evento `sg-pegado`), `guardar` (elegís dónde queda el
  archivo), `imprimir` y `tema` (pinta las barras del celular). Las versiones anteriores no las conocen: `comoGuardar`, `puedeImprimir` y `leerCopiado` miran
  `versionApp()` y hacen otra cosa. `Archivo.java` limpia el nombre y el tipo de los archivos.
  Ingreso con Google (desde la 1.10): se abre en una ventana del navegador que deja la dirección a la vista (`abrirIngreso`, Custom Tabs). Google vuelve a `/app/volver.html`, una
  página suelta con un botón que abre la app; si Android ya comprobó `public/.well-known/assetlinks.json` (paquete y huella de la firma), la app se abre sin tocar nada. El código que
  trae esa dirección sirve solo en la app que lo pidió (`pkce`), así que la página no lo usa. La web elige a dónde volver con `vueltaDeGoogle` (`lib/altaCuenta.js`): en un navegador y
  en las versiones anteriores de la app sigue siendo `/ingresar`. `vueltaALaApp.test.js` avisa si la dirección, el paquete o la firma dejan de coincidir. `androidx.browser` queda en la
  1.8.0 porque las siguientes suben otras bibliotecas que usa toda la app.
  El pago de Mercado Pago todavía se abre adentro, sin dirección a la vista, y es la única razón por la que la app saca la marca `; wv` del user agent: Mercado Pago deshabilitó el ingreso
  desde el navegador embebido de una app y pide usar esa misma ventana. Hasta pasarlo, no hay que dejar esa marca puesta.
  Imprimir (`Impresion.java`, desde la 1.9.1): la página escribe el PDF en un archivo temporal de la app, que ya nace borrado del disco, y otro hilo se lo pasa al servicio de
  impresión de Android. No se le puede dar a la página el archivo de ese servicio: si se cancela, Android lo deja congelado, nadie lee y la página espera para siempre.
  Cancelar se contesta en el momento, aunque la página siga armando el PDF, porque el servicio espera esa respuesta solo un segundo. La página imprime de a una: un pedido nuevo espera a que termine
  el anterior, y un segundo toque en «Guardar o imprimir» no abre otra ventana (en la 1.9 cerraba la app).
  `android/print/RespuestaDeEscritura.java` va en ese paquete porque solo desde ahí se puede armar la respuesta que espera Android.
  Las pruebas están en `app/src/test` (`./gradlew testDebugUnitTest`) y, las que necesitan un celular prendido, en `app/src/androidTest` (`./gradlew connectedDebugAndroidTest`).
  `/personas` muestra `public/capturas/recorrido-{claro,oscuro}.mp4`, una grabación real de la app con capítulos
  (textos en `src/lib/recorridoApp.js`, segundos de inicio en `src/data/recorridoApp.json`). Se graba con
  `npm run recorrido` (`scripts/recorrido/`, ver su README) con una cuenta y datos inventados ("Ana Prueba",
  `scripts/recorrido/datos.js`), sin tocar la base y con el reloj a las 10:30 de Buenos Aires de un día sin estafas de la semana, para que
  "Ojo hoy" muestre un consejo que no queda viejo; la foto fija es el inicio
  de la app. Si cambian esas pantallas hay que volver a grabarla.
- `extension/` — extensión de Chrome (MV3) "SafeLink": sin resultado el ícono es el logo de SafeGuard; con resultado, un escudo del color con su símbolo
  (dibujado en `background.js` con `iconoDe`, `trazosSimbolo` y `barrasLogo`). Avisa, no bloquea. La ventanita (`popup.html`, `popup.css`
  y `popup.js`; versión 0.7.3 en `manifest.json`) se pinta arriba con el color del resultado: el símbolo, el sello y la frase grande de
  `VENTANA` y la dirección (`ventanaDe` en `src/lib/extension.js`); abajo van los motivos, qué hacer sin repetir la frase y "Ver el
  análisis completo". Sin resultado, el campo es azul (por defecto dice "SafeLink está mirando esta pestaña"). `npm run extension:zip` arma
  `public/safelink.zip`, que es lo que baja la portada.
  La sección "Extensión de Chrome" de `/personas` muestra `public/capturas/instalar-extension-{claro,oscuro}.mp4`, una
  animación de los pasos para instalarla en el modo de desarrollador (textos en `src/lib/instalarExtension.js`). Se arma
  con `npm run video:extension` (`scripts/instalar-extension/`); si cambian los pasos hay que volver a armarla.
  `extension/detector.js` no se edita a mano: lo genera `npm run extension` desde `src/lib/extension.js` (mismo detector
  que la web) y la CI falla si quedó atrasado. La lista de `amenazas` se baja entera cada 6 horas, de a 1.000 filas (`leerTodo`), y se busca en la compu; solo
  las páginas que no dan verde se mandan a `safelink-enriquecer`, sin la parte después de `#`.
  Cuando da rojo avisa con una notificación (una vez por dominio, se puede apagar).
  En los resultados de Google (`.com` y `.com.ar`), Bing y DuckDuckGo, `busquedas.js` pone un círculo de color antes de cada título
  (`busquedas.css`). El servicio en segundo plano lo calcula con `marcasDeResultados` (detector y lista de `amenazas`, sin
  consultar al servidor) y `destinoDeResultado` saca la dirección real de los enlaces que pasan por el buscador. El verde dice
  "no vemos señales en la dirección", no que sea seguro. Se apaga con el interruptor de la ventanita (`circulos` en `storage.sync`).
  En el resto de las páginas, `contenido.js` (con `contenido.css`) marca con borde y ⛔/⚠️ los enlaces rojos y amarillos y muestra el motivo
  al pasar el mouse; lo calcula el servicio en segundo plano con `marcaDeEnlace` (detector y lista, sin consultar al servidor). Se apaga con
  `marcar` en `storage.sync`. Clic derecho en un enlace o un texto seleccionado → "Revisar con SafeLink" (`enlaceDeContexto`,
  `textoRevision`) avisa el color con una notificación. "Ver el análisis completo" abre
  `/panel/enlaces?url=…`, que lleva a `/revisar` y solo completa la caja, sin pedir la cuenta.
- Piezas que usan todas las pantallas (desde el 26/12/2026):
  - Si algo no se pudo leer, se dice y se puede probar de nuevo (`components/NoCargo.jsx`, con Faro sin luz). `useMembresia` devuelve `fallo` y `reintentar`:
    que falle la lectura no es lo mismo que no administrar (`lib/membresia.js`). Tablero e Informe leen con `lib/useTablero.js`.
  - Cerrar sesión es siempre `cerrarSesion` (`lib/cerrarSesion.js`): deja de mandar avisos a ese celular, olvida lo que se sabía de la cuenta y dice a qué
    pantalla ir. «En todos los dispositivos» cierra primero los demás.
  - Antes de borrar algo se pregunta con `components/Confirmar.jsx`. La excepción es una fila del historial de SafeLink, que se borra al tocar «Borrar».
  - Las búsquedas (Tu empresa, Tablero e Historial) no distinguen tildes ni mayúsculas (`coincideBusqueda`, `lib/buscarTexto.js`).
  - Lo que depende de la hora o del día (el saludo, "Ojo hoy", «Hoy» y «Ayer» en lo que revisaste) se calcula otra vez al volver a la app o a la pestaña
    (`lib/useAhora.js`), porque en el celular la app puede quedar abierta de un día para el otro.
  - En la app, el botón Atrás del celular cierra primero lo que está abierto (`useAtras`, `lib/atras.js`): un resultado, una ventana, una lección.
  - Al volver a una página se ve donde la dejaste (`lib/useLugar.js`, en `Marco` y `AppShell`); una página nueva empieza arriba o en su ancla.
  - Pegar, guardar e imprimir pasan por `lib/leerCopiado.js`, `lib/guardarArchivo.js` y `lib/imprimir.js`, porque en la app no andan como en un navegador. Copiar es
    `copiarTexto` (`lib/copiar.js`).
  - Supabase devuelve como mucho 1.000 filas por pedido: lo que puede pasarse se lee con `leerTodo` (`lib/leerTodo.js`).
  - La base rechaza la fila entera si un texto trae un carácter nulo o medio emoji, y sin fila tampoco sale el aviso a la familia: lo que se guarda de una revisión lo arma
    `filaDeAnalisis` (`lib/revisados.js`), que lo limpia con `textoGuardable`.
  - Un navegador que no alcanza para el sitio (un iPhone con iOS anterior al 16.4) ve qué tiene que actualizar (`lib/navegadorViejo.js`, en `ErrorDeCarga`).
  - Si los programas o los estilos no bajan antes de que el sitio arranque (se cortó la conexión, o la página guardada quedó vieja después de publicar), `index.html`
    vuelve a pedir la página una vez y, si sigue igual, dice "No pudimos abrir SafeGuard" con "Probar de nuevo" (`#sg-si-no-abre`, `.sg-sin-abrir`). Va escrito ahí
    mismo, en JavaScript viejo, para que ande también cuando nada más bajó. `main.jsx` prende `window.sgAbierta` y de ahí en más se encarga `ErrorDeCarga`.
  - El service worker (`public/sw.js`, `lib/servicioWeb.js`) está solo para que el navegador ofrezca instalar el sitio y no contesta los pedidos: cuando los contestaba,
    sin conexión Android no se enteraba de la falla y la app quedaba en la pantalla del logo. En la app no se registra y, si había quedado uno, lo saca.
  - Los videos siguen en el que se ve al cambiar de tema (`lib/useVideoSegunTema.js`).
  - La respuesta a cada botón tiene que quedar a la vista en un celular, sin que la tapen el encabezado ni la barra de abajo. Todo aviso que sale al tocar algo va con
    `components/AvisoALaVista.jsx`, que mueve la página solo si no se ve entero; lleva un solo texto adentro (`{'…'}` armado antes), porque con varios pedazos la movería en cada
    dibujo. Lo demás está en `lib/irAlLugar.js`: `mostrarEntero` (una caja que se abre), `asomar` (una lista que cambia al filtrar), `sinMoverse` (lo que se abre o se cierra más arriba
    no corre lo que tocaste), `dejarLugarAbajo` (la pregunta a Faro sube para que se lea la respuesta) y `verDesdeArriba` y `crearLugar` (al pasar de paso en Campañas o cerrar un
    resultado se vuelve al comienzo o a la fila de antes). Una caja que se muestra así lleva la clase `a-la-vista`, que con los botones y los campos deja 24 px libres debajo de la cabecera y 96 px abajo
    (`scroll-margin` en `index.css`). Si a un formulario le faltan datos, el foco va al primer campo en rojo.
  - iPhone y Safari: en pantallas táctiles los campos van a 16 px (`Marca.css`), porque con menos el iPhone agranda la página al tocarlos; un `dialog` va con `flex` y no con
    `grid`, porque Safari estira el `grid` a todo el alto; y la app de Android se ofrece solo en Android (`esAndroid` en `lib/apk.js`, `puedeBajarla` en `useActualizacion`).
  - Letra del celular agrandada: la app de Android agranda toda la letra según el celular (hasta el doble) pero no los anchos. Lo que no entra se acomoda con `flex-wrap` o con
    `@container` medido en `ch`, y los nombres de la barra de abajo se achican solos para no pisarse (`lib/etiquetasBarra.js`, `useEtiquetasBarra`). `container-type` no va en algo que
    tenga adentro un `position: fixed`.
  - Celular acostado (menos de 480 px de alto): el resultado de la app pone el símbolo al costado, para que la frase se vea sin deslizar, y los botones de abajo al final, sin quedar
    fijos (`SafeLink.css`); el cuadro del lector de QR se achica según el alto que tiene (`--vqr-alto`), así no pisa el texto ni los botones.
  - Direcciones largas: el texto se corta en cualquier parte antes de ensanchar la página. En los dibujos con marcas numeradas, el número va pegado solo a las últimas letras
    (`lib/partirFinal.js`).
  - Lo que se toca: en pantallas táctiles, los botones y enlaces chicos miden 44 px de alto o tienen esa zona alrededor (`pointer: coarse` en `Marca.css`); en la compu quedan igual.
  - Lectores de pantalla: cada pantalla va dentro de un `main` y tiene un `h1` (con `.visualmente-oculto` si no se ve); lo que se esconde en el celular pero hace falta oír usa esa
    misma forma y no `display: none`; una tabla que se desliza lleva `role="region"`, nombre, `tabIndex={0}` y `position: relative`.
- `backend/` — solo un `package.json` de Express, sin uso real.
- `docs/` — documentos del TFC, que ya no se actualizan (propuesta, ERS, casos de prueba, benchmark, competencia, diagramas, evidencia), y
  tres notas con lo que falta: `Revision_legal_pendiente.md`, `Dominio_de_envio.md` y `Publicar_en_tiendas.md`.

## Comandos (desde `frontend/`, Node 22+)

```bash
npm install
npm run dev        # servidor local
npm test           # node --test src/lib/*.test.js
npm run eval       # evaluación del detector con eval/
npm run build      # corre eval y después vite build
npm run extension  # regenera extension/detector.js
npm run estilos    # rearma src/estilos.js (el orden del CSS) al sumar o mover una hoja
npm run recorrido  # vuelve a grabar el video de la app (ver scripts/recorrido/README.md)
npm run video:phishguard  # vuelve a grabar el video de /empresas (ver scripts/video-phishguard/README.md)
npm run lint
```

La CI (`.github/workflows/safelink-eval.yml`) corre `npm test`, `npm run eval` y el build en cada push.

## Seguridad

- CORS: las funciones usan `conCors` de `supabase/functions/_shared/seguridad.ts`, que solo responde a
  https://safeguard-ar.vercel.app, la dirección vieja https://safeguardd.vercel.app, localhost y la extensión (`chrome-extension://`). Al publicar una función con el MCP hay
  que subir también `../_shared/seguridad.ts`. La API REST de Supabase siempre responde a cualquier origen: la protege RLS.
- Límites: `limite_pasar(clave, máximo, segundos)` (tabla `limites_uso`, solo `service_role`) cuenta intentos por usuario
  o por IP. Lo usan `safelink-enriquecer` (120 cada 10 min por IP), `phishguard-mercadopago` (10 pagos nuevos y 120 consultas por hora), `phishguard-avisar-campana`
  (120 por hora por usuario, porque una campaña grande son varias llamadas), `phishguard_tomar_envio` (los correos por día de cada organización), `phishguard-pedir-piloto` (5 por hora por IP y 40 por día en total),
  `phishguard-avisar-caida`, `phishguard-avisar-ingreso` (20 por hora por usuario), `eliminar-cuenta`, `familia_aceptar` (10 códigos por hora)
  y `push_registrar`. `safelink_reportar` y `safelink_compartir` no las usa ninguna pantalla: nadie las puede llamar desde la migración `20261226120000`. Faro tiene su propio tope por día: 30 consultas por usuario,
  60 por IP y 500 entre todas las cuentas (`TOPE_USUARIO_DIA`, `TOPE_IP_DIA` y `TOPE_TOTAL_DIA` en `safelink-faro`). `safelink_faro_reservar` anota cada una antes de llamar al
  modelo, de a una por vez (migración `20261228151000_faro_tope_diario.sql`), y la respuesta de una persona nunca se usa para otra.
- Permisos: cada tabla tiene RLS y `anon`/`authenticated` solo tienen los permisos que alguna política usa
  (migración `20261127130000_seguridad_limites.sql`). Las funciones viejas (`provision_it_admin`, `get_sim_by_token`, etc.)
  no se pueden llamar desde la API.
  El navegador crea y borra campañas, pero no las modifica, ni a ellas ni a sus envíos: solo puede escribir las columnas que manda `PanelCampanas.jsx`. Si esa pantalla
  suma una, hay que darle el permiso en una migración (`refuerzosPorOrganizacion.test.js` avisa). Cada envío une una campaña con una persona de la misma organización
  (migración `20261228150000_refuerzos_por_organizacion.sql`). De las personas solo escribe nombre, correo, área y estado, y el correo de alguien ya
  cargado no se cambia: se quita y se carga de nuevo (`correosAprobados.test.js` avisa si la pantalla manda otra columna).
- Sesión: `vencimientoSesion.js` cierra la sesión si no se usa en 7 días en la web o 30 en la app.
- Ingreso: usa el flujo `pkce` (`OPCIONES_SUPABASE` en `lib/opcionesSupabase.js`), así la sesión se abre solo en el navegador o la app que la pidió y un enlace no puede cambiar
  con qué cuenta está alguien. Quien confirma el correo en otro navegador (crea la cuenta en la app y abre el correo en Chrome) vuelve a `/ingresar?aviso=confirmado` y
  entra con su contraseña. Los correos de recuperación, enlace mágico o invitación que se mandan desde el panel de Supabase no abren la sesión.
- Ingreso de quien administra: al entrar (web o app), `useAvisoIngreso` manda una vez por sesión un identificador al azar
  del aparato (`sg-dispositivo` en `localStorage`, `lib/avisoIngreso.js`) a `phishguard-avisar-ingreso`, que guarda su huella
  SHA-256 en `admin_dispositivos` (migración `20261204120000_avisos_de_ingreso.sql`). Si el aparato es nuevo y no es el
  primero de esa cuenta, avisa por correo y al celular. Lo dispara el cliente: quien use la API directo no genera el aviso.
- Contraseñas: al crear la cuenta o cambiarla se piden al menos 8 caracteres (`LARGO_MINIMO` en `claveSegura.js`, igual
  que "Minimum password length" en Supabase) y se consulta Have I Been Pwned por rango (solo 5 caracteres de la huella
  SHA-1); si aparece filtrada se pide otra. La protección de Supabase contra contraseñas filtradas es del plan Pro. Para
  entrar se siguen aceptando las de 6 o 7 caracteres que ya existían.
- Correo: `phishguard-avisar-campana`, `phishguard-diario`, `phishguard-pedir-piloto`, `phishguard-avisar-caida` y `phishguard-avisar-ingreso` mandan con
  `_shared/correo.ts` (nodemailer). Si están los secretos `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` y `SMTP_FROM` (y `SMTP_PORT` opcional, 465 si falta) usa ese
  servidor; si no, Gmail (`GMAIL_USER`, `GMAIL_APP_PASSWORD`). Los avisos a quien administra y los pedidos de piloto (`configAvisos`) usan los secretos
  `AVISOS_SMTP_*` (los mismos cuatro, y el puerto opcional) si están completos; las simulaciones y los kits (`configCorreo`) nunca salen por ahí. Por ese servidor, si alguien
  responde un aviso, le llega a `EQUIPO`. El dominio elegido es `somossafeguard.com.ar`, que todavía no está comprado (pasos en `docs/Dominio_de_envio.md`). Supabase no deja salir por los puertos 25 y 587: el servidor tiene que aceptar el 465.
  Al publicarlas con el MCP hay que subir también `../_shared/correo.ts`, y para campañas y la tarea diaria, además `../_shared/envios.ts` y
  `../_shared/mensajeCampana.js` (`phishguard-pedir-piloto` usa solo `mensajeCampana.js`). `phishguard-diario` y `phishguard-pedir-piloto` se publican con `verify_jwt` apagado: la primera pide
  la clave del Vault y la segunda es pública, con límite y un campo trampa para los robots.
- Secretos: solo en Supabase (funciones), GitHub (firma y FCM) y Vercel. En el repo van únicamente la clave publishable y
  el `google-services.json` de Firebase, que son públicos por diseño.

## Alertas de errores y caídas

- `.github/workflows/vigilar.yml` corre cada 15 minutos (GitHub puede demorarlo) `frontend/scripts/vigilar/vigilar.mjs`, con la lógica en
  `lib/vigilancia.js`: revisa el sitio, el APK, la foto de los sitios, el ingreso, la base, la lista de OpenPhish y que arranque cada función
  (`FUNCIONES`; la prueba falla si falta una de `supabase/functions`). Lo que falla se vuelve a probar a los 45 segundos y, si sigue, abre un issue
  `caida` asignado al dueño del repo, que se cierra solo al volver. No usa secretos propios. A mano, con `prueba` marcado, no abre avisos.
- Errores que ve la gente: `lib/registrarErrores.js` (lógica en `avisoErrores.js`) manda a `error_registrar` las pantallas que muestran `ErrorDeCarga`,
  las respuestas 5xx de Supabase y los errores sueltos, sin direcciones, correos, números largos ni lo que va entre comillas, y solo desde el sitio publicado.
  Quedan 30 días en `errores_app` (como mucho 200 por hora), que no se lee desde la API; `vigilancia_estado` devuelve solo cuántos hubo.
  Con 1 pantalla, 2 fallas de servicio, 3 errores sueltos o 1 tarea programada fallida se abre un issue `errores`, que se cierra a mano.
  El repositorio es público: en los issues no van mensajes de error ni datos de personas. Migración `20261229120000_avisos_de_errores.sql`.
- GitHub apaga las tareas programadas de un repo público después de 60 días sin commits: se vuelve a prender en Actions.

## Google y vista previa

- `lib/metaPaginas.js` tiene el título y la descripción de cada página pública y las rutas privadas. `components/MetaPagina.jsx`
  los aplica al cambiar de página (con `noindex` en las privadas y la dirección canónica). `public/robots.txt` y
  `public/sitemap.xml` salen de esa misma lista: si se agrega una página pública, se suma ahí y se regeneran (la prueba falla
  si no coinciden). La vista previa al compartir usa `public/compartir.png` (1200×630). Al compilar,
  `scripts/paginas/armar.mjs` deja un `dist/<página>/index.html` por cada página pública con su título, descripción y
  canónica ya escritos (`htmlDePagina`), para que Google los lea sin ejecutar JavaScript; `vercel.json` manda cada página a
  su html (la prueba revisa que estén todas). Los datos estructurados de
  `index.html` presentan a SafeGuard como sitio, organización (con logo) y SafeLink como aplicación gratuita.
- Search Console: la propiedad es `https://safeguard-ar.vercel.app` (prefijo de URL), con la etiqueta `google-site-verification` en
  `index.html`.

## Configuración

- `frontend/.env.local` (copiar de `.env.example`): `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`.
  En el navegador solo va la clave publishable, nunca la `service_role`.
- Sitio publicado en Vercel: https://safeguard-ar.vercel.app (desde el 28/11/2026). La dirección vieja
  https://safeguardd.vercel.app tiene que seguir conectada al mismo proyecto, sin redirección, porque la app 1.5 o anterior la
  carga. La dirección está en `SITIO` de `metaPaginas.js`, `extension.js`, `MainActivity`, `phishguard-mercadopago` y en
  `index.html`; las dos van en `SITIOS_PROPIOS` (`analisis.js`: el detector las da como sitio oficial, en verde y "Seguro", y no como página de Vercel, salvo `/simulacion/…`, que `esPaginaPropia` deja como cualquier página de Vercel para que una práctica de PhishGuard nunca salga "Seguro"; también cuentan como `DESCARGAS_CONFIABLES`) y en `_shared/seguridad.ts`.

## Convenciones

- Textos de la interfaz en español rioplatense, simple y con "vos".
- El código fuente no lleva comentarios de línea.
- Mensajes de commit: una oración completa en español que describe el resultado del cambio.
- Toda lógica nueva en `src/lib/` va con su `*.test.js`.

## Documentos del TFC

El equipo ya se recibió: los documentos de la entrega (los Word, las planillas, los diagramas y la evidencia de `docs/`) no se
actualizan más, aunque cambie el producto. Quedaron como estaban al 24/12/2026, y algunos todavía dicen que falta publicar el piloto
gratis, la pausa del plan y el refuerzo automático, que ya están publicados. Para saber cómo funciona algo valen el código, la base
publicada y este archivo. El tag `entrega-tfc` marca la entrega del 2/12/2026.

## Base publicada y pendientes

Al 29/12/2026 la base publicada tiene todas las migraciones del repo (la última es `20261229120000_avisos_de_errores.sql`), y las funciones que las usan están
publicadas. `plan_por_personas` también está aplicada, aunque no figure en el historial. La base no deja usar `sum()`, `count()` ni las demás cuentas dentro de
`select` (`PGRST123`): lo que haya que sumar se suma fila por fila, como hace `safelink-faro`. Las migraciones nuevas se aplican a mano o con el MCP de
Supabase. La integración de Supabase con GitHub mira este repo y su control "Supabase Preview" sale en rojo porque los números de versión de las migraciones
publicadas no son los de los archivos: no hay que borrar el historial, y conviene dejar apagado "Deploy to production".

La revisión de un abogado sobre los términos y el convenio está pendiente
(`docs/Revision_legal_pendiente.md`), y el dominio propio de envío con SPF, DKIM y DMARC es requisito antes del primer
cliente pago (`docs/Dominio_de_envio.md`; ahí también está por qué conviene pasar la página de la práctica a otro dominio y qué proveedores de correo no
dejan mandar simulaciones: Brevo, Resend, Amazon SES, SMTP2GO y Twilio SendGrid). Lo que falta para publicar la extensión y la app en sus tiendas está en
`docs/Publicar_en_tiendas.md`.
