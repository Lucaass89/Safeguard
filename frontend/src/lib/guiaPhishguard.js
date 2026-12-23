export const EN_CORTO_GUIA = [
  'Las personas de tu equipo no necesitan cuenta: reciben un mensaje de práctica y, si tocan el enlace, aprenden en el momento.',
  'Lo que escribe alguien en la práctica no se guarda: solo queda que escribió algo.',
  'Los mensajes usan marcas inventadas, nunca la de un banco o un organismo real.',
  'Los resultados sirven para acompañar a las personas, no para sancionarlas.',
  'Si te trabás, escribinos por correo: te respondemos en 2 días hábiles.',
]

export const SECCIONES_GUIA = [
  {
    id: 'antes',
    titulo: 'Antes de empezar',
    intro: 'Tres cosas que conviene tener resueltas antes de la primera campaña.',
    pasos: [
      'La organización firma el convenio de práctica, que se descarga desde Términos y condiciones.',
      'Avisá a tu equipo, por un medio interno, que la organización hace prácticas contra engaños. No digas cuándo ni con qué mensaje.',
      'Acordá con quien corresponda que los resultados sirven para acompañar a las personas y no para evaluarlas.',
    ],
    botones: [],
  },
  {
    id: 'contratar',
    titulo: 'Contratar PhishGuard',
    intro: 'Se paga en pesos con Mercado Pago, en un pago único por el primer mes. No se renueva solo.',
    pasos: [
      'En la página Empresas, tocá Adquirir PhishGuard.',
      'Elegí cuántas personas van a recibir las prácticas. Vas a ver el total antes de pagar.',
      'Completá los datos de tu empresa: el nombre, si es una PyME o una institución educativa, el CUIT si querés, la persona responsable y las áreas.',
      'Entrá con tu cuenta, aceptá los términos y pagá con Mercado Pago.',
      'Cuando el pago queda aprobado, PhishGuard se habilita en tu cuenta. Si no se habilitó, volvé a entrar a PhishGuard: el sitio revisa el pago.',
    ],
    botones: ['Adquirir PhishGuard'],
  },
  {
    id: 'panel',
    titulo: 'Al entrar al panel',
    intro: 'El panel te dice qué conviene hacer hoy.',
    pasos: [
      'La primera vez que entrás en la sesión ves la bienvenida: elegí PhishGuard.',
      'Arriba ves en un anillo qué porcentaje tocó el enlace en la última campaña y, debajo, Para hacer hoy, con hasta tres pendientes y lo más urgente primero. Cada uno tiene su botón.',
      'Desde ahí pasás a Tu empresa, Campañas, Tablero e Informe.',
    ],
    botones: ['Para hacer hoy'],
  },
  {
    id: 'equipo',
    titulo: 'Cargar a tu equipo',
    intro: 'De cada persona se cargan el nombre, el correo y, si querés, el área.',
    pasos: [
      'Entrá a Tu empresa y buscá Sumar personas.',
      'Para una sola, en la pestaña Una persona completá los datos y tocá Agregar.',
      'Para muchas, en la pestaña Desde una planilla de Excel soltá tu planilla en el recuadro o tocá Elegir el archivo. Si no tenés una, bajá la plantilla en Excel o en CSV y completala.',
      'Revisá las primeras filas y tocá Cargar. Una fila con un correo mal escrito no se carga y te decimos por qué.',
      'Si hay personas en Pendientes de aprobación, elegilas y tocá Aprobar seleccionadas.',
    ],
    botones: ['Sumar personas', 'Una persona', 'Agregar', 'Desde una planilla de Excel', 'Elegir el archivo', 'Pendientes de aprobación', 'Aprobar seleccionadas'],
  },
  {
    id: 'campana',
    titulo: 'Armar una campaña',
    intro: 'Se arma de a un paso por pantalla y no sale nada hasta que tocás Crear campaña.',
    pasos: [
      'Entrá a Campañas. Se abre la pestaña Nueva campaña; las que ya mandaste están en Tus campañas.',
      'Elegí el canal: correo, WhatsApp o SMS. Al lado ves cómo le va a llegar el mensaje a cada persona, y cambia mientras elegís.',
      'Elegí el mensaje mirando su vista previa. Arriba podés filtrar por categoría.',
      'Elegí a quiénes: por área, al azar o de a una persona.',
      'Revisá el resumen y cómo le llega el mensaje. Si querés, ponele un nombre. Después tocá Crear campaña.',
    ],
    nota: 'Por correo, el mensaje sale enseguida. Por WhatsApp o SMS, SafeGuard no lo manda: te llega un correo con el enlace de cada persona, y también los copiás desde la campaña con Copiar simulación.',
    botones: ['Nueva campaña', 'Tus campañas', 'Crear campaña', 'Copiar simulación'],
  },
  {
    id: 'persona',
    titulo: 'Qué ve la persona que recibe el mensaje',
    intro: 'Nadie queda expuesto: la práctica es entre la persona y la página.',
    pasos: [
      'Recibe el mensaje como uno más.',
      'Si toca el enlace, se abre una página de práctica que parece de verdad y le pide datos. Ahí ya queda que lo tocó.',
      'Si escribe algo y lo envía, no se guarda: solo queda que cargó datos.',
      'Al enviarlo, al tocar Cancelar o al volver a la página, ve que era un ejercicio, con las señales del mensaje marcadas y tres consejos. Al tocar Entendido, queda que se capacitó.',
      'Si cierra la página antes de ver la explicación, mandásela vos: en Tus campañas, abrí la campaña y tocá Copiar la explicación.',
      'En WhatsApp y SMS, a quien no cayó le podés mandar el enlace de felicitación con Copiar “lo hiciste bien”.',
    ],
    nota: 'Algunos antivirus de correo abren los enlaces para revisarlos. Si no hay señales de una persona, no cuenta como clic: en la campaña lo ves aparte. Tampoco se registra nada si abrís la página vos, con tu cuenta de administración.',
    botones: ['Cancelar', 'Entendido', 'Tus campañas', 'Copiar la explicación', 'Copiar “lo hiciste bien”'],
  },
  {
    id: 'avisos',
    titulo: 'Los avisos que te llegan',
    intro: 'Te avisamos por correo y, si tenés la app con los avisos activos, también al celular.',
    pasos: [
      'Cuando alguien toca el enlace por primera vez, te llega un correo corto con su nombre y su área. Llega una sola vez por persona y por campaña.',
      'El aviso sale apenas toca el enlace, así que puede que todavía no haya visto la explicación. Si ya la terminó, lo ves en Tablero.',
      'Si tu cuenta entra desde una computadora o un celular nuevo, te llega un aviso. Si no fuiste vos, cambiá la contraseña desde Perfil.',
    ],
    botones: [],
  },
  {
    id: 'resultados',
    titulo: 'Tablero, refuerzo e informe',
    intro: 'Para ver cómo viene tu equipo y contárselo a la gerencia.',
    pasos: [
      'En Tablero ves qué porcentaje tocó el enlace contra la campaña anterior, cuántas personas lo recibieron, tocaron el enlace, cargaron datos y terminaron la explicación, qué hacer ahora, cada área en colores de calor y la tabla por persona.',
      'La tabla muestra el último resultado de cada persona: Cayó, No cayó o, si había caído antes y la última vez no, Mejoró. Una campaña nueva cuenta a los 3 días, o antes si la persona ya tocó el enlace.',
      'Quien tocó el enlace recibe otra práctica, un poco más difícil, tres semanas después. Si no querés esperar, tocá Lanzar refuerzo ahora.',
      'En Informe, tocá Guardar o imprimir y elegí tu impresora o Guardar como PDF. Usalo desde la computadora.',
      'Para borrar una campaña con sus resultados, abrila en Campañas, tocá Eliminar campaña y confirmá con Sí, borrar. No se puede deshacer.',
    ],
    botones: ['Lanzar refuerzo ahora', 'Guardar o imprimir', 'Eliminar campaña', 'Sí, borrar'],
  },
  {
    id: 'ayuda',
    titulo: 'Si te trabás',
    intro: 'El soporte es por correo, con respuesta en 2 días hábiles. Si tu plan cubre más de 100 personas, también por WhatsApp.',
    pasos: [
      'Contanos qué querías hacer y en qué pantalla estabas.',
      'Si podés, sumá una captura. Nunca nos mandes contraseñas ni códigos: no te los vamos a pedir.',
    ],
    botones: [],
  },
]

export const INDICE_GUIA = [['en-corto', 'En corto'], ...SECCIONES_GUIA.map((seccion) => [seccion.id, seccion.titulo])]
