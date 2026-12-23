export const DIAS_VIGENCIA = 10
export const MAXIMO_ESTAFAS = 3

export const EDICION = {
  fecha: '2026-12-23',
  estafas: [
    {
      id: 'envio-navidad-codigo-whatsapp',
      quien: 'Un falso correo',
      titulo: 'El falso envío de Navidad que te roba el WhatsApp',
      canal: 'Llamada',
      ejemplo: 'Hola, te llamo del correo: tenés un envío a tu nombre. Decime el código de seis números que te llegó por SMS o vuelve a la sucursal.',
      marcas: [
        { texto: 'código de seis números', nota: 'es la llave de tu WhatsApp' },
        { texto: 'vuelve a la sucursal', nota: 'te apura para que no pienses' },
      ],
      mirar: [
        'Ese código es el de tu WhatsApp. Ningún correo lo necesita para entregarte algo.',
        'Que sepan tu nombre o dónde vivís no prueba que sean del correo.',
        'Cortá y seguí tu envío en la página o la app oficial. Si ya lo dictaste, volvé a registrar tu número en WhatsApp y avisales a tus contactos.',
      ],
      fuente: {
        nombre: 'Urgente24',
        fecha: '2026-12-21',
        url: 'https://urgente24.com/zona-/te-llaman-un-regalo-navidad-y-te-roban-whatsapp-la-estafa-que-circula-argentina-n639042',
      },
    },
    {
      id: 'alquiler-costa-sena',
      quien: 'Un falso dueño',
      titulo: 'Alquileres en la Costa que cobran la seña y desaparecen',
      canal: 'Redes sociales',
      ejemplo: 'Depto a una cuadra del mar, mucho más barato que el resto. Tengo a otra familia interesada: transferime la seña ahora y te lo reservo.',
      marcas: [
        { texto: 'mucho más barato que el resto', nota: 'demasiado bueno para ser cierto' },
        { texto: 'transferime la seña ahora', nota: 'plata con apuro' },
      ],
      mirar: [
        'Un precio muy por debajo del resto de la zona es la primera señal.',
        'Las fotos pueden ser de otra casa: buscalas en Google Lens y pedí una videollamada desde el lugar.',
        'No transfieras a una cuenta si no podés comprobar de quién es. Si dice ser inmobiliaria, pedí la matrícula.',
      ],
      fuente: {
        nombre: 'La Plata 1',
        fecha: '2026-12-20',
        url: 'https://www.laplata1.com/2026-12-20/el-engano-de-los-falsos-alquileres-en-la-costa-atlantica-cobran-la-sena-y-desaparecen-127667/',
      },
    },
    {
      id: 'la-anonima-premio-navidad',
      quien: 'La Anónima',
      titulo: 'Regalos de Navidad falsos a nombre de un supermercado',
      canal: 'WhatsApp',
      ejemplo: '¡La Anónima festeja la Navidad con regalos y premios! Completá tus datos y pedí el tuyo acá: [enlace]',
      marcas: [
        { texto: 'regalos y premios', nota: 'nadie regala por una cadena' },
        { texto: 'Completá tus datos', nota: 'quieren tus datos' },
      ],
      mirar: [
        'La promoción no es del supermercado: buscá las promos en su página o en sus redes oficiales.',
        'No completes formularios ni pases datos del banco, claves o códigos.',
        'No lo reenvíes, aunque te lo haya mandado alguien conocido.',
      ],
      fuente: {
        nombre: 'Policía de Santa Cruz',
        fecha: '2026-12-07',
        url: 'https://noticias.santacruz.gob.ar/organismos/seguridad/policia-de-santa-cruz/alertan-a-la-comunidad-por-posible-estafa-navidena',
      },
    },
  ],
}

export function fechaLocal(texto) {
  const [anio, mes, dia] = texto.split('-').map(Number)
  return new Date(anio, mes - 1, dia)
}

export function edicionVigente(edicion = EDICION, hoy = new Date()) {
  if (!edicion?.estafas?.length) return null
  const vence = fechaLocal(edicion.fecha)
  vence.setDate(vence.getDate() + DIAS_VIGENCIA)
  return hoy < vence ? edicion : null
}

const FORMATO = new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'long' })

export function fechaLegible(texto) {
  return FORMATO.format(fechaLocal(texto))
}
