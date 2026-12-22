import { MARCAS, marcaEnTexto } from './marcas.js'
import { nuevaSenal } from './puntaje.js'
import { ENTIDAD, REGLAS } from './reglasEngano.js'
import { aplanar, oracionEn, tramoOriginal } from './textoPlano.js'
import { telefonosDeAfuera, traeCbu } from './telefonos.js'

export const LARGO_MAXIMO = 12000
const LARGO_CORTE = 260
const MARCAS_POR_REGLA = 3

const NIEGA = /(?<![a-z])(?:no|nunca|jamas|ni|tampoco|never|not|(?:do|wo|did)n.?t)(?![a-z])/
const NIEGA_PEGADO = /(?<![a-z])sin (?:que )?(?:me |te |nos |se )?$/
const NO_NIEGA = /(?<![a-z])(?:(?:para que|asi|para) no(?: (?:me|te|se|la|lo|los|las|nos|le|les))?(?: [a-z]+)?|no (?:dudes|dude|te olvides|se olvide|olvides|olvide|demores|demore|dejes de|deje de|tardes|tarde|pierdas|pierda|esperes|espere|te preocupes|se preocupe|puedo|pude|pudo|pudimos|pudieron|fue posible|tengo|me|se|hay|es|esta|anda|funciona|llego|te|le|quedar|perder|estoy|tenes|tiene)|si no|sino|sin (?:falta|costo|cargo|requisitos|veraz|problema)|no(?=\s*[,:]))(?![a-z])/g

function negado(plano, inicio) {
  const oracion = oracionEn(plano, inicio)
  const antes = plano.slice(Math.max(oracion.inicio, inicio - 45), inicio).replace(NO_NIEGA, ' ')
  const tramo = antes.split(/(?<![a-z])(?:pero|aunque|entonces|asi que|por eso|porque)(?![a-z])|[,:]/).at(-1)
  return NIEGA.test(tramo) || NIEGA_PEGADO.test(antes)
}

function esExcepcion(regla, plano, inicio, fin) {
  if (!regla.salvo) return false
  const oracion = oracionEn(plano, inicio)
  const desde = Math.max(oracion.inicio, inicio - 60)
  const hasta = Math.min(Math.max(oracion.fin, fin), fin + 60)
  return regla.salvo.test(plano.slice(desde, hasta))
}

const NOMBRE_DE_CUENTA = /(?<![a-z0-9])alias(?![a-z0-9])[^a-z0-9\n]{0,3}(?:(?:es|nuevo|mio)[ :]{1,2})?([a-z0-9]+(?:[.-][a-z0-9]+)+)|(?<![a-z0-9.-])([a-z0-9-]+(?:\.[a-z0-9-]+){2,})(?![a-z0-9])/g

function nombresDeCuenta(plano) {
  return [...plano.matchAll(NOMBRE_DE_CUENTA)].map((uno) => {
    const nombre = uno[1] ?? uno[2]
    const inicio = uno.index + uno[0].lastIndexOf(nombre)
    return { inicio, fin: inicio + nombre.length }
  })
}

function buscar(regla, plano, nombres) {
  if ((regla.con && !regla.con.test(plano)) || regla.sin?.test(plano)) return []
  const hallados = []
  for (const expresion of regla.patrones) {
    for (const uno of plano.matchAll(expresion)) {
      const inicio = uno.index
      const fin = inicio + uno[0].length
      if (fin - inicio > LARGO_CORTE) continue
      if (nombres.some((nombre) => inicio >= nombre.inicio && fin <= nombre.fin)) continue
      if (regla.pide && negado(plano, inicio)) continue
      if (esExcepcion(regla, plano, inicio, fin)) continue
      if (hallados.some((otro) => inicio < otro.fin && fin > otro.inicio)) continue
      hallados.push({ inicio, fin })
    }
  }
  return hallados.sort((a, b) => a.inicio - b.inicio)
}

const NUMERO_DE_CODIGO = /(?<![a-z])(?:codigo|clave|token|pin)(?![a-z])[^.!?\n]{0,60}(?<![\d,$])[a-z]{0,2}-?\d{3,4}[ -]?\d{0,4}(?![\d,])|(?<![\d,$])\d{4,8} es (?:tu|su|el) (?:codigo|clave|token|pin)/
const NO_COMPARTIR = /(?<![a-z])(?:no|nunca|jamas) (?:se )?(?:lo |la )?(?:compartas|comparta|reveles|revele|pases|pase|digas|diga|reenvies|des)(?![a-z])/
const CODIGO_TUYO = /(?<![a-z])(?:tu|su) (?:codigo|clave|token|pin)(?![a-z])[^.!?\n]{0,60}(?:es|:) ?[a-z]{0,2}-?\d{3,8}/

export function traeCodigoPropio(plano) {
  return NUMERO_DE_CODIGO.test(plano) && (CODIGO_TUYO.test(plano) || NO_COMPARTIR.test(plano))
}

const PALABRA_SENSIBLE = /^(?:codigos?|claves?|contrasenas?|cuentas?|tarjetas?|bancos?|transfer\w*|deposit\w*|premios?|ganaste|gratis|urgente|whatsapp|dolares|plata|dinero|token|pin|prestamos?|credito|bitcoin|crypto|sorteo|verific\w*|confirm\w*|bloque\w*|suspend\w*)$/

const CEBOS = ['premio', 'bono', 'trabajo', 'inversion', 'prestamo']
const EXCUSAS = ['msj_paquete', 'msj_valijas', 'msj_venta_falsa', 'msj_herencia', 'msj_ganancia_ajena', 'msj_amenaza', 'msj_voto', 'msj_premio', 'msj_bono', 'msj_trabajo', 'msj_trabajo_facil', 'msj_inversion', 'msj_inversion_segura', 'msj_prestamo']
const PIDEN_PLATA = ['msj_pide_plata', 'msj_sena', 'msj_transferir', 'msj_pagar', 'msj_paga_antes']
const PIDEN_DATOS = ['msj_pide_identidad', 'msj_datos_por_enlace', 'msj_carga_clave', 'msj_carga_tarjeta', 'msj_pide_codigo_suelto', 'msj_pide_clave_suelta', 'msj_pide_clave', 'msj_pide_tarjeta']

const TE_CONTRATAN = /(?<![a-z])(?:(?:vimos|recibimos|evaluamos|revisamos|nos (?:gusto|intereso)) (?:tu|su) (?:cv|curriculum|perfil)|(?:quedaste|fuiste|has sido|quedo) (?:pre)?seleccionad[oa]|queremos que (?:arranques|empieces|comiences)|(?:tu|su) (?:alta laboral|legajo|primer sueldo))(?![a-z])/
const DESDE_OTRO_TELEFONO = ['msj_numero_nuevo', 'msj_escribir_a_otro', 'msj_sin_celular', 'msj_adivina']

const COMBINACIONES = [
  {
    id: 'msj_cuento_del_familiar',
    peso: 40,
    fuerte: true,
    texto: 'Dice ser alguien conocido desde otro número y te pide plata. Es el cuento del familiar: llamalo al número de siempre antes de transferir.',
    si: (m) => m.plata && m.tiene(...DESDE_OTRO_TELEFONO),
    reune: [...DESDE_OTRO_TELEFONO, 'msj_conocido', ...PIDEN_PLATA],
  },
  {
    id: 'msj_conocido_pide_plata',
    peso: 14,
    texto: 'Se presenta como alguien que conocés y te pide plata. Llamalo al número de siempre antes de mandar nada.',
    si: (m) => m.plata && m.tiene('msj_conocido') && !m.tiene(...DESDE_OTRO_TELEFONO),
    reune: ['msj_conocido', ...PIDEN_PLATA],
  },
  {
    id: 'msj_favor_sospechoso',
    peso: 16,
    texto: 'Alguien que dice ser conocido te cuenta un problema y te pide ayuda. El pedido de plata suele venir después: llamalo antes de seguir.',
    si: (m) => !m.plata && m.tiene('msj_pide_ayuda') && (m.historia('familiar') || m.historia('valijas') || m.historia('emergencia')),
    reune: ['msj_conocido', 'msj_pide_ayuda'],
  },
  {
    id: 'msj_gastos_para_liberar',
    peso: 30,
    fuerte: true,
    texto: 'Te cuenta que hay plata o regalos esperándote y te pide pagar para recibirlos. Es una estafa.',
    si: (m) => (m.historia('valijas') || m.historia('herencia')) && (m.plata || m.datos),
    reune: ['msj_valijas', 'msj_herencia', ...PIDEN_PLATA],
  },
  {
    id: 'msj_falso_jefe',
    peso: 40,
    fuerte: true,
    texto: 'Se hace pasar por un jefe para que mandes plata. Confirmalo en persona o llamando al teléfono de siempre.',
    si: (m) => m.historia('jefe') && (m.plata || m.tiene('msj_tarjetas_regalo')),
    reune: ['msj_jefe', ...PIDEN_PLATA],
  },
  {
    id: 'msj_plata_en_secreto',
    peso: 34,
    fuerte: true,
    texto: 'Te pide plata, te apura y no quiere que lo cuentes. Es el truco para que nadie te frene.',
    si: (m) => m.plata && m.tiene('msj_secreto') && (m.tiene('msj_apuro') || m.historia('emergencia')),
    reune: ['msj_secreto', ...PIDEN_PLATA],
  },
  {
    id: 'msj_plata_por_emergencia',
    pide: 'plata',
    peso: 18,
    texto: 'Te pide plata por una emergencia. Aunque el mensaje te preocupe, primero llamá a esa persona o a alguien que esté con ella.',
    si: (m) => m.plata && m.historia('emergencia') && !m.historia('familiar'),
    reune: ['msj_emergencia', ...PIDEN_PLATA],
  },
  {
    id: 'msj_dolares_robados',
    peso: 30,
    fuerte: true,
    pide: 'plata',
    texto: 'Ofrece dólares y quiere la transferencia ya. Es la estafa de las cuentas de WhatsApp robadas: llamá a esa persona antes de contestar.',
    si: (m) => m.historia('dolares') && (m.plata || m.tiene('msj_apuro') || /(?<![a-z])(?:necesito|dame|preciso) (?:los|la) (?:pesos|plata)|cara (?:grande|chica)|transferencia/.test(m.plano)),
    reune: ['msj_dolares', ...PIDEN_PLATA],
  },
  {
    id: 'msj_devolucion_falsa',
    peso: 26,
    fuerte: true,
    texto: 'Dice que te mandó plata de más y te apura para que la devuelvas. Entrá vos a tu cuenta: si no está acreditada, el comprobante es falso.',
    si: (m) => m.historia('devolucion') && (m.tiene('msj_apuro', 'msj_amenaza', 'msj_secreto') || m.enlace === 'ajeno'),
    reune: ['msj_te_transferi_de_mas', ...PIDEN_PLATA],
  },
  {
    id: 'msj_promete_plata_por_datos',
    peso: 34,
    fuerte: true,
    texto: 'Te promete plata o un premio a cambio de tus datos. Es el anzuelo: nadie los necesita para darte algo que ya es tuyo.',
    si: (m) => m.cebo && m.datos,
    reune: ['msj_premio', 'msj_bono', 'msj_prestamo', 'msj_trabajo', 'msj_inversion'],
  },
  {
    id: 'msj_promete_y_pide',
    peso: 34,
    fuerte: true,
    texto: 'Promete plata fácil, pero primero la ponés vos. Es una estafa.',
    si: (m) => m.cebo && !m.datos && m.plata && !m.historia('adelanto'),
    reune: ['msj_premio', 'msj_bono', 'msj_prestamo', 'msj_trabajo', 'msj_inversion', ...PIDEN_PLATA],
  },
  {
    id: 'msj_trabajo_que_cobra',
    peso: 24,
    texto: 'Te habla de un trabajo y te pide plata para empezar. Un trabajo de verdad no te cobra el uniforme, el curso ni los papeles.',
    si: (m) => m.plata && !m.historia('trabajo') && TE_CONTRATAN.test(m.plano),
    reune: PIDEN_PLATA,
  },
  {
    id: 'msj_falsa_entidad',
    peso: 34,
    fuerte: true,
    texto: 'Dice ser de una entidad y te pide datos o plata. Cortá y llamá vos al número oficial.',
    si: (m) => m.historia('entidad') && (m.tiene('msj_pide_clave_suelta', 'msj_pide_codigo_suelto', 'msj_pide_tarjeta') || ((m.datos || m.plata) && m.tiene('msj_apuro', 'msj_amenaza', 'msj_secreto', 'msj_no_llames'))),
    reune: ['msj_dice_ser'],
  },
  {
    id: 'msj_clave_con_miedo',
    peso: 28,
    fuerte: true,
    texto: 'Te asusta para que entregues una clave o un código. Ninguna empresa los necesita para resolver un problema tuyo.',
    si: (m) => !m.historia('entidad') && m.tiene('msj_pide_clave_suelta', 'msj_pide_codigo_suelto') && m.tiene('msj_amenaza'),
    reune: ['msj_amenaza'],
  },
  {
    id: 'msj_entidad_pide_datos',
    peso: 12,
    texto: 'Nombra a una entidad conocida y te pide datos. Si hace falta de verdad, vas a poder hacerlo entrando vos a la app o al sitio oficial.',
    si: (m) => m.datos && m.enlace === 'ninguno' && !m.porLaApp && !m.historia('entidad') && NOMBRA_ENTIDAD.test(m.plano),
    reune: [],
  },
  {
    id: 'msj_comprador_pide_datos',
    peso: 14,
    texto: 'Te escribe por algo que publicaste y te pide datos o documentos. Para comprar o alquilar no hacen falta antes de verse.',
    si: (m) => m.datos && /(?<![a-z])(?:que (?:publicaste|publico|tenes publicad[oa]|vendes|alquilas|tenes en venta)|(?:tu|su) (?:publicacion|aviso)|marketplace)(?![a-z])/.test(m.plano),
    reune: [],
  },
  {
    id: 'msj_datos_a_un_enlace',
    peso: 8,
    texto: 'Te hace cargar datos en un enlace que no reconocemos como oficial. Entrá vos al sitio de siempre.',
    si: (m) => m.enlace === 'ajeno' && !m.marca && m.tiene('msj_datos_por_enlace', 'msj_carga_clave', 'msj_carga_tarjeta') && !m.tiene(...EXCUSAS) && !m.tiene('msj_apuro'),
    reune: [],
  },
  {
    id: 'msj_deuda_a_un_alias',
    peso: 34,
    fuerte: true,
    texto: 'Te asusta con una deuda para que transfieras a un alias o a un CBU. Las empresas cobran por su sitio o su app, no a una cuenta que llega por mensaje.',
    si: (m) => m.tiene('msj_amenaza') && m.plata && m.cuenta && m.enlace !== 'oficial',
    reune: ['msj_amenaza', ...PIDEN_PLATA],
  },
  {
    id: 'msj_excusa_y_enlace',
    peso: 18,
    texto: 'Usa una excusa para que toques un enlace que no reconocemos como oficial. Entrá vos al sitio o a la app de siempre.',
    si: (m) => m.enlace === 'ajeno' && !m.marca && (m.tiene(...EXCUSAS) || (m.tiene('msj_apuro') && (m.datos || m.plata))),
    reune: [],
  },
  {
    id: 'msj_trabajo_por_chat',
    peso: 16,
    texto: 'Una empresa real no contrata por el chat de un número desconocido.',
    si: (m) => m.historia('trabajo') && m.tiene('msj_ir_a_otro_canal', 'msj_numero_de_afuera'),
    reune: ['msj_ir_a_otro_canal'],
  },
]

const ACOMPANAN = new Set(['msj_pide_ayuda', 'msj_conocido', 'msj_sin_celular', 'msj_formulario', 'msj_apuro', 'msj_no_llames', 'msj_jefe', 'msj_ir_a_otro_canal', 'msj_emergencia', 'msj_pide_cuenta', 'msj_pagar', 'msj_secreto'])
const SE_CALMAN_CON_ENLACE_OFICIAL = new Set([
  'msj_apuro', 'msj_amenaza', 'msj_datos_por_enlace', 'msj_carga_clave', 'msj_carga_tarjeta', 'msj_pagar', 'msj_paquete', 'msj_bono', 'msj_premio',
  'msj_prestamo', 'msj_dice_ser', 'msj_ir_a_otro_canal', 'msj_transferir', 'msj_instalar',
])
const NOTAS = new Set(['msj_pide_cuenta'])

export const NOTA_CODIGO = 'Trae un código para vos. No se lo pases a nadie, aunque te lo pida alguien que dice ser del banco, de WhatsApp o de tu familia.'

export const NOMBRE_PEDIDO = {
  codigo: 'Te pide un código',
  clave: 'Te pide una clave',
  tarjeta: 'Te pide datos de tu tarjeta',
  control: 'Quiere manejar tu aparato',
  cuenta: 'Te pide prestada tu cuenta',
  plata: 'Te pide plata',
  datos: 'Te pide tus datos',
}
const ORDEN_PEDIDO = Object.keys(NOMBRE_PEDIDO)

export function pedidosDe(resultado) {
  const pide = new Set(resultado?.pide ?? [])
  return ORDEN_PEDIDO.filter((id) => pide.has(id)).map((id) => ({ id, texto: NOMBRE_PEDIDO[id] }))
}

export function tipoDeEnlaces(enlaces, esOficial) {
  if (!enlaces?.length) return 'ninguno'
  return enlaces.every(esOficial) ? 'oficial' : 'ajeno'
}

const SOLO_DE_PASO = new Set(['whatsapp', 'instagram', 'facebook', 'google', 'telegram', 'tiktok', 'linkedin', 'mercadopago', 'modo', 'discord', 'steam', 'apple', 'microsoft'])
const PRESENTACION = [
  /^(?:hola[,! ]*)?([^~¦:\n]{2,34}?)(?: ?[:|·]| - | (?:te|le|les) (?:informa|avisa|comunica|escribe|contacta)(?:mos)?(?![a-z])| informa(?![a-z]))/,
  /(?<![a-z])(?:soy|somos|habl[oa]|(?:te|le) (?:habl[oa]|escrib[oe]|escribimos|hablamos|contactamos|llamo|llamamos)|me comunico|nos comunicamos|en nombre|de parte|(?:equipo|area|sector|soporte|seguridad|atencion al cliente) (?:de|del))[^.!?~\n]{0,45}?(?:de|del|la|el) ([^.!?~\n]{2,30})/,
  /(?<![a-z])(?:tu|su) (?:cuenta|tarjeta|usuario|clave|token|home banking|suscripcion|linea|paquete|envio|perfil|compra|pedido)(?: \w+)? (?:de|del|en) ([^.!?~\n]{2,24})/,
]
const FIRMA = /(?:^|\n|[.!] )(?:atte |atentamente,? |saludos,? |equipo (?:de )?)?([^.!?~¦:\n]{2,30})$/

const NOMBRA_AL_PASAR = /(?<![a-z])(?:(?<!gracias )por|en|desde|con|a|al|vi|mira|mire)(?![a-z])/

function marcaEnTramo(tramo) {
  const nombrada = marcaEnTexto(tramo)
  if (nombrada) return nombrada
  const limpio = tramo.trim()
  const comun = MARCAS.find((marca) => marca.comunes.includes(limpio))
  return comun ? { marca: comun.id, nombre: comun.nombre, oficial: comun.principal } : null
}

export function marcaQueDiceSer(plano, conExcusa = false) {
  const firma = plano.match(FIRMA)?.[1] ?? ''
  const tramos = PRESENTACION.map((expresion) => plano.match(expresion)?.[1] ?? '')
  if (!NOMBRA_AL_PASAR.test(firma)) tramos.push(firma)
  for (const tramo of tramos) {
    const marca = marcaEnTramo(tramo)
    if (marca) return marca
  }
  const nombrada = conExcusa ? marcaEnTexto(plano) : null
  return nombrada && !SOLO_DE_PASO.has(nombrada.marca) ? nombrada : null
}

const FUERZA = { fuerte: 0, media: 1, debil: 2 }
const porImportancia = (a, b) => (FUERZA[a.fuerza] ?? 3) - (FUERZA[b.fuerza] ?? 3) || b.peso - a.peso

const SI_NO_FUISTE = /(?<![a-z])si (?:(?:vos|usted|tu) )?no (?:(?:fuiste|fue|eras|era) (?:vos|usted|tu)|(?:lo |la )?(?:pediste|pidio|solicitaste|solicito|hiciste|hizo|reconoces|reconoce|realizaste|realizo|esperabas|esperaba)|sos vos|es usted)[^.!?\n]{0,70}?(?:(?:ignor|desestim|descart|omit)\w+|no (?:hagas|haga|tenes que hacer|tiene que hacer|hace falta|es necesario|necesitas)(?![a-z]))/g
const VENCE_EL_ENLACE = /proxim|dentro de|vence|expira|caduca|valid/

const NOMBRA_CLAVE = /clave|contrasen|password|passwd|credencial|token|(?<![a-z])pin(?![a-z])/

function quitarHallados(activas, id, sobra) {
  const activa = activas.get(id)
  if (!activa) return
  const hallados = activa.hallados.filter((hallado) => !sobra(hallado))
  if (hallados.length) activas.set(id, { ...activa, hallados })
  else activas.delete(id)
}

function sacarLoTranquilo(activas, plano) {
  const tramos = [...plano.matchAll(SI_NO_FUISTE)].map((uno) => ({ inicio: uno.index, fin: uno.index + uno[0].length }))
  if (!tramos.length) return
  quitarHallados(activas, 'msj_amenaza', ({ inicio, fin }) => tramos.some((tramo) => inicio < tramo.fin && fin > tramo.inicio))
  if (!activas.has('msj_amenaza')) quitarHallados(activas, 'msj_apuro', ({ inicio, fin }) => VENCE_EL_ENLACE.test(plano.slice(Math.max(0, inicio - 25), fin)))
}

function reglasActivas(plano) {
  const activas = new Map()
  const nombres = nombresDeCuenta(plano)
  for (const regla of REGLAS) {
    if (regla.si && !regla.si(activas)) continue
    const hallados = buscar(regla, plano, nombres)
    if (hallados.length) activas.set(regla.id, { regla, hallados })
  }
  sacarLoTranquilo(activas, plano)
  return activas
}

const NOMBRA_ENTIDAD = new RegExp(`(?<![a-z0-9])(?:${ENTIDAD})(?![a-z0-9])`)
const HAY_QUE_PAGAR = /(?<![a-z])(?:hay que|tenemos que|necesitamos|falta|faltan) (?:compr|pag|abon|consegu|junt)\w*[^.!?\n]{0,60}?(?:\$ ?\d|\d[\d.,]* ?(?:mil|pesos|dolares|usd|lucas|millones))/
const POR_LA_APP = /(?:desde|en|por|abriendo|abri|entrando a) (?:la|tu|nuestra|su) (?:app|aplicacion|sucursal)|app oficial|sucursal mas cercana/
const TRAE_ALIAS = /(?<![a-z])(?:cbu|cvu|alias)(?![a-z])[^a-z0-9]{0,4}(?:es |: ?)?[a-z0-9][a-z0-9.,-]{5,}/

function situacion(activas, plano, enlace, marca) {
  const tiene = (...ids) => ids.some((id) => activas.has(id))
  const historia = (nombre) => [...activas.values()].some(({ regla }) => regla.historia === nombre)
  return {
    plano,
    enlace,
    marca,
    tiene,
    historia,
    plata: tiene(...PIDEN_PLATA) || (historia('emergencia') && HAY_QUE_PAGAR.test(plano)),
    datos: tiene(...PIDEN_DATOS),
    cebo: CEBOS.some(historia),
    cuenta: TRAE_ALIAS.test(plano),
    porLaApp: POR_LA_APP.test(plano),
  }
}

export function leerEngano(texto, { enlace = 'ninguno', esDeMarca = () => false, conSuCuenta = false } = {}) {
  const fuente = String(texto ?? '').slice(0, LARGO_MAXIMO)
  const aplanado = aplanar(fuente)
  const { plano } = aplanado
  const activas = reglasActivas(plano)
  if (enlace === 'oficial') {
    for (const id of [...activas.keys()]) if (SE_CALMAN_CON_ENLACE_OFICIAL.has(id)) activas.delete(id)
  }
  if (conSuCuenta) quitarHallados(activas, 'msj_carga_clave', ({ inicio, fin }) => !NOMBRA_CLAVE.test(plano.slice(inicio, fin)))
  const deAfuera = telefonosDeAfuera(fuente)
  if ([...activas.keys()].every((id) => ACOMPANAN.has(id)) && deAfuera.length === 0 && enlace !== 'ajeno') {
    for (const id of [...activas.keys()]) if (!NOTAS.has(id)) activas.delete(id)
  }

  const senales = []
  const evidencias = []
  const marcar = (id, desde, hasta, motivo) => evidencias.push({ desde, hasta, id, texto: motivo })
  for (const { regla, hallados } of activas.values()) {
    const sola = NOTAS.has(regla.id) && activas.size === 1
    const fuerza = regla.fuerte ? 'fuerte' : regla.peso >= 12 ? 'media' : 'debil'
    senales.push(nuevaSenal({ id: regla.id, grupo: regla.grupo, peso: sola ? 0 : regla.peso, texto: regla.texto, fuerza: sola ? null : fuerza }))
    for (const { inicio, fin } of hallados.slice(0, MARCAS_POR_REGLA)) {
      const tramo = tramoOriginal(aplanado, inicio, fin)
      if (tramo) marcar(regla.id, tramo.desde, tramo.hasta, regla.texto)
    }
  }

  const pidenPlata = activas.size > 0 && PIDEN_PLATA.some((id) => activas.has(id))
  if (traeCbu(fuente) && pidenPlata) {
    senales.push(nuevaSenal({ id: 'msj_trae_cbu', grupo: 'msj_plata', peso: 8, texto: 'Trae un CBU o CVU (un número de 22 dígitos) para que deposites. Antes de confirmar, fijate que el titular sea quien esperás.', fuerza: 'debil' }))
  }
  if (deAfuera.length > 0) {
    const [primero] = deAfuera
    const donde = primero.pais ? `: el prefijo es de ${primero.pais}` : ''
    const motivo = `El número ${primero.texto} no parece de Argentina${donde}. Si no conocés a quien escribe, no sigas la charla.`
    activas.set('msj_numero_de_afuera', { regla: { id: 'msj_numero_de_afuera' }, hallados: [] })
    senales.push(nuevaSenal({ id: 'msj_numero_de_afuera', grupo: 'msj_numero', peso: 20, texto: motivo, fuerza: 'media' }))
    marcar('msj_numero_de_afuera', primero.desde, primero.hasta, motivo)
  }
  const disfrazadas = aplanado.disfrazadas.filter((palabra) => PALABRA_SENSIBLE.test(palabra.texto))
  if (aplanado.invisibles || disfrazadas.length > 0) {
    const motivo = aplanado.invisibles
      ? 'Tiene caracteres invisibles, usados para disfrazar una palabra o un enlace.'
      : 'Escribe palabras con números en lugar de letras para esquivar los filtros.'
    senales.push(nuevaSenal({ id: 'msj_texto_disfrazado', grupo: 'msj_disfraz', peso: 22, texto: motivo, fuerza: 'media' }))
    for (const palabra of disfrazadas.slice(0, MARCAS_POR_REGLA)) marcar('msj_texto_disfrazado', palabra.desde, palabra.hasta, motivo)
  }

  const conExcusa = EXCUSAS.some((id) => activas.has(id)) || PIDEN_DATOS.some((id) => activas.has(id))
  const dice = enlace === 'ajeno' ? marcaQueDiceSer(plano, conExcusa) : null
  const marca = dice && !esDeMarca(dice.marca) ? dice : null
  if (marca) {
    const motivo = `Se presenta como ${marca.nombre}, pero el enlace no es de su sitio (${marca.oficial}).`
    senales.push(nuevaSenal({ id: 'msj_se_hace_pasar', grupo: 'msj_marca', peso: 45, texto: motivo, fuerza: 'fuerte' }))
  }

  const m = situacion(activas, plano, enlace, marca)
  const pide = new Set([...activas.values()].map(({ regla }) => regla.pide).filter(Boolean))
  const reunidas = new Map()
  for (const combinacion of COMBINACIONES) {
    if (!combinacion.si(m)) continue
    if (combinacion.pide) pide.add(combinacion.pide)
    senales.push(nuevaSenal({ id: combinacion.id, grupo: 'msj_combinacion', peso: combinacion.peso, texto: combinacion.texto, fuerza: combinacion.fuerte ? 'fuerte' : 'media' }))
    for (const id of combinacion.reune) if (activas.has(id) && !reunidas.has(id)) reunidas.set(id, combinacion)
  }
  for (const evidencia of evidencias) {
    const combinacion = reunidas.get(evidencia.id)
    if (combinacion) Object.assign(evidencia, { id: combinacion.id, texto: combinacion.texto })
  }

  const codigoPropio = traeCodigoPropio(plano)
  const visibles = senales.filter((senal) => !reunidas.has(senal.id)).sort(porImportancia)
  if (codigoPropio && !pide.has('codigo')) {
    visibles.push(nuevaSenal({ id: 'msj_codigo_propio', grupo: 'msj_nota', peso: 0, texto: NOTA_CODIGO, fuerza: null }))
  }
  return {
    senales: [...senales].sort(porImportancia),
    puntos: senales.reduce((total, senal) => total + senal.puntos, 0),
    motivos: visibles.map((senal) => senal.texto),
    pide: ORDEN_PEDIDO.filter((id) => pide.has(id)),
    evidencias: evidencias.sort((a, b) => a.desde - b.desde || b.hasta - a.hasta),
    codigoPropio,
    aplanado,
  }
}
