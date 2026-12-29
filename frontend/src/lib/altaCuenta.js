import { CONTACTO } from './contacto.js'

export const YA_EXISTE =
  'Ese correo ya tiene una cuenta, así que no te mandamos nada. Entrá en «Ya tengo cuenta» con tu contraseña, o con «Continuar con Google» si la creaste así.'

const porCodigo = {
  invalid_credentials: 'El correo o la contraseña no coinciden.',
  email_not_confirmed: 'Todavía no confirmaste el correo. Revisá tu casilla (y la carpeta de spam) y hacé clic en el enlace.',
  user_already_exists: YA_EXISTE,
  email_exists: YA_EXISTE,
  email_address_invalid: 'No podemos mandar un correo a esa dirección. Revisá que esté bien escrita y que exista.',
  email_address_not_authorized:
    `Por ahora no podemos mandar correos a esa dirección. Probá con «Continuar con Google» o escribinos a ${CONTACTO.correo}.`,
  over_email_send_rate_limit: 'Mandamos muchos correos en poco tiempo. Probá de nuevo en una hora o entrá con Google.',
  over_request_rate_limit: 'Hiciste muchos intentos seguidos. Esperá unos minutos y probá de nuevo.',
  weak_password: 'Esa contraseña es muy débil. Elegí otra más larga.',
  validation_failed: 'Revisá que el correo esté bien escrito.',
}

const porMensaje = {
  'Invalid login credentials': porCodigo.invalid_credentials,
  'Email not confirmed': porCodigo.email_not_confirmed,
  'User already registered': YA_EXISTE,
  'Password should be at least 6 characters.': 'La contraseña tiene que tener al menos 6 caracteres.',
  'Password should be at least 8 characters.': 'La contraseña tiene que tener al menos 8 caracteres.',
}

export function traducirError(error) {
  if (!error) return null
  if (error.code && porCodigo[error.code]) return porCodigo[error.code]
  if (porMensaje[error.message]) return porMensaje[error.message]
  if (error.status === 429) return porCodigo.over_request_rate_limit
  return 'No pudimos completar el pedido. Probá de nuevo en un rato.'
}

const porVuelta = {
  otp_expired:
    'Ese enlace ya venció o ya se usó. Entrá con tu correo y tu contraseña: si todavía falta confirmar la cuenta, te ofrecemos mandarte el correo de nuevo.',
  access_denied: 'No terminaste de entrar con Google. Probá de nuevo o entrá con tu correo.',
  provider_email_needs_verification: 'Google todavía no confirmó ese correo. Confirmalo ahí y probá de nuevo.',
  user_banned: `Esa cuenta está bloqueada. Si creés que es un error, escribinos a ${CONTACTO.correo}.`,
}

const SIN_TERMINAR = 'No pudimos terminar de abrir tu cuenta. Probá de nuevo.'

export function errorDeVuelta(busqueda = '', hash = '') {
  const consulta = new URLSearchParams(busqueda)
  const parte = new URLSearchParams(String(hash ?? '').replace(/^#/, ''))
  const leer = (nombre) => consulta.get(nombre) ?? parte.get(nombre)
  const tipo = leer('error')
  const codigo = leer('error_code')
  if (!tipo && !codigo && !leer('error_description')) return consulta.has('code') && !consulta.has('aviso') ? SIN_TERMINAR : null
  return porVuelta[codigo] ?? porCodigo[codigo] ?? porVuelta[tipo] ?? SIN_TERMINAR
}

export function cuentaYaExiste(data) {
  const identidades = data?.user?.identities
  return Array.isArray(identidades) && identidades.length === 0
}

export function resultadoAlta(data, correo) {
  if (data?.session) return { tipo: 'entrar' }
  if (cuentaYaExiste(data)) return { tipo: 'error', texto: YA_EXISTE }
  return {
    tipo: 'enviado',
    texto: `Te mandamos un correo a ${correo} para confirmar la cuenta. Abrilo y tocá el enlace; si no aparece en unos minutos, mirá en spam o pedí que te lo mandemos de nuevo.`,
  }
}

export function vueltaDeConfirmar(origen) {
  return `${origen}/ingresar?aviso=confirmado`
}

export const VERSION_QUE_ABRE_GOOGLE_AFUERA = 11
export const VUELTA_A_LA_APP = '/app/volver.html'

export function vueltaDeGoogle(origen, app = 0) {
  return `${origen}${app >= VERSION_QUE_ABRE_GOOGLE_AFUERA ? VUELTA_A_LA_APP : '/ingresar'}`
}

export function puedeReenviar(error) {
  return error?.code === 'email_not_confirmed' || error?.message === 'Email not confirmed'
}
