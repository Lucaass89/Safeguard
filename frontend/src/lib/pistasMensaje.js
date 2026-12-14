const APURO = [
  'urgente',
  'urgencia',
  'ya mismo',
  'ahora',
  'hoy',
  'inmediat\\p{L}*',
  'no espera',
  'último aviso',
  'queda firme',
  'venc\\p{L}*',
  'bloque\\p{L}*',
  'suspend\\p{L}*',
  'inhabilit\\p{L}*',
  'retenid\\p{L}*',
  'en (?:las próximas )?\\d+\\s?(?:h|hs|horas|minutos)',
  'antes del? (?:lunes|martes|miércoles|jueves|viernes|sábado|domingo|\\d+)',
]

const PLATA = [
  '\\$\\s?\\d+(?:[.,]\\d+)*',
  'transfer\\p{L}*',
  'pag(?:á|ar|ala|alo|alas|alos|o|os)',
  'arancel',
  'tasa',
  'tarjeta',
  'clave',
  'contraseña',
  'cbu',
  'cvu',
  'tus datos',
  'datos',
  'código',
  'token',
]

const PATRON = new RegExp(`(?<![\\p{L}\\p{N}])(?<!·\\s*)(?:(${APURO.join('|')})|(${PLATA.join('|')})|(\\{link\\}))(?![\\p{L}\\p{N}])`, 'giu')

export const NOTAS_PISTAS = {
  remitente: 'El nombre se puede inventar',
  apuro: 'Te apura para que no lo pienses',
  plata: 'Te pide plata o datos',
  enlace: 'Te lleva a otro sitio',
}

export const SENALES_RECONOCIDAS = {
  remitente: 'Quien lo mandaba podía ser cualquiera: el nombre se inventa.',
  apuro: 'Te apuraba para que no lo pensaras.',
  plata: 'Te pedía plata o datos.',
  enlace: 'El enlace llevaba a otro sitio.',
}

export function marcarPistas(texto) {
  const fuente = String(texto ?? '')
  const tramos = []
  let cursor = 0
  for (const encontrado of fuente.matchAll(PATRON)) {
    const pista = encontrado[1] ? 'apuro' : encontrado[2] ? 'plata' : 'enlace'
    const medio = fuente.slice(cursor, encontrado.index)
    const anterior = tramos.at(-1)
    if (pista !== 'enlace' && anterior?.pista === pista && /^[ \t]+$/.test(medio)) {
      anterior.texto += medio + encontrado[0]
    } else {
      if (medio) tramos.push({ texto: medio })
      tramos.push({ texto: pista === 'enlace' ? 'enlace' : encontrado[0], pista })
    }
    cursor = encontrado.index + encontrado[0].length
  }
  if (cursor < fuente.length) tramos.push({ texto: fuente.slice(cursor) })
  return tramos
}

export function separarRemitente(remitente) {
  const texto = String(remitente ?? '').trim()
  const partes = texto.match(/^(.*?)\s*<([^<>\s]+@[^<>\s]+)>$/)
  if (!partes) return { nombre: texto, direccion: '' }
  return { nombre: partes[1].replace(/^"|"$/g, '').trim(), direccion: partes[2] }
}

function conEnlace(cuerpo) {
  const texto = String(cuerpo ?? '').trimEnd()
  if (/\{link\}/i.test(texto)) return texto
  return texto ? `${texto}\n{link}` : '{link}'
}

export function esMensajeDeChat(canal) {
  return canal === 'whatsapp' || canal === 'sms'
}

export function pistasDelMensaje({ remitente = '', asunto = '', cuerpo = '', canal = 'email' } = {}) {
  const quien = String(remitente ?? '').trim()
  const numeros = {}
  const pistas = []
  const anotar = (id) => {
    if (numeros[id]) return null
    numeros[id] = pistas.length + 1
    pistas.push({ id, numero: numeros[id], texto: NOTAS_PISTAS[id] })
    return numeros[id]
  }
  const numerar = (tramos) =>
    tramos.map((tramo) => {
      if (!tramo.pista) return tramo
      const numero = anotar(tramo.pista)
      return numero ? { ...tramo, numero } : tramo
    })

  const conRemitente = quien ? { texto: quien, ...separarRemitente(quien), numero: anotar('remitente') } : null
  return {
    remitente: conRemitente,
    asunto: esMensajeDeChat(canal) ? [] : numerar(marcarPistas(asunto)),
    cuerpo: numerar(marcarPistas(conEnlace(cuerpo))),
    pistas,
  }
}

export function textoDeLeccion(leccion) {
  const titulo = String(leccion?.titulo ?? '').trim()
  const cuerpo = String(leccion?.cuerpo ?? '').trim()
  return {
    titulo: titulo || 'Un pedido real no llega así',
    cuerpo:
      cuerpo && !/era una simulaci[oó]n/i.test(cuerpo)
        ? cuerpo
        : 'El mensaje apuraba y pedía un clic, justo lo que un aviso de verdad no hace.',
  }
}
