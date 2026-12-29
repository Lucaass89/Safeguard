import nodemailer from 'npm:nodemailer@10.6.7'

export type ConfigCorreo = {
  host: string
  puerto: number
  usuario: string
  clave: string
  direccion: string
  propio: boolean
  prefijo: string
  respuestas?: string
}

export type MensajeCorreo = {
  nombre: string
  para: string
  asunto: string
  texto: string
  html: string
  responderA?: string
}

type LeerVariable = (nombre: string) => string | undefined

export const EQUIPO = 'saafeguardd@gmail.com'

const leerEntorno: LeerVariable = (nombre) => Deno.env.get(nombre)

function servidorPropio(leer: LeerVariable, prefijo: string): ConfigCorreo | null {
  const host = (leer(`${prefijo}_HOST`) ?? '').trim()
  const usuario = (leer(`${prefijo}_USER`) ?? '').trim()
  const clave = (leer(`${prefijo}_PASSWORD`) ?? '').trim()
  const direccion = (leer(`${prefijo}_FROM`) ?? '').trim()
  const puerto = Number.parseInt(leer(`${prefijo}_PORT`) ?? '', 10) || 465
  if (!host || !usuario || !clave || !direccion.includes('@')) return null
  return { host, puerto, usuario, clave, direccion, propio: true, prefijo }
}

export function configCorreo(leer: LeerVariable = leerEntorno): ConfigCorreo | null {
  if ((leer('SMTP_HOST') ?? '').trim()) return servidorPropio(leer, 'SMTP')
  const usuario = (leer('GMAIL_USER') ?? '').trim()
  const clave = (leer('GMAIL_APP_PASSWORD') ?? '').replaceAll(/\s/g, '')
  if (!usuario || !clave) return null
  return { host: 'smtp.gmail.com', puerto: 465, usuario, clave, direccion: usuario, propio: false, prefijo: 'GMAIL' }
}

export function configAvisos(leer: LeerVariable = leerEntorno): ConfigCorreo | null {
  const propio = servidorPropio(leer, 'AVISOS_SMTP')
  return propio ? { ...propio, respuestas: EQUIPO } : configCorreo(leer)
}

export const FALTA_CORREO =
  'Falta configurar el correo: cargá SMTP_HOST, SMTP_USER, SMTP_PASSWORD y SMTP_FROM (o GMAIL_USER y GMAIL_APP_PASSWORD) en Supabase → Edge Functions → Secrets.'

export function errorCorreo(error: unknown, config: ConfigCorreo | null) {
  const crudo = error instanceof Error ? error.message : 'El servidor de correo rechazó el mensaje'
  if (/535|BadCredentials|Username and Password not accepted|Invalid login|authentication failed/i.test(crudo)) {
    return config?.propio
      ? `El servidor de correo rechazó el usuario o la clave. Revisá ${config.prefijo}_USER y ${config.prefijo}_PASSWORD en Supabase → Edge Functions → Secrets.`
      : 'Gmail rechazó la contraseña de aplicación. Revisá GMAIL_USER y GMAIL_APP_PASSWORD en Supabase → Edge Functions → Secrets.'
  }
  if (/5\.4\.5|sending limit|quota/i.test(crudo)) {
    return 'El servidor de correo llegó al máximo de mensajes por día. Los que faltan se pueden mandar mañana.'
  }
  const codigo = (error as { code?: string })?.code ?? ''
  if (['ECONNECTION', 'ESOCKET', 'ETIMEDOUT', 'EDNS', 'ETLS'].includes(codigo) || /\b4(21|50|51|52|54)[ -]/.test(crudo)) {
    return 'El servidor de correo no respondió bien. Probá de nuevo en unos minutos.'
  }
  return crudo
}

export function abrirCorreo(config: ConfigCorreo, conexiones = 1) {
  const cartero = nodemailer.createTransport({
    pool: true,
    maxConnections: conexiones,
    maxRequeues: 0,
    host: config.host,
    port: config.puerto,
    secure: config.puerto === 465,
    requireTLS: config.puerto !== 465,
    auth: { user: config.usuario, pass: config.clave },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    disableFileAccess: true,
    disableUrlAccess: true,
  })
  return {
    async mandar(mensaje: MensajeCorreo) {
      await cartero.sendMail({
        from: { name: mensaje.nombre, address: config.direccion },
        to: { name: '', address: mensaje.para },
        replyTo: { name: '', address: mensaje.responderA ?? config.respuestas ?? config.direccion },
        subject: mensaje.asunto,
        text: mensaje.texto,
        html: mensaje.html,
      })
    },
    cerrar() {
      cartero.close()
    },
  }
}

export async function mandarCorreo(config: ConfigCorreo, mensaje: MensajeCorreo) {
  const cartero = abrirCorreo(config)
  try {
    await cartero.mandar(mensaje)
  } finally {
    cartero.cerrar()
  }
}
