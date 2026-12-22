function direccion(valor) {
  try {
    const url = new URL(valor)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null
  } catch {
    return null
  }
}

const sitio = (url) => url.hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '')
const abre = (hosts, camino) => (url) => hosts.includes(sitio(url)) && camino.test(url.pathname)

const VINCULAN = [
  {
    app: 'WhatsApp',
    crudo: /^[12]@[\w+/=-]{16,}(?:,[\w+/=-]{12,}){1,5}(?:,[\w.-]{1,11}){0,2}$/,
    web: abre(['wa.me', 'whatsapp.com', 'api.whatsapp.com'], /^\/settings\/linked_devices/i),
  },
  { app: 'Telegram', crudo: /^tg:\/\/login\b/i, web: abre(['t.me', 'telegram.me'], /^\/login\/./i) },
  { app: 'Signal', crudo: /^sgnl:\/\/linkdevice\b/i },
  { app: 'Discord', web: abre(['discord.com', 'discordapp.com', 'ptb.discord.com', 'canary.discord.com'], /^\/ra\/./i) },
  { app: 'Steam', web: abre(['s.team'], /^\/q\/./i) },
]

const CON_CODIGO = [
  {
    app: 'Microsoft',
    web: (url) =>
      abre(['microsoft.com', 'login.microsoft.com', 'aka.ms'], /^\/(?:devicelogin|device)\/?$/i)(url) ||
      abre(['login.microsoftonline.com', 'login.live.com'], /\/(?:deviceauth|remoteconnect)/i)(url),
  },
  { app: 'GitHub', web: abre(['github.com'], /^\/login\/device/i) },
]

const CHATS = new Set(['WhatsApp', 'Telegram', 'Signal', 'Discord'])

export function vinculoDe(valor) {
  const texto = String(valor ?? '').trim()
  const url = direccion(texto)
  const hallado = VINCULAN.find(({ crudo, web }) => crudo?.test(texto) || (url && web?.(url)))
  if (!hallado) return null
  const { app } = hallado
  return {
    app,
    texto: `Conecta tu cuenta de ${app} con otro aparato. Si no lo abriste vos recién en tu computadora, quien te lo mandó va a poder ${CHATS.has(app) ? 'leer tus chats y escribir en tu nombre' : 'usar tu cuenta'}.`,
    consejo: `No lo escanees con ${app}. Solo sirve si vos acabás de abrir ${app} en tu computadora. Si ya lo escaneaste, abrí ${app}, buscá los dispositivos vinculados y cerrá los que no sean tuyos.`,
  }
}

export function paginaConCodigo(valor) {
  const url = direccion(valor)
  const hallado = url ? CON_CODIGO.find(({ web }) => web(url)) : null
  if (!hallado) return null
  return {
    app: hallado.app,
    texto: `Es la página de ${hallado.app} para conectar otro aparato con un código. Si el código te lo pasó otra persona, no lo pongas: le abre tu cuenta.`,
  }
}
