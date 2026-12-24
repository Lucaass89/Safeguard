export const CONTACTO = {
  correo: 'saafeguardd@gmail.com',
  whatsapp: ['+54 9 3388 67-7956', '+54 9 11 6248-4230', '+54 9 11 6360-0862'],
}

export function numeroWhatsapp(numero) {
  return String(numero ?? '').replace(/\D/g, '')
}

export function numerosWhatsapp(contacto = CONTACTO) {
  const lista = Array.isArray(contacto.whatsapp) ? contacto.whatsapp : [contacto.whatsapp]
  return lista
    .map((texto) => ({ texto: String(texto ?? '').trim(), numero: numeroWhatsapp(texto) }))
    .filter((item) => item.numero.length >= 10 && item.numero.length <= 15)
}

export function hayWhatsapp(contacto = CONTACTO) {
  return numerosWhatsapp(contacto).length > 0
}

export function enlaceWhatsapp(texto = '', numero = numerosWhatsapp()[0]?.numero ?? '') {
  const base = `https://wa.me/${numeroWhatsapp(numero)}`
  const limpio = String(texto).trim()
  return limpio ? `${base}?text=${encodeURIComponent(limpio)}` : base
}

export function enlaceCorreo(asunto = '', correo = CONTACTO.correo, cuerpo = '') {
  const partes = [
    ['subject', String(asunto).trim()],
    ['body', String(cuerpo).trim().replaceAll('\n', '\r\n')],
  ].filter(([, valor]) => valor)
  const datos = partes.map(([clave, valor]) => `${clave}=${encodeURIComponent(valor)}`).join('&')
  return datos ? `mailto:${correo}?${datos}` : `mailto:${correo}`
}

export const MOTIVOS_CONTACTO = [
  {
    id: 'phishguard',
    titulo: 'Quiero PhishGuard para mi organización',
    texto: 'Empieza con un piloto gratis. Si antes tenés dudas, contanos cuántas personas son y por dónde se comunican.',
    mensaje: 'Hola, quiero saber más sobre PhishGuard para mi organización.',
    pagina: { ruta: '/piloto', texto: 'Pedir un piloto' },
  },
  {
    id: 'problema',
    titulo: 'Tengo un problema con SafeLink o la app',
    texto: 'Decinos qué estabas haciendo y qué pasó. Si podés, sumá una captura.',
    mensaje: 'Hola, tengo un problema con SafeLink.',
    pagina: { ruta: '/personas', texto: 'Ver SafeLink' },
  },
  {
    id: 'sospechoso',
    titulo: 'Me llegó algo sospechoso',
    texto: 'Revisalo primero con SafeLink: te dice el color y el motivo al instante. Si te sigue haciendo ruido, escribinos.',
    mensaje: 'Hola, me llegó algo sospechoso y quiero consultarlo.',
    pagina: { ruta: '/revisar', texto: 'Revisarlo con SafeLink' },
  },
]
