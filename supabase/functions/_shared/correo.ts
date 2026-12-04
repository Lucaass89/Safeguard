import { SMTPClient } from 'https://deno.land/x/denomailer@1.6.0/mod.ts'

export type ConfigCorreo = {
  host: string
  puerto: number
  usuario: string
  clave: string
  direccion: string
  propio: boolean
}

type LeerVariable = (nombre: string) => string | undefined

const leerEntorno: LeerVariable = (nombre) => Deno.env.get(nombre)

export function configCorreo(leer: LeerVariable = leerEntorno): ConfigCorreo | null {
  const host = (leer('SMTP_HOST') ?? '').trim()
  if (host) {
    const usuario = (leer('SMTP_USER') ?? '').trim()
    const clave = (leer('SMTP_PASSWORD') ?? '').trim()
    const direccion = (leer('SMTP_FROM') ?? '').trim()
    const puerto = Number.parseInt(leer('SMTP_PORT') ?? '', 10) || 465
    if (!usuario || !clave || !direccion.includes('@')) return null
    return { host, puerto, usuario, clave, direccion, propio: true }
  }
  const usuario = (leer('GMAIL_USER') ?? '').trim()
  const clave = (leer('GMAIL_APP_PASSWORD') ?? '').replaceAll(/\s/g, '')
  if (!usuario || !clave) return null
  return { host: 'smtp.gmail.com', puerto: 465, usuario, clave, direccion: usuario, propio: false }
}

export const FALTA_CORREO =
  'Falta configurar el correo: cargá SMTP_HOST, SMTP_USER, SMTP_PASSWORD y SMTP_FROM (o GMAIL_USER y GMAIL_APP_PASSWORD) en Supabase → Edge Functions → Secrets.'

export function errorCorreo(error: unknown, config: ConfigCorreo | null) {
  const crudo = error instanceof Error ? error.message : 'El servidor de correo rechazó el mensaje'
  if (/535|BadCredentials|Username and Password not accepted|Invalid login|authentication failed/i.test(crudo)) {
    return config?.propio
      ? 'El servidor de correo rechazó el usuario o la clave. Revisá SMTP_USER y SMTP_PASSWORD en Supabase → Edge Functions → Secrets.'
      : 'Gmail rechazó la contraseña de aplicación. Revisá GMAIL_USER y GMAIL_APP_PASSWORD en Supabase → Edge Functions → Secrets.'
  }
  return crudo
}

export async function mandarCorreo(
  config: ConfigCorreo,
  mensaje: { nombre: string; para: string; asunto: string; texto: string; html: string; responderA?: string },
) {
  const client = new SMTPClient({
    connection: {
      hostname: config.host,
      port: config.puerto,
      tls: config.puerto === 465,
      auth: { username: config.usuario, password: config.clave },
    },
  })
  try {
    await client.send({
      from: `${mensaje.nombre} <${config.direccion}>`,
      to: mensaje.para,
      replyTo: mensaje.responderA ?? config.direccion,
      subject: mensaje.asunto,
      content: mensaje.texto,
      html: mensaje.html,
    })
  } finally {
    try {
      await client.close()
    } catch {
      void 0
    }
  }
}
