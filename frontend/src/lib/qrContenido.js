import { analizar, marcaEnTexto } from './analisis.js'
import { vinculoDe } from './codigosDeAcceso.js'
import { nuevaSenal } from './puntaje.js'
import { paisDePrefijo } from './telefonos.js'

const INVISIBLES = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/
const BINARIO = /[\uFFFD\u0000-\u0008\u000E-\u001F]/
const ENLACE_EN_TEXTO = /\bhttps?:\/\/[^\s<>"']+/i

const NO_VERIFICABLE = 'No pudimos verificarlo'
const RECEPTOR =
  'SafeLink no puede verificar a quién le llega la plata. Antes de pagar, confirmá que el nombre sea el de quien te cobra: un QR pegado encima del original manda la plata a otra cuenta.'
export const ES_PARA_PAGAR = 'Es para pagar, no para cobrar. Si te dijeron que con este código ibas a recibir plata, es una estafa.'

const MONEDAS = { '032': '$', '840': 'US$', '978': '€' }

function campos(texto, separador = ';') {
  const salida = {}
  let actual = ''
  let escapado = false
  const partes = []
  for (const letra of texto) {
    if (escapado) {
      actual += letra
      escapado = false
    } else if (letra === '\\') {
      escapado = true
    } else if (letra === separador) {
      partes.push(actual)
      actual = ''
    } else {
      actual += letra
    }
  }
  if (actual) partes.push(actual)
  for (const parte of partes) {
    const corte = parte.indexOf(':')
    if (corte <= 0) continue
    const clave = parte.slice(0, corte).toUpperCase()
    const valor = parte.slice(corte + 1)
    salida[clave] = salida[clave] ? [...[].concat(salida[clave]), valor] : valor
  }
  return salida
}

function primero(valor) {
  return Array.isArray(valor) ? valor[0] : valor
}

function todos(valor) {
  return valor == null ? [] : [].concat(valor)
}

function decodificar(texto) {
  try {
    return decodeURIComponent(texto)
  } catch {
    return texto
  }
}

function ficha(tipo, titulo, crudo, resto = {}) {
  const { avisos = [], nivel = null } = resto
  return { tipo, titulo, datos: [], consejo: null, crudo, ...resto, avisos, nivel: nivel ?? (avisos.length ? 'amarillo' : null) }
}

function sinVerificar(crudo, titulo, motivo) {
  return { ...ficha('desconocido', titulo, crudo, { consejo: motivo, nivel: 'gris' }), sinVerificar: true }
}

export function leerTlv(texto) {
  const salida = []
  let i = 0
  while (i < texto.length) {
    const id = texto.slice(i, i + 2)
    const largo = texto.slice(i + 2, i + 4)
    if (!/^\d{2}$/.test(id) || !/^\d{2}$/.test(largo)) return null
    const fin = i + 4 + Number(largo)
    if (fin > texto.length) return null
    salida.push([id, texto.slice(i + 4, fin)])
    i = fin
  }
  return salida
}

export function crc16(texto) {
  let crc = 0xffff
  for (const byte of new TextEncoder().encode(texto)) {
    crc ^= byte << 8
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

export function cbuValido(numero) {
  if (!/^\d{22}$/.test(numero)) return false
  const digitos = [...numero].map(Number)
  const control = (desde, pesos) => {
    const suma = pesos.reduce((total, peso, indice) => total + peso * digitos[desde + indice], 0)
    return (10 - (suma % 10)) % 10
  }
  return (
    control(0, [7, 1, 3, 9, 7, 1, 3]) === digitos[7] &&
    control(8, [3, 9, 7, 1, 3, 9, 7, 1, 3, 9, 7, 1, 3]) === digitos[21]
  )
}

function redDe(gui) {
  const texto = gui.toLowerCase()
  if (texto.includes('mercadopago') || texto.includes('mercadolibre')) return 'Mercado Pago'
  if (texto.includes('bcb.pix')) return 'PIX, de Brasil'
  return gui
}

function leerPago(crudo) {
  const campos = leerTlv(crudo)
  if (!campos) {
    return sinVerificar(
      crudo,
      'Parece un código para pagar, pero está mal armado',
      `${NO_VERIFICABLE}: no se pudo leer como un QR de pago. No pagues con este código.`,
    )
  }
  const mapa = Object.fromEntries(campos)
  const datos = []
  const avisos = []

  datos.push(['Receptor', mapa['59']?.trim() || 'No figura en el código'])

  const redes = []
  const cuentas = []
  for (const [id, valor] of campos) {
    const numero = Number(id)
    if (numero < 26 || numero > 51) continue
    const internos = leerTlv(valor)
    if (!internos) continue
    for (const [sub, dato] of internos) {
      if (sub === '00' && dato) redes.push(redDe(dato))
      else if (/^\d{22}$/.test(dato)) cuentas.push(dato)
    }
  }
  if (redes.length) datos.push(['Red de cobro', [...new Set(redes)].join(', ')])
  for (const cuenta of new Set(cuentas)) {
    const tipo = cuenta.startsWith('000') ? 'CVU' : 'CBU'
    datos.push([tipo, cuenta])
    if (!cbuValido(cuenta)) avisos.push(`El ${tipo} del código no pasa la verificación de sus dígitos: puede estar mal o haber sido cambiado.`)
  }

  if (mapa['54']) {
    const moneda = MONEDAS[mapa['53']] ?? (mapa['53'] ? `Moneda ${mapa['53']}` : '')
    datos.push(['Monto', `${moneda} ${mapa['54']}`.trim()])
  } else {
    datos.push(['Monto', 'No viene en el código: lo escribís vos al pagar'])
  }
  if (mapa['60']) datos.push(['Ciudad', mapa['60'].trim()])

  const adicional = mapa['62'] ? leerTlv(mapa['62']) : null
  const referencia = adicional?.find(([sub]) => sub === '05' || sub === '01')?.[1]
  if (referencia) datos.push(['Referencia', referencia])
  if (mapa['01'] === '12') datos.push(['Tipo', 'Para un solo pago'])
  if (mapa['01'] === '11') datos.push(['Tipo', 'Fijo, se usa para varios pagos'])

  const ultimo = campos.at(-1)
  if (!ultimo || ultimo[0] !== '63' || ultimo[1].length !== 4) {
    avisos.push('El código no trae el control que llevan los QR de pago.')
  } else if (crc16(crudo.slice(0, -4)) !== ultimo[1].toUpperCase()) {
    avisos.push('El control del código no coincide: está dañado o alguien lo modificó.')
  }

  return ficha('pago', 'Un código para pagar', crudo, {
    datos,
    avisos,
    regla: ES_PARA_PAGAR,
    consejo: RECEPTOR,
    copiar: cuentas[0] ? { rotulo: 'Copiar la cuenta', valor: cuentas[0] } : null,
  })
}

function leerCuenta(crudo, numero) {
  const tipo = numero.startsWith('000') ? 'CVU' : 'CBU'
  return ficha('pago', 'Una cuenta para transferir', crudo, {
    datos: [
      [tipo, numero],
      ['Es de', tipo === 'CVU' ? 'Una billetera virtual' : 'Un banco'],
    ],
    avisos: cbuValido(numero) ? [] : [`El ${tipo} no pasa la verificación de sus dígitos: puede estar mal o haber sido cambiado.`],
    regla: ES_PARA_PAGAR,
    consejo: RECEPTOR,
    copiar: { rotulo: `Copiar el ${tipo}`, valor: numero },
  })
}

const CRIPTO = 'Un pago con criptomonedas no se puede cancelar ni reclamar. Por eso lo piden en las estafas de inversiones.'
const BILLETERAS = [
  ['Bitcoin', /^(?:bc1[ac-hj-np-z02-9]{11,71}|[13][1-9A-HJ-NP-Za-km-z]{25,34})$/],
  ['Ethereum', /^0x[0-9a-f]{40}$/i],
  ['Tron', /^T[1-9A-HJ-NP-Za-km-z]{33}$/],
  ['Bitcoin (Lightning)', /^ln(?:bc|url)[02-9ac-hj-np-z]{20,}$/i],
]
const MONEDAS_CRIPTO = { bitcoin: 'Bitcoin', ethereum: 'Ethereum', litecoin: 'Litecoin', tron: 'Tron', solana: 'Solana', lightning: 'Bitcoin (Lightning)', dogecoin: 'Dogecoin', monero: 'Monero', ripple: 'XRP', ton: 'TON' }

function cripto(crudo, moneda, direccion, parametros = new URLSearchParams()) {
  const datos = [
    ['Moneda', moneda],
    ['Billetera de destino', direccion || 'No figura en el código'],
  ]
  if (parametros.get('amount')) datos.push(['Monto', `${parametros.get('amount')} ${moneda}`])
  if (parametros.get('label')) datos.push(['A nombre de', parametros.get('label')])
  return ficha('pago', 'Un pago con criptomonedas', crudo, { datos, avisos: [CRIPTO], regla: ES_PARA_PAGAR, consejo: RECEPTOR })
}

function leerCripto(crudo, esquema) {
  const [direccion, consulta = ''] = crudo.slice(esquema.length + 1).replace(/^\/\//, '').split('?')
  return cripto(crudo, MONEDAS_CRIPTO[esquema], direccion, new URLSearchParams(consulta))
}

function leerWifi(crudo) {
  const datos = campos(crudo.slice(5))
  const nombre = primero(datos.S)
  if (!nombre) {
    return sinVerificar(crudo, 'Parece una red Wi-Fi, pero le falta el nombre', `${NO_VERIFICABLE}: el código no trae el nombre de la red.`)
  }
  const tipo = (primero(datos.T) || '').toUpperCase()
  const abierta = !tipo || tipo === 'NOPASS'
  const seguridad = abierta
    ? 'Abierta, sin clave'
    : tipo === 'WEP'
      ? 'WEP (vieja y fácil de romper)'
      : tipo === 'SAE'
        ? 'WPA3'
        : tipo
  const avisos = []
  if (abierta) avisos.push('Es una red abierta, sin clave: cualquiera puede armar una con el mismo nombre y mirar qué sitios visitás.')
  if (tipo === 'WEP') avisos.push('WEP es una protección vieja: se rompe en minutos.')
  const clave = abierta ? '' : (primero(datos.P) ?? '')
  return ficha('wifi', 'Una red Wi-Fi', crudo, {
    datos: [
      ['Red', nombre],
      ['Seguridad', seguridad],
      ...(primero(datos.H)?.toLowerCase() === 'true' ? [['Visibilidad', 'Red oculta']] : []),
      ...(clave ? [['Clave', clave]] : []),
    ],
    avisos,
    consejo: 'SafeLink no se conecta a la red. Si no sabés de quién es, no te conectes, y conectado a una red ajena no entres a tu banco ni pongas claves.',
    copiar: clave ? { rotulo: 'Copiar la clave', valor: clave } : null,
  })
}

function numeroCorto(numero) {
  const digitos = numero.replace(/\D/g, '')
  return digitos.length > 0 && digitos.length <= 6 && !/^(?:1\d{2}|911)$/.test(digitos)
}

const DESVIA = /^[*#]{1,2}(?:21|61|62|67|002|004|72|90|401)\*/
const COBRA_MAS = /^0?(?:600|605|609)\d{5,8}$/

function paisDe(numero) {
  const digitos = numero.replace(/[^\d+]/g, '').replace(/^00/, '+')
  if (!digitos.startsWith('+')) return null
  const pais = paisDePrefijo(digitos.slice(1))
  return pais && pais !== 'Argentina' ? pais : null
}

function filasDeNumero(numero) {
  const pais = paisDe(numero)
  return [['Número', numero || 'No figura en el código'], ...(pais ? [['Es de', pais]] : [])]
}

function leerSms(crudo, esquema) {
  const resto = crudo.slice(esquema.length + 1)
  let numero
  let texto
  if (esquema === 'smsto' || esquema === 'mmsto') {
    const corte = resto.indexOf(':')
    numero = corte === -1 ? resto : resto.slice(0, corte)
    texto = corte === -1 ? '' : resto.slice(corte + 1)
  } else {
    const [base, consulta = ''] = resto.split('?')
    numero = base.replace(/;$/, '')
    texto = new URLSearchParams(consulta).get('body') ?? ''
  }
  numero = decodificar(numero).trim()
  return ficha('sms', 'Un SMS para mandar', crudo, {
    datos: [...filasDeNumero(numero), ['Mensaje', texto ? decodificar(texto) : 'Sin texto']],
    avisos: numeroCorto(numero) ? ['Es un número corto: suelen ser servicios que cobran por cada mensaje.'] : [],
    consejo: 'SafeLink no manda el mensaje. Si no sabés de quién es el número, no lo mandes.',
    copiar: numero ? { rotulo: 'Copiar el número', valor: numero } : null,
  })
}

function leerTelefono(crudo) {
  const numero = decodificar(crudo.slice(4)).replace(/^\/\//, '').trim()
  if (DESVIA.test(numero.replace(/\s/g, ''))) {
    return ficha('telefono', 'Un código que desvía tus llamadas', crudo, {
      datos: [['Marca', numero]],
      avisos: ['Si lo marcás, tus llamadas le llegan a otra persona, que recibe por vos los códigos del banco y de WhatsApp.'],
      nivel: 'rojo',
      consejo: 'No lo marques. Si ya lo hiciste, marcá ##002# y llamá para cancelar todos los desvíos.',
    })
  }
  const avisos = []
  if (numeroCorto(numero)) avisos.push('Es un número corto: puede ser un servicio pago.')
  if (COBRA_MAS.test(numero.replace(/\D/g, ''))) avisos.push('Es una línea de servicios con precio aparte: la llamada se cobra más cara.')
  return ficha('telefono', 'Un número para llamar', crudo, {
    datos: filasDeNumero(numero),
    avisos,
    consejo: 'SafeLink no llama. Si no conocés el número, buscalo antes de llamar.',
    copiar: numero ? { rotulo: 'Copiar el número', valor: numero } : null,
  })
}

function leerCorreo(crudo, esquema) {
  let para
  let asunto
  let cuerpo
  if (esquema === 'mailto') {
    const [direccion, consulta = ''] = crudo.slice(7).split('?')
    const parametros = new URLSearchParams(consulta)
    para = decodificar(direccion)
    asunto = parametros.get('subject') ?? ''
    cuerpo = parametros.get('body') ?? ''
  } else {
    const datos = campos(crudo.slice(7))
    para = primero(datos.TO) ?? ''
    asunto = primero(datos.SUB) ?? ''
    cuerpo = primero(datos.BODY) ?? ''
  }
  return ficha('correo', 'Un correo para mandar', crudo, {
    datos: [
      ['Para', para || 'Sin dirección'],
      ...(asunto ? [['Asunto', asunto]] : []),
      ...(cuerpo ? [['Texto', cuerpo]] : []),
    ],
    consejo: 'SafeLink no manda el correo. Si te pide mandar datos o una clave, no lo hagas.',
    copiar: para ? { rotulo: 'Copiar la dirección', valor: para } : null,
  })
}

function leerUbicacion(crudo) {
  const [coordenadas, consulta = ''] = crudo.slice(4).split('?')
  const [lat, lng] = coordenadas.split(',').map(Number)
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return sinVerificar(crudo, 'Parece una ubicación, pero las coordenadas no son válidas', `${NO_VERIFICABLE}: las coordenadas no existen.`)
  }
  const lugar = new URLSearchParams(consulta).get('q')
  return ficha('ubicacion', 'Una ubicación', crudo, {
    datos: [['Coordenadas', `${lat}, ${lng}`], ...(lugar ? [['Lugar', lugar]] : [])],
    consejo: 'SafeLink no abre el mapa por vos.',
    copiar: { rotulo: 'Copiar la ubicación', valor: `${lat}, ${lng}` },
  })
}

function lineasVcard(texto) {
  return texto.replace(/\r?\n[ \t]/g, '').split(/\r?\n/)
}

function valoresVcard(lineas, clave) {
  return lineas
    .filter((linea) => {
      const nombre = linea.slice(0, linea.indexOf(':')).split(';')[0].toUpperCase()
      return nombre === clave || nombre.endsWith(`.${clave}`)
    })
    .map((linea) => linea.slice(linea.indexOf(':') + 1).replace(/\\([,;\\])/g, '$1').replace(/\\n/gi, ' ').trim())
    .filter(Boolean)
}

function contacto(crudo, { nombre, organizacion, telefonos, correos, sitios, direccion }) {
  const datos = [['Nombre', nombre || 'Sin nombre']]
  if (organizacion) datos.push(['Empresa', organizacion])
  for (const telefono of telefonos) datos.push(['Teléfono', telefono])
  for (const correo of correos) datos.push(['Correo', correo])
  for (const sitio of sitios) datos.push(['Sitio', sitio])
  if (direccion) datos.push(['Dirección', direccion])
  const marca = marcaEnTexto([nombre, organizacion].filter(Boolean).join(' '))
  return ficha('contacto', 'Un contacto para guardar', crudo, {
    datos,
    nota: marca ? `Dice ser de ${marca.nombre}, pero cualquiera puede ponerle ese nombre a un contacto. Buscá el número en el sitio oficial.` : null,
    consejo: 'SafeLink no lo guarda en tu agenda. Un contacto con el nombre de un banco o un organismo puede ser falso.',
    enlace: sitios.find((sitio) => /^https?:\/\//i.test(sitio)) ?? null,
    copiar: telefonos[0] ? { rotulo: 'Copiar el teléfono', valor: telefonos[0] } : null,
  })
}

function leerVcard(crudo) {
  const lineas = lineasVcard(crudo)
  const nombre = valoresVcard(lineas, 'FN')[0] ?? valoresVcard(lineas, 'N')[0]?.split(';').filter(Boolean).reverse().join(' ')
  return contacto(crudo, {
    nombre,
    organizacion: valoresVcard(lineas, 'ORG')[0]?.replace(/;/g, ' ').trim(),
    telefonos: valoresVcard(lineas, 'TEL'),
    correos: valoresVcard(lineas, 'EMAIL'),
    sitios: valoresVcard(lineas, 'URL'),
    direccion: valoresVcard(lineas, 'ADR')[0]?.split(';').filter(Boolean).join(', '),
  })
}

function leerMecard(crudo) {
  const datos = campos(crudo.slice(7))
  const nombre = primero(datos.N)?.split(',').filter(Boolean).reverse().join(' ')
  return contacto(crudo, {
    nombre,
    organizacion: primero(datos.ORG),
    telefonos: todos(datos.TEL),
    correos: todos(datos.EMAIL),
    sitios: todos(datos.URL),
    direccion: primero(datos.ADR),
  })
}

function fechaDeEvento(valor) {
  const partes = String(valor ?? '').match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/)
  if (!partes) return null
  const [, ano, mes, dia, hora = '00', minutos = '00'] = partes
  const fecha = new Date(Number(ano), Number(mes) - 1, Number(dia), Number(hora), Number(minutos))
  return Number.isNaN(fecha.getTime()) ? null : { fecha, conHora: Boolean(partes[4]) }
}

function leerEvento(crudo) {
  const lineas = lineasVcard(crudo)
  const datos = [['Evento', valoresVcard(lineas, 'SUMMARY')[0] ?? 'Sin nombre']]
  const inicio = valoresVcard(lineas, 'DTSTART')[0]
  const lugar = valoresVcard(lineas, 'LOCATION')[0]
  const cuando = fechaDeEvento(inicio)
  if (cuando) {
    const opciones = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', ...(cuando.conHora ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } : {}) }
    datos.push(['Empieza', cuando.fecha.toLocaleDateString('es-AR', opciones)])
  } else if (inicio) datos.push(['Empieza', inicio])
  if (lugar) datos.push(['Lugar', lugar])
  const adentro = [...valoresVcard(lineas, 'URL'), ...valoresVcard(lineas, 'DESCRIPTION'), lugar ?? ''].join(' ')
  return ficha('evento', 'Un evento para el calendario', crudo, {
    datos,
    fecha: cuando?.fecha ?? null,
    consejo: 'SafeLink no lo agrega a tu calendario. Los avisos falsos también llegan como eventos con un enlace adentro.',
    enlace: adentro.match(ENLACE_EN_TEXTO)?.[0] ?? null,
  })
}

function parametrosDe(crudo) {
  const corte = crudo.indexOf('?')
  return new URLSearchParams(corte === -1 ? '' : crudo.slice(corte + 1))
}

function leerVinculo(crudo, vinculo) {
  return ficha('vincula', `Un código que conecta tu ${vinculo.app}`, crudo, {
    app: vinculo.app,
    datos: [['Cuenta', `La tuya de ${vinculo.app}`], ['La abre en', 'El aparato de quien armó el código']],
    avisos: [vinculo.texto],
    nivel: 'rojo',
    consejo: vinculo.consejo,
  })
}

function leerLlave(crudo, esquema) {
  if (esquema === 'fido') {
    return ficha('llave', 'Una llave para entrar a una cuenta', crudo, {
      datos: [['Sirve para', 'Entrar a una cuenta desde otra pantalla con tu celular']],
      avisos: ['Si no sos vos quien está entrando ahora mismo en esa pantalla, estás abriéndole tu cuenta a otra persona.'],
      consejo: 'Usalo solo si vos estás entrando a tu cuenta en este momento. Si te lo mandaron, no sigas.',
    })
  }
  const varias = esquema === 'otpauth-migration'
  const [servicioEnRuta, cuentaEnRuta] = decodificar(crudo.split('?')[0].replace(/^otpauth:\/\/\w+\//i, '')).split(':')
  const servicio = parametrosDe(crudo).get('issuer') || (cuentaEnRuta ? servicioEnRuta : '')
  const cuenta = (cuentaEnRuta ?? servicioEnRuta ?? '').trim()
  return ficha('llave', varias ? 'Todas tus llaves de verificación' : 'La llave de tu verificación en dos pasos', crudo, {
    datos: varias ? [['Trae', 'Las cuentas que tenés en tu app de códigos']] : [['Servicio', servicio || 'No figura en el código'], ...(cuenta ? [['Cuenta', cuenta]] : [])],
    avisos: ['Quien tenga este código puede generar los mismos números de seguridad que vos.'],
    consejo: 'No se lo mandes a nadie ni lo dejes en una foto. Cargalo solo en tu app de códigos, y solo si lo pediste vos recién.',
  })
}

function leerBilletera(crudo) {
  return ficha('vincula', 'Un código que conecta tu billetera', crudo, {
    app: 'billetera',
    datos: [['Conecta', 'Tu billetera de criptomonedas con un sitio']],
    avisos: ['Un sitio conectado a tu billetera puede pedirte que firmes algo que la vacía.'],
    consejo: 'Seguí solo si vos abriste ese sitio y lo conocés. Si te lo mandaron, no lo escanees con tu billetera.',
  })
}

function leerLinea(crudo) {
  const servidor = crudo.split('$')[1] ?? ''
  return ficha('linea', 'Una línea de celular (eSIM)', crudo, {
    datos: [['Sirve para', 'Instalar una línea en un celular'], ...(servidor ? [['La entrega', servidor]] : [])],
    avisos: ['Si es de tu línea, quien use este código se queda con tu número y recibe tus llamadas y tus códigos.'],
    consejo: 'Usalo solo si te lo dio tu compañía de celular, y no se lo mandes a nadie.',
  })
}

function leerInstalador(crudo) {
  const manifiesto = parametrosDe(crudo).get('url')
  return ficha('instala', 'Un código que instala una app', crudo, {
    datos: [['Instala en', 'Un iPhone, por fuera del App Store'], ...(manifiesto ? [['Desde', manifiesto]] : [])],
    avisos: ['Instala una app por fuera de la tienda oficial, sin que nadie la haya revisado.'],
    nivel: 'rojo',
    consejo: 'No lo abras con otra app. Las apps se bajan del App Store o del Play Store.',
  })
}

function leerConfiguracion(crudo) {
  return ficha('instala', 'Un código que configura el celular', crudo, {
    datos: [['Sirve para', 'Que otra persona administre el celular a distancia']],
    avisos: ['Así preparan las empresas los celulares de sus empleados: quien armó el código puede ver, borrar e instalar lo que quiera.'],
    nivel: 'rojo',
    consejo: 'No lo uses en tu celular, y menos si te hicieron borrarlo todo antes.',
  })
}

function leerTienda(crudo) {
  const app = parametrosDe(crudo).get('id')
  if (!app) return null
  return ficha('app', 'Una app de Play Store', crudo, {
    datos: [['App', app]],
    consejo: 'SafeLink no la instala. Antes de bajarla, mirá quién la hizo, cuántas descargas tiene y qué dicen los comentarios.',
    enlace: `https://play.google.com/store/apps/details?id=${encodeURIComponent(app)}`,
  })
}

function leerIntento(crudo) {
  const [destino, orden = ''] = crudo.slice('intent:'.length).split('#Intent;')
  const campo = (nombre) => orden.split(';').find((parte) => parte.startsWith(`${nombre}=`))?.slice(nombre.length + 1) ?? null
  const respaldo = campo('S.browser_fallback_url')
  const esquema = campo('scheme')
  const enlace = respaldo ? decodificar(respaldo) : /^https?$/i.test(esquema ?? '') ? `${esquema}:${destino}` : null
  const app = campo('package')
  return {
    ...sinVerificar(crudo, 'Un código que abre otra app', `${NO_VERIFICABLE}: abre una app de tu celular sin pasar por el navegador. Si no sabés cuál es, no sigas.`),
    tipo: 'app',
    datos: [['Abre', app || `${esquema || 'intent'}:`]],
    enlace: enlace && /^https?:\/\//i.test(enlace) ? enlace : null,
  }
}

function comoWeb(crudo, esquema) {
  const parametros = parametrosDe(crudo)
  if (esquema === 'whatsapp' && /^whatsapp:\/\/send\b/i.test(crudo) && parametros.get('phone')) {
    const texto = parametros.get('text')
    return `https://wa.me/${parametros.get('phone').replace(/\D/g, '')}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`
  }
  if (esquema === 'tg' && /^tg:\/\/resolve\b/i.test(crudo) && parametros.get('domain')) return `https://t.me/${encodeURIComponent(parametros.get('domain'))}`
  return null
}

function web(crudo) {
  const texto = crudo.trim()
  if (!texto || /\s/.test(texto)) return null
  const local = analizar(texto)
  if (!local) return null
  if (local.sinFormato && !/^https?:/i.test(texto) && !local.host.includes('.')) return null
  return { tipo: 'web', valor: texto, invisibles: INVISIBLES.test(texto), local, crudo }
}

function leerTexto(crudo, limpio) {
  const enlace = limpio.match(ENLACE_EN_TEXTO)?.[0] ?? null
  return ficha('texto', 'Un texto, no una dirección web', crudo, {
    enlace,
    copiar: { rotulo: 'Copiar el texto', valor: limpio },
  })
}

function leerSuelto(crudo, limpio) {
  if (/^\{[\s\S]*"android\.app\.extra\.PROVISIONING_/.test(limpio)) return leerConfiguracion(crudo)
  if (/^\{/.test(limpio)) return leerTexto(crudo, limpio)
  const numero = limpio.replace(/[\s-]/g, '')
  if (/^\d{22}$/.test(numero)) return leerCuenta(crudo, numero)
  const moneda = BILLETERAS.find(([, forma]) => forma.test(limpio))?.[0]
  return moneda ? cripto(crudo, moneda, limpio) : null
}

const LECTORES = {
  wifi: leerWifi,
  mailto: leerCorreo,
  matmsg: leerCorreo,
  tel: leerTelefono,
  sms: leerSms,
  smsto: leerSms,
  mmsto: leerSms,
  geo: leerUbicacion,
  mecard: leerMecard,
  otpauth: leerLlave,
  'otpauth-migration': leerLlave,
  fido: leerLlave,
  wc: leerBilletera,
  lpa: leerLinea,
  'itms-services': leerInstalador,
  market: leerTienda,
  intent: leerIntento,
}

export function leerQr(valor) {
  const crudo = typeof valor === 'string' ? valor : ''
  if (!crudo.trim()) return sinVerificar(crudo, 'El código está vacío', `${NO_VERIFICABLE}: el código no trae nada.`)
  if (BINARIO.test(crudo)) {
    return sinVerificar(crudo, 'El código trae datos que no son texto', `${NO_VERIFICABLE}: no es un formato que conozcamos.`)
  }

  const limpio = crudo.trim()
  const esquema = limpio.match(/^([a-z][a-z0-9+.-]*):/i)?.[1]?.toLowerCase()

  if (/^000201/.test(limpio)) return leerPago(limpio)

  if (!esquema || esquema === 'http' || esquema === 'https') {
    const vinculo = esquema ? null : vinculoDe(limpio)
    if (vinculo) return leerVinculo(crudo, vinculo)
    return leerSuelto(crudo, limpio) ?? web(limpio) ?? leerTexto(crudo, limpio)
  }

  const vinculo = vinculoDe(limpio)
  if (vinculo) return leerVinculo(crudo, vinculo)
  const direccion = comoWeb(limpio, esquema)
  if (direccion) return { ...web(direccion), crudo }
  if (esquema === 'begin' && /^begin:vcard/i.test(limpio)) return leerVcard(limpio)
  if (esquema === 'begin' && /^begin:v(?:event|calendar)/i.test(limpio)) return leerEvento(limpio)
  if (esquema in MONEDAS_CRIPTO) return leerCripto(limpio, esquema)
  const leido = LECTORES[esquema]?.(limpio, esquema)
  if (leido) return leido

  if (esquema === 'javascript' || esquema === 'vbscript' || esquema === 'data' || esquema === 'file') {
    return ficha('peligro', 'Un código que intenta ejecutar algo', crudo, {
      datos: [['Empieza con', `${esquema}:`]],
      avisos: ['Un QR común abre una dirección o muestra un dato. Este intenta ejecutar código.'],
      nivel: 'rojo',
      consejo: 'No lo abras con otra app.',
    })
  }

  if (/^[a-z][a-z0-9+.-]*:\s/i.test(limpio) || /\s/.test(limpio.slice(0, 40))) return leerTexto(crudo, limpio)

  return {
    ...sinVerificar(
      crudo,
      'Un código que abre otra app',
      `${NO_VERIFICABLE}: no es una página web, así que SafeLink no lo puede revisar. Si no sabés qué app abre, no sigas.`,
    ),
    tipo: 'app',
    datos: [['Abre', `${esquema}:`]],
  }
}

const SECRETOS = /((?:^|[?&])(?:secret|token|data)=)[^&#]+/gi

export function crudoParaVer(crudo) {
  const texto = String(crudo ?? '')
  const tapado = /^otpauth/i.test(texto.trim()) ? texto.replace(SECRETOS, '$1••••••') : texto
  return [...tapado]
    .map((letra) => (INVISIBLES.test(letra) ? `⟨U+${letra.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}⟩` : letra))
    .join('')
}

const PESO_DE = { rojo: 60, amarillo: 28, gris: 0 }

export function resultadoDeQr(leido) {
  if (!leido?.nivel) return null
  const { nivel, avisos, tipo } = leido
  const motivos = avisos.length ? avisos : [leido.consejo].filter(Boolean)
  return {
    nivel,
    contenido: 'qr',
    dominio: '',
    puntuacion: PESO_DE[nivel],
    sinVerificar: nivel === 'gris',
    motivos,
    senales: motivos.map((texto) =>
      nuevaSenal({ id: `qr_${tipo}`, grupo: 'qr', peso: PESO_DE[nivel], texto, fuerza: nivel === 'rojo' ? 'fuerte' : nivel === 'amarillo' ? 'media' : 'debil' }),
    ),
    consejo: avisos.length ? leido.consejo : null,
    titulo: leido.titulo,
  }
}

export function codigoPeligroso(codigos) {
  for (const { texto } of codigos ?? []) {
    const leido = leerQr(texto)
    const deApp = leido.tipo === 'web' ? vinculoDe(leido.valor) : null
    if (deApp) return { app: deApp.app, texto: `Trae un código QR que conecta tu cuenta de ${deApp.app} con otro aparato. No lo escanees: le abre tu cuenta a quien lo mandó.` }
    if (leido.tipo === 'vincula' && leido.nivel === 'rojo') {
      return { app: leido.app, texto: `Trae un código QR que conecta tu cuenta de ${leido.app} con otro aparato. No lo escanees: le abre tu cuenta a quien lo mandó.` }
    }
    if (leido.nivel === 'rojo') return { app: null, texto: `Trae ${leido.titulo.charAt(0).toLowerCase()}${leido.titulo.slice(1)} en un QR. ${leido.avisos[0]}` }
  }
  return null
}
