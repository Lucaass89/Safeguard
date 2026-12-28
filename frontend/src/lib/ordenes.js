import { tablaDe } from './corridas.js'

export function siguenCerca(texto, patron, cuanto) {
  let visto = -Infinity
  for (const { index, 1: primero } of texto.matchAll(patron)) {
    if (primero !== undefined) visto = index
    else if (index - visto <= cuanto) return true
  }
  return false
}

const HALLAZGOS = [
  {
    id: 'defensas',
    peso: 55,
    fuerza: 'fuerte',
    texto: 'Trata de apagar el antivirus o de borrar las copias de seguridad.',
    patron: /(?:set|add)-mppreference|disablerealtimemonitoring|amsiutils|amsiscanbuffer|vssadmin(?:\.exe)?\s+delete|wbadmin(?:\.exe)?\s+delete|bcdedit(?:\.exe)?\s+\/set/i,
  },
  {
    id: 'roba',
    peso: 55,
    fuerza: 'fuerte',
    texto: 'Busca las contraseñas y las sesiones guardadas en tu navegador.',
    patron: /\\login data|user data\\+[\w ]+\\+(?:network\\+)?cookies|logins\.json|key4\.db|cookies\.sqlite|telegram desktop\\+tdata|wallet\.dat/i,
    ademas: (texto) => siguenCerca(texto, /(\\local state)|encrypted_key|cryptunprotectdata/gi, 4000),
  },
  {
    id: 'bot',
    peso: 45,
    fuerza: 'fuerte',
    texto: 'Manda lo que junta a un chat de Telegram o de Discord, como hacen los que roban datos.',
    patron: /api\.telegram\.org\/bot|discord(?:app)?\.com\/api\/webhooks/i,
  },
  {
    id: 'descarga',
    peso: 30,
    fuerza: 'media',
    texto: 'Baja algo de internet sin preguntarte.',
    patron: /invoke-webrequest|(?<![\w-])iwr(?![\w-])|downloadstring|downloadfile|downloaddata|urldownloadtofile|start-bitstransfer|net\.webclient|msxml2\.(?:server)?xmlhttp|microsoft\.xmlhttp|winhttprequest|bitsadmin|certutil[^\n]{0,60}-urlcache|(?<![\w-])curl(?:\.exe)?\s+(?=\S)[^\n]{0,80}https?:|mshta(?:\.exe)?["'\s]+https?:|adodb\.stream/i,
  },
  {
    id: 'ejecuta',
    peso: 30,
    fuerza: 'media',
    texto: 'Ejecuta programas en tu computadora.',
    patron: /wscript\.shell|shell\.application|shellexecute|(?<![\w.])shell\s*(?:\(\s*["'\w]|["']|[\w.]+\s*,\s*(?:\d|vb))|powershell|pwsh(?:\.exe)?|cmd(?:\.exe)?["']?\s*\/[ckv]|(?<![\w])mshta|rundll32|regsvr32|wmic(?:\.exe)?\s|winmgmts|start-process|invoke-expression|(?<![\w-])iex(?![\w-])|createthread|virtualalloc|createprocess/i,
  },
  {
    id: 'esconde',
    peso: 25,
    fuerza: 'media',
    texto: 'Está escrito para esconder lo que hace.',
    patron: /-e(?:nc|ncodedcommand|c)?\s+[a-z0-9+/=]{40,}|frombase64string|-w(?:indowstyle)?\s+h(?:idden)?(?![a-z])|-e(?:p|xecutionpolicy)\s+bypass|strreverse|(?:chrw?\$?\(\s*\d[^()]*\)\s*[&+]\s*){4,}|(?:string\.fromcharcode\([^)]{80,})|unescape\(\s*["']%u?[0-9a-f]{2}|_0x[a-f0-9]{4}[\s\S]{0,420}_0x[a-f0-9]{4}|-join[\s(]*\[char/i,
  },
  {
    id: 'queda',
    peso: 20,
    fuerza: 'media',
    texto: 'Se deja instalado para arrancar solo cada vez que prendés la compu.',
    patron: /currentversion\\+run(?:once)?(?![a-z])|schtasks(?:\.exe)?\s+\/create|register-scheduledtask|\\start menu\\programs\\startup|shell:startup/i,
  },
]

export const LARGO_DE_ORDENES = 3_000_000

export function leerOrdenes(texto) {
  const fuente = String(texto ?? '').slice(0, LARGO_DE_ORDENES)
  const junto = fuente.replace(/["']\s*[&+]\s*["']/g, '').replace(/\^(?=\w)/g, '').replace(/`(?=\w)/g, '')
  const trae = ({ patron, ademas }) => [fuente, junto].some((parte) => patron.test(parte) || ademas?.(parte))
  return HALLAZGOS.filter(trae).map(({ id, peso, fuerza, texto: motivo }) => ({ id, peso, fuerza, texto: motivo }))
}

export const ENLACES_MAXIMOS = 3000
const UNO_DE_MAS = ENLACES_MAXIMOS + 1

export function sumarDirecciones(conjunto, direcciones) {
  for (const direccion of direcciones) {
    if (conjunto.size >= UNO_DE_MAS) break
    conjunto.add(direccion)
  }
  return conjunto
}

const DE_UN_FORMATO =
  /^https?:\/\/(?:schemas\.(?:microsoft|openxmlformats|xmlsoap|android)\.(?:com|org)|www\.w3\.org|purl\.(?:oclc\.)?org|ns\.adobe\.com|(?:www\.)?iptc\.org|java\.sun\.com|(?:www\.)?apache\.org\/licenses)(?=[/?#]|:\d+(?:[/?#]|$)|$)/i

export function direccionesEn(texto, maximo = UNO_DE_MAS) {
  const halladas = new Set()
  for (const hallado of String(texto ?? '').matchAll(/https?:\/\/[^\s"'<>()\\^`{}|“”«»\u0000-\u001f\u007f-\u009f]{4,2000}/gi)) {
    const limpia = hallado[0].replace(hallado[0].includes('[') ? /(?<![.,;:!?])[.,;:!?]+$/ : /(?<![.,;:!?\]])[.,;:!?\]]+$/, '')
    if (!DE_UN_FORMATO.test(limpia)) halladas.add(limpia)
    if (halladas.size >= maximo) break
  }
  return [...halladas]
}

export const LETRAS_DE_WINDOWS = Array.from({ length: 256 }, (_, byte) => new TextDecoder('windows-1252').decode(Uint8Array.of(byte)))
const COMUNES = tablaDe(/[\x20-\x7e]/)
const CON_TILDES = tablaDe(/[\x20-\x7e\xa1-\xff\u2013\u2014\u2018-\u201d\u2026\u20ac]/, (byte) => LETRAS_DE_WINDOWS[byte])

function corridas(bytes, seLee, minimo, ancho) {
  const halladas = []
  let desde = 0
  while (desde < bytes.length) {
    let hasta = desde
    while (seLee[bytes[hasta]] && (ancho === 1 || bytes[hasta + 1] === 0)) hasta += ancho
    if (hasta - desde >= minimo * ancho) halladas.push([desde, hasta])
    desde = Math.max(hasta, desde + 1)
  }
  return halladas
}

export function textosDelBinario(bytes, { minimo = 6, conTildes = false } = {}) {
  const fuente = new TextDecoder('windows-1252').decode(bytes)
  const seLee = conTildes ? CON_TILDES : COMUNES
  const deUno = corridas(bytes, seLee, minimo, 1).map(([desde, hasta]) => fuente.slice(desde, hasta))
  const deDos = corridas(bytes, seLee, minimo, 2).map(([desde, hasta]) => fuente.slice(desde, hasta).replaceAll('\0', ''))
  return [...deUno, ...deDos].join('\n')
}
