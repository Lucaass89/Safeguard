const PREFIJOS = {
  1: 'Estados Unidos o Canadá', 7: 'Rusia', 20: 'Egipto', 27: 'Sudáfrica', 30: 'Grecia', 31: 'Países Bajos', 32: 'Bélgica',
  33: 'Francia', 34: 'España', 36: 'Hungría', 39: 'Italia', 40: 'Rumania', 41: 'Suiza', 43: 'Austria', 44: 'Reino Unido',
  45: 'Dinamarca', 46: 'Suecia', 47: 'Noruega', 48: 'Polonia', 49: 'Alemania', 51: 'Perú', 52: 'México', 53: 'Cuba',
  54: 'Argentina', 55: 'Brasil', 56: 'Chile', 57: 'Colombia', 58: 'Venezuela', 60: 'Malasia', 61: 'Australia', 62: 'Indonesia',
  63: 'Filipinas', 64: 'Nueva Zelanda', 65: 'Singapur', 66: 'Tailandia', 81: 'Japón', 82: 'Corea del Sur', 84: 'Vietnam',
  86: 'China', 90: 'Turquía', 91: 'India', 92: 'Pakistán', 93: 'Afganistán', 94: 'Sri Lanka', 95: 'Myanmar', 98: 'Irán',
  212: 'Marruecos', 213: 'Argelia', 216: 'Túnez', 221: 'Senegal', 223: 'Malí', 225: 'Costa de Marfil', 228: 'Togo', 229: 'Benín',
  233: 'Ghana', 234: 'Nigeria', 237: 'Camerún', 243: 'Congo', 244: 'Angola', 251: 'Etiopía', 254: 'Kenia', 255: 'Tanzania',
  256: 'Uganda', 258: 'Mozambique', 260: 'Zambia', 263: 'Zimbabue', 351: 'Portugal', 353: 'Irlanda', 355: 'Albania', 358: 'Finlandia',
  359: 'Bulgaria', 370: 'Lituania', 371: 'Letonia', 372: 'Estonia', 373: 'Moldavia', 374: 'Armenia', 375: 'Bielorrusia',
  380: 'Ucrania', 381: 'Serbia', 385: 'Croacia', 420: 'República Checa', 421: 'Eslovaquia', 502: 'Guatemala', 503: 'El Salvador',
  504: 'Honduras', 505: 'Nicaragua', 506: 'Costa Rica', 507: 'Panamá', 509: 'Haití', 591: 'Bolivia', 593: 'Ecuador', 595: 'Paraguay',
  598: 'Uruguay', 852: 'Hong Kong', 853: 'Macao', 855: 'Camboya', 856: 'Laos', 880: 'Bangladesh', 886: 'Taiwán', 961: 'Líbano',
  962: 'Jordania', 964: 'Irak', 966: 'Arabia Saudita', 971: 'Emiratos Árabes', 972: 'Israel', 977: 'Nepal', 992: 'Tayikistán',
  994: 'Azerbaiyán', 995: 'Georgia', 996: 'Kirguistán', 998: 'Uzbekistán',
}

const MIN_DIGITOS = 8
const MAX_DIGITOS = 15
const DIGITOS_CBU = 22
const GRUPO_LARGO = /\d[\d\s.-]{18,34}\d/g
const INTERNACIONAL = /(?<![\d$])(?:\+\s?|00\s?(?=[1-9]))\d[\d\s().-]{6,19}\d(?!\d)/g
const SUELTO = /(?<![\d$.,/-])(?:\(?0?\d{2,4}\)?[\s-]{0,2})?(?:15[\s-]?)?\d{2,4}[\s.-]?\d{4}(?![\d/-])(?![.,]\d)/g
const PLATA_ANTES = /(?:\$|u\$s|usd|ars|pesos|dni|cuit|cuil|cbu|cvu|cuenta|pedido|orden|ticket|factura|tr[aá]mite|expediente|c[oó]digo|nro\.?|n[°º])\s*(?::|es|de)?\s*$/i
const WHATSAPP_DIRECTO = /(?:wa\.me\/|api\.whatsapp\.com\/send\/?\?(?:[^\s#]*&)?phone=|whatsapp:\/\/send\?(?:[^\s#]*&)?phone=)\+?(\d{8,15})/gi

const soloDigitos = (texto) => String(texto ?? '').replace(/\D/g, '')

export function esCbu(grupo) {
  return soloDigitos(grupo).length === DIGITOS_CBU
}

export function traeCbu(texto) {
  return (String(texto ?? '').match(GRUPO_LARGO) ?? []).some(esCbu)
}

export function sinCbu(texto) {
  return String(texto ?? '').replace(GRUPO_LARGO, (grupo) => (esCbu(grupo) ? ' ' : grupo))
}

function taparCbu(texto) {
  return String(texto ?? '').replace(GRUPO_LARGO, (grupo) => (esCbu(grupo) ? '_'.repeat(grupo.length) : grupo))
}

export function paisDePrefijo(digitos) {
  for (const largo of [3, 2, 1]) {
    const pais = PREFIJOS[digitos.slice(0, largo)]
    if (pais) return pais
  }
  return null
}

function largoValido(digitos) {
  return digitos.length >= MIN_DIGITOS && digitos.length <= MAX_DIGITOS
}

function argentinoSinPrefijo(digitos) {
  const nacional = digitos.replace(/^0/, '')
  if (/^(?:800|810|822)/.test(nacional)) return true
  if (/^54/.test(digitos) && digitos.length >= 12) return true
  if (digitos.length === 8 && /^[2-9]/.test(digitos)) return true
  return nacional.length >= 10 && nacional.length <= 12 && /^(?:11|15|2[2-9]|3[3-8])/.test(nacional)
}

export function telefonosEn(texto) {
  const fuente = taparCbu(texto)
  const hallados = []
  const libre = (desde, hasta) => hallados.every((otro) => hasta <= otro.desde || desde >= otro.hasta)

  for (const uno of fuente.matchAll(WHATSAPP_DIRECTO)) {
    const digitos = uno[1]
    hallados.push({ texto: `+${digitos}`, desde: uno.index, hasta: uno.index + uno[0].length, digitos, prefijo: true, pais: paisDePrefijo(digitos), enlace: true })
  }
  for (const uno of fuente.matchAll(INTERNACIONAL)) {
    const digitos = soloDigitos(uno[0]).replace(/^00/, '')
    const hasta = uno.index + uno[0].length
    if (!largoValido(digitos) || !libre(uno.index, hasta)) continue
    hallados.push({ texto: uno[0].trim(), desde: uno.index, hasta, digitos, prefijo: true, pais: paisDePrefijo(digitos), enlace: false })
  }
  for (const uno of fuente.matchAll(SUELTO)) {
    const digitos = soloDigitos(uno[0])
    const hasta = uno.index + uno[0].length
    if (!largoValido(digitos) || !libre(uno.index, hasta) || !argentinoSinPrefijo(digitos)) continue
    if (PLATA_ANTES.test(fuente.slice(Math.max(0, uno.index - 16), uno.index))) continue
    hallados.push({ texto: uno[0].trim(), desde: uno.index, hasta, digitos, prefijo: false, pais: 'Argentina', enlace: false })
  }
  return hallados.sort((a, b) => a.desde - b.desde)
}

export function esDeAfuera(telefono) {
  return Boolean(telefono?.prefijo) && telefono.pais !== 'Argentina'
}

export function telefonosDeAfuera(texto) {
  return telefonosEn(texto).filter(esDeAfuera)
}
