import { Browser } from '@phosphor-icons/react/dist/csr/Browser'
import { ChatCircleText } from '@phosphor-icons/react/dist/csr/ChatCircleText'
import { ClockCounterClockwise } from '@phosphor-icons/react/dist/csr/ClockCounterClockwise'
import { Database } from '@phosphor-icons/react/dist/csr/Database'
import { Flag } from '@phosphor-icons/react/dist/csr/Flag'
import { LinkSimple } from '@phosphor-icons/react/dist/csr/LinkSimple'
import { ListChecks } from '@phosphor-icons/react/dist/csr/ListChecks'
import { Link } from 'react-router'
import { EnCorto, Indice, Seccion } from '../components/Legal.jsx'
import Marco from '../components/Marco.jsx'
import { CONTACTO } from '../lib/contacto.js'
import './Legal.css'

const EN_CORTO = [
  {
    icono: Browser,
    texto: 'Los archivos, los correos, los mensajes y los QR se leen en tu navegador. El archivo, el texto completo y la imagen no se suben.',
  },
  {
    icono: LinkSimple,
    texto: 'Para revisar un enlace, el servidor lo abre por vos, sin cookies y sin tu cuenta. La foto del sitio no se guarda.',
  },
  { icono: ChatCircleText, texto: 'Faro recibe el resultado del análisis, no el mensaje, el correo ni el archivo.' },
  { icono: Flag, texto: 'Reportar un error manda datos solo si lo tocás y elegís qué está mal.' },
  {
    icono: ClockCounterClockwise,
    texto: 'Sin cuenta, lo que revisás no se guarda. Con cuenta se guarda el resultado; el texto de un WhatsApp queda solo en tu dispositivo.',
  },
  {
    icono: ListChecks,
    texto: 'En PhishGuard se registra qué pasó en la simulación, nunca lo que la persona escribió.',
  },
  {
    icono: Database,
    texto: 'Los datos se guardan en servidores de Estados Unidos. Podés pedir verlos, corregirlos o borrarlos.',
  },
]

const INDICE = [
  ['en-corto', 'En corto'],
  ['analiza', 'SafeLink: qué se analiza'],
  ['sale', 'SafeLink: qué sale del navegador'],
  ['guarda', 'SafeLink: qué se guarda'],
  ['estafa-o-real', '¿Estafa o real?: qué se guarda'],
  ['phishguard', 'PhishGuard: qué se registra'],
  ['contrasena', 'Tu contraseña'],
  ['derechos', 'Dónde están los datos y tus derechos'],
]

function Privacidad() {
  return (
    <Marco interior>
      <div className="lg">
        <header className="lg-hero">
          <div className="lg-ancho">
            <p className="lg-eti">Privacidad · SafeLink y PhishGuard</p>
            <h1>Qué hace SafeGuard con los datos</h1>
            <p className="lg-sub">Esta página describe solo lo que se puede leer en el código de esta versión.</p>
            <p className="lg-aviso">Este documento está en elaboración y puede cambiar.</p>
            <div className="lg-acciones">
              <Link className="lg-boton-sec" to="/terminos">
                Ver Términos y condiciones
              </Link>
            </div>
          </div>
        </header>

        <div className="lg-ancho lg-grilla">
          <Indice items={INDICE} />

          <div className="lg-texto">
            <EnCorto items={EN_CORTO} />

            <Seccion id="analiza" numero={1} titulo="SafeLink: qué se analiza">
            <ul className="lg-lista">
              <li>Enlaces que pegás en SafeLink, con cuenta o sin cuenta.</li>
              <li>Textos de WhatsApp o SMS que pegás.</li>
              <li>PDFs, leídos en el navegador con pdf.js. El archivo no se manda a la función de enriquecimiento.</li>
              <li>
                Correos: el texto que pegás o el archivo <code>.eml</code> o <code>.msg</code> que subís,
                con sus adjuntos. Se leen en el navegador. Las imágenes que el correo trae de internet
                no se bajan, porque le avisan a quien lo mandó que lo abriste.
              </li>
              <li>
                Otros archivos, como programas, instaladores de Android, documentos de Office, comprimidos
                o imágenes: el navegador mira cómo están hechos por dentro, sin ejecutarlos ni subirlos. Si
                tocás «Ver qué dicen los antivirus», se abre <code>virustotal.com</code> con la huella
                SHA-256 del archivo, un código que lo identifica. El archivo no se manda.
              </li>
              <li>
                La extensión de Chrome, en la carpeta <code>extension</code> y en el
                archivo <code>safelink.zip</code> que se descarga desde SafeLink: lee la
                dirección de la pestaña activa si es http o https. En las páginas de
                resultados de Google, Bing y DuckDuckGo lee además los enlaces de los
                resultados para ponerles un círculo de color, y en las demás páginas lee la
                dirección de los enlaces para marcar los rojos y los amarillos. Esas dos
                revisiones se hacen en el navegador, esos enlaces no se mandan a ningún servidor
                y las podés apagar en la ventanita de la extensión. Con «Revisar con SafeLink»,
                del botón derecho, revisa el enlace o el texto que elegiste. No lee nada más de
                las páginas y no bloquea la navegación.
              </li>
              <li>
                Códigos QR, en <code>/revisar/qr</code>: la cámara del celular lee el código
                en el aparato con ZXing (<code>zxing-wasm</code>), que se descarga de este mismo
                sitio. La imagen de la cámara o de la galería no se sube, tampoco el recorte que ves en el
                resultado; solo la dirección que trae el código se manda a la misma función que un enlace
                pegado a mano. Si el código no lleva a una página web (una red de Wi-Fi, un contacto o un
                pago), se revisa en el aparato, no se manda y no queda en tu historial.
              </li>
            </ul>
            </Seccion>

            <Seccion id="sale" numero={2} titulo="SafeLink: qué sale del navegador">
            <p>
              Al revisar un enlace, la función <code>safelink-enriquecer</code> pide esa URL desde el servidor,
              nunca desde tu teléfono, sin cookies y sin el fragmento (lo que va después de #). Se presenta como
              un celular con Chrome, para que el sitio le muestre lo mismo que a vos. Sigue hasta cinco
              redirecciones y, antes de cada una, revisa a qué IP apunta el nombre para no entrar a redes
              privadas. Lee solo el comienzo de la página, sin ejecutar su código (el título, el nombre y el
              logo que muestra, si pide una clave o datos de pago, si el formulario o un script manda a otro
              sitio, si incrusta otra página y si el destino es una descarga) y consulta solo el dominio en
              rdap.org y en crt.sh. Para confirmar que un dominio existe puede preguntar el nombre del sitio,
              sin la ruta ni los datos de la dirección, al DNS público de Cloudflare. No guarda el contenido de
              la página. También se busca el nombre de cada sitio del recorrido, sin la ruta, en la tabla propia{' '}
              <code>amenazas</code>. Esa tabla también tiene los sitios de la lista pública de phishing de
              OpenPhish, que el servidor baja cada 6 horas por su cuenta: para eso no se manda nada tuyo.
            </p>
            <p>
              Si tenés la sesión abierta, al revisar un enlace o un QR tu navegador pide además una foto del
              sitio a <code>/api/vista-previa</code>, una función que corre en Vercel. Para sacarla, un
              navegador aislado del servidor abre la dirección sin el fragmento y ejecuta el código de la
              página, como lo haría tu celular, pero sin cookies, sin tu cuenta y sin poder entrar a redes
              privadas. Vuelve la foto con el título, el nombre y el logo que se ven y qué datos pide la página,
              y ese navegador se cierra y se borra. La foto no se guarda: queda en la memoria de tu navegador
              mientras tenés SafeGuard abierto. En un mensaje, un correo o un archivo la foto se pide solo si
              tocás «Sacarle una foto». Contamos cuántas pide cada cuenta para poner un tope: 20 cada 10 minutos
              y 60 por día. También hay un tope por día entre todas las cuentas.
            </p>
            <p>
              Las dos funciones abren la dirección de verdad. Si el enlace sirve una sola
              vez, puede quedar usado.
            </p>
            <p>
              Para que nadie sature <code>safelink-enriquecer</code>, contamos cuántas consultas llegan desde cada
              conexión: 120 cada 10 minutos. En <code>limites_uso</code> queda la dirección IP con la fecha y la hora
              de cada consulta, sin lo que revisaste, y se borra pasados unos dos días. Es igual con cuenta o sin
              cuenta.
            </p>
            <p>
              El texto del WhatsApp, el correo, el PDF y los otros archivos se leen en el
              navegador. Si ahí aparecen enlaces, se mandan a la misma función hasta cinco direcciones por
              revisión, y el nombre de cada sitio se busca en la tabla <code>amenazas</code>. El enlace para
              darte de baja de un correo se abre solo si no hay otro. De un correo se puede mandar además el
              dominio de quien lo envía, sin la dirección completa, para saber desde cuándo existe. El archivo
              y el mensaje completo no se suben; lo que se guarda después es el resultado.
            </p>
            <p>
              Faro analiza el caso que ya está: nivel, motivos, dominio, puntaje, canal
              y la dirección revisada sin la parte de la consulta (lo que va después de ? o #).
              La función <code>safelink-faro</code> recibe eso, la
              pregunta, la forma de responder (simple, técnica o avanzada) y los últimos
              turnos del chat. No recibe el mensaje de WhatsApp, el asunto ni el cuerpo del correo, ni el
              archivo ni su nombre. Si el modelo no responde, la respuesta se arma en el navegador con ese
              mismo caso. Cada consulta al modelo guarda la respuesta, los tokens que usó (entrada, salida y
              total), tu cuenta y la dirección IP: con eso ponemos un tope por día y sumamos lo que consumió el
              usuario. Las preguntas listas se contestan en el navegador y no mandan nada; sin cuenta, Faro solo
              contesta esas.
            </p>
            <p>
              “Reportar” manda solo si lo tocás y elegís qué está mal. La función{' '}
              <code>safelink_reportar_error</code> guarda en <code>safelink_errores</code> el
              nivel, los motivos, el dominio, el canal, lo que marcaste, el comentario si lo
              escribiste, la dirección sin la parte de la consulta (lo que va después de ? o #),
              el id del usuario si hay sesión y un identificador al azar del dispositivo. El
              contenido de un QR que no es una dirección web no se manda, y tampoco el nombre de un
              archivo ni el asunto de un correo. Una persona revisa cada
              caso; el reporte no cambia el veredicto ni agrega el sitio a ninguna lista. Con
              cuenta, los tuyos se ven en «Tus reportes» y van en la copia de tus datos.
            </p>
            </Seccion>

            <Seccion id="guarda" numero={3} titulo="SafeLink: qué se guarda">
            <p>
              Sin cuenta no se guarda lo que revisás: el resultado queda solo en esa pestaña y se pierde cuando la
              cerrás o revisás otra cosa. Si entrás a tu cuenta desde ahí, SafeLink lo revisa de nuevo y queda en tu
              historial. Si entrás con Google, mientras tanto el texto espera en <code>sessionStorage</code> y se
              borra al volver o al cerrar la pestaña.
            </p>
            <p>
              Con sesión, <code>guardarAnalisis</code> inserta en{' '}
              <code>safelink_analisis</code> el id del usuario, la URL analizada, el
              dominio, el nivel, la explicación (los motivos unidos), la puntuación
              y el canal (<code>web</code>, <code>whatsapp</code>, <code>pdf</code>,{' '}
              <code>correo</code>, <code>archivo</code> o <code>qr</code>). En un archivo, en lugar de la URL
              se guarda su nombre; en un correo, el asunto.
            </p>
            <p>
              El texto de un mensaje de WhatsApp no va a la base. Para mostrarlo en la
              actividad, se guarda un fragmento de hasta 80 caracteres solo en ese
              dispositivo (<code>localStorage</code>). En otro aparato la fila dice
              “Mensaje de WhatsApp”.
            </p>
            <p>
              La extensión no escribe en <code>safelink_analisis</code>. Si{' '}
              <code>extension/config.js</code> tiene la clave publishable, baja cada 6 horas la
              lista <code>amenazas</code> y busca ahí en tu compu, sin mandar qué página abriste. Solo
              si la pestaña, o lo que revisás con el botón derecho, no da verde manda esa dirección a{' '}
              <code>safelink-enriquecer</code>, sin la parte después de #. Sin esa clave, el color
              sale solo de la dirección y no sale nada del navegador.
            </p>
            <p>
              Tu historial queda guardado hasta que borres cada revisión en el Historial, en la web o en la app, o hasta
              que borres la cuenta.
            </p>
            <p>
              «Cuidar a un familiar», en la app, une dos cuentas solo si una crea un código y la otra lo escribe. El
              código vence a los 30 minutos. En <code>familia_vinculos</code> guardamos qué cuenta cuida a cuál, desde
              cuándo y cuándo salió el último aviso; cada una ve el nombre de la otra. Si la persona cuidada revisa con su
              cuenta algo que da rojo, a quien la cuida le llega al celular un aviso con su nombre y el dominio, como mucho
              uno cada 10 minutos. No se comparte el historial ni el mensaje. Cualquiera de las dos puede cortar el vínculo
              en Perfil, y se borra al borrar la cuenta.
            </p>
            </Seccion>

            <Seccion id="estafa-o-real" numero={4} titulo="¿Estafa o real?: qué se guarda">
            <p>
              En el inicio de la app, cada respuesta llama a{' '}
              <code>entrenamiento_registrar</code>, que guarda en{' '}
              <code>entrenamiento_respuestas</code> un identificador al azar del
              dispositivo (se crea en el aparato y queda en <code>localStorage</code>),
              qué mensaje se mostró, si la respuesta fue correcta y la fecha. No guarda
              la cuenta, el nombre ni el texto del mensaje. Sirve para saber si alguien
              vuelve a jugar.
            </p>
            <p>
              En la página Personas el mismo juego no manda nada: los mensajes que ya
              viste y tu racha quedan solo en tu navegador, en <code>localStorage</code>.
            </p>
            </Seccion>

            <Seccion id="phishguard" numero={5} titulo="PhishGuard: qué se registra">
            <p>
              Por cada persona de la simulación el código guarda si el correo salió o si
              el servidor de correo rechazó su dirección, si tocó el enlace, si
              ingresó datos, si completó la capacitación y si vio el reconocimiento.
              La persona tiene nombre, correo y departamento, y el tablero los
              muestra uno por uno.
            </p>
            <p>
              Abrir la página de la simulación deja <code>pagina_abierta</code>, la abra
              quien la abra: también un antivirus de correo que revisa los enlaces. Ese
              campo es la página, no la bandeja del correo. Queda <code>hizo_clic</code>{' '}
              cuando además hay señales de que la abrió una persona: que mueva el mouse,
              deslice, toque la pantalla o escriba, que vuelva a esa pestaña después de un
              rato o, en un celular, que la tenga a la vista unos segundos. Esas señales
              las mira el navegador en el momento: no se guardan ni se mandan.
            </p>
            <p>
              Enviar el formulario, o tocar pagar en la tienda inventada, deja{' '}
              <code>ingreso_datos</code>, sin el valor escrito. El botón Entendido deja{' '}
              <code>completo_capacitacion</code>. Si abre la página quien administra, con
              su cuenta, solo queda <code>pagina_abierta</code>.
            </p>
            <p>
              Si la persona toca el enlace, <code>phishguard-avisar-caida</code> manda un
              aviso corto al correo del administrador y del técnico de esa organización.
              El aviso dice el nombre, el área y cuántos del área tocaron el enlace en esa
              campaña. Se manda una sola vez por persona y campaña. Si el correo no sale,
              la simulación sigue igual.
            </p>
            <p>
              Si quien administra activó los avisos en la app de Android, el mismo aviso
              le llega al celular con el nombre y el área. Para mandar los avisos de una
              cuenta (este, el de un ingreso desde un aparato nuevo y el de «Cuidar a un
              familiar») guardamos en <code>push_dispositivos</code> el identificador que
              Firebase Cloud Messaging (Google) le da a ese celular, unido a la cuenta. Se
              borra al apagar todos los avisos en Perfil, al cerrar la sesión en ese celular,
              al borrar la cuenta o cuando Firebase dice que ya no sirve. Los avisos de mantenimientos y de estafas de la semana
              van a todos los celulares anotados en ese tema y no usan la cuenta.
            </p>
            <p>
              Para cuidar la cuenta de quien administra, cuando entra a SafeGuard el navegador o la app
              manda a <code>phishguard-avisar-ingreso</code> un identificador al azar que se crea en ese
              aparato (queda en <code>localStorage</code>). En <code>admin_dispositivos</code> guardamos
              solo la huella SHA-256 de ese identificador, una descripción corta como «Chrome en Windows»
              y la fecha del primer y del último ingreso; no guardamos la dirección IP. Si entra desde un
              aparato que no estaba en la lista, le avisamos por correo y al celular para que pueda
              cambiar la contraseña si no fue quien entró. Esos datos se borran al borrar la cuenta.
            </p>
            <p>
              El informe en <code>/panel/informe</code> usa los mismos datos del tablero.
              Quien administra puede guardarlo o imprimirlo desde el navegador. Lista a
              cada persona por nombre, para esa cuenta, y el texto dice que no es una
              sanción.
            </p>
            <p>
              De lunes a viernes, una tarea programada (<code>phishguard-diario</code>) manda los
              refuerzos que tocan ese día a quienes habían tocado el enlace tres semanas antes. A
              quien administra le escribe cuando sale un refuerzo y cuando su piloto o su plan
              está por terminar o terminó.
            </p>
            <p>
              Cuando termina el piloto o el mes pagado no salen más campañas ni refuerzos. Los
              datos del equipo no se borran por eso: siguen en la base hasta que la organización
              los borra, nos pide que los borremos o se cumple el plazo de su convenio.
            </p>
            <p>
              Pedir un piloto, en <code>/piloto</code>, manda a nuestro correo lo que completás: la
              organización, cuántas personas son, tu nombre, tu correo y, si los escribís, el
              teléfono y el mensaje. Queda en la casilla de SafeGuard, que es de Gmail, y no en la
              base de datos. Para frenar abusos contamos cuántos pedidos llegan desde cada
              conexión: queda la dirección IP con la fecha y la hora, sin lo que escribiste, y se
              borra pasados unos dos días.
            </p>
            </Seccion>
            <Seccion id="contrasena" numero={6} titulo="Tu contraseña">
              <p>
                Al crear la cuenta o cambiar la contraseña, el navegador calcula una huella SHA-1 de la contraseña
                nueva y manda solo los primeros 5 caracteres de esa huella a <code>api.pwnedpasswords.com</code>, el
                servicio público de Have I Been Pwned. Ese servicio devuelve una lista de huellas parecidas y la
                comparación se hace en tu navegador. La contraseña ni la huella completa salen de tu dispositivo.
              </p>
              <p>
                Si la contraseña aparece en filtraciones de otros sitios, te pedimos otra. Si el servicio no responde,
                la cuenta se crea igual. La contraseña tiene que tener al menos 8 caracteres y la guarda Supabase, no
                SafeGuard.
              </p>
            </Seccion>

            <Seccion id="derechos" numero={7} titulo="Dónde están los datos y tus derechos">
              <p>
                La base de datos y las funciones están en Supabase, en servidores de Estados Unidos (región us-west-2).
                El sitio y la función que saca la foto de los sitios corren en Vercel. Los correos salen por Gmail
                (Google), los avisos al celular pasan por Firebase Cloud Messaging (Google) y los pagos, por Mercado
                Pago.
              </p>
              <p>
                Si una pantalla o un servicio falla, el navegador anota el error en <code>errores_app</code> para que
                podamos arreglarlo: qué falló, en qué pantalla, la fecha y el tipo de navegador, por ejemplo «Chrome en
                Android». Antes de mandarlo saca las direcciones, los correos, los números largos y lo que va entre
                comillas. No guarda tu cuenta, tu dirección IP ni lo que escribiste, y se borra a los 30 días o con el
                primer error que se anote después.
              </p>
              <p>
                Podés pedir ver, corregir o borrar tus datos escribiendo a <a href={`mailto:${CONTACTO.correo}`}>{CONTACTO.correo}</a>.
                Con cuenta, también podés borrarla desde Perfil. En PhishGuard la
                responsable de los datos del equipo es la organización: SafeGuard responde el pedido junto con ella.
              </p>
              <p>
                Tenés derecho a acceder a tus datos en forma gratuita cada seis meses, salvo que acredites un interés
                legítimo para hacerlo antes (artículo 14, inciso 3 de la Ley 25.326). La Agencia de Acceso a la
                Información Pública, órgano de control de la Ley 25.326, atiende las denuncias y los reclamos de quienes
                vean afectados sus derechos por no cumplirse las normas sobre protección de datos personales.
              </p>
            </Seccion>

            <p className="lg-pie">
              ¿Te quedó una duda? <Link to="/contacto">Escribinos</Link>.
            </p>
          </div>
        </div>
      </div>
    </Marco>
  )
}

export default Privacidad
