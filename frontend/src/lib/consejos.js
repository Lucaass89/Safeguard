import { faltaTexto, queHacer } from './analisis.js'
import { CONSEJO_EN_TU_RED } from './redPropia.js'
import { REGLAS } from './reglasEngano.js'

const HACER_ROJO = {
  codigo: 'No pases ningún código, aunque te lo pida alguien que conocés. Si ya lo pasaste, cerrá las sesiones abiertas de esa cuenta y cambiá la clave ahora.',
  clave: 'No des ninguna clave. Si ya la diste, cambiala ahora entrando vos a la app o al sitio oficial.',
  tarjeta: 'No pases los datos de tu tarjeta. Si ya los pasaste, llamá a tu banco para bloquearla.',
  control: 'No instales nada, no marques códigos y no compartas la pantalla. Si ya lo hiciste, cortá internet, borrá esa app y llamá a tu banco desde otro teléfono.',
  cuenta: 'No prestes tu cuenta. Si ya te depositaron, no le pases esa plata a nadie: avisá a tu banco y hacé la denuncia, porque quien figura en la cuenta sos vos.',
  plata: 'No mandes plata. Si dice ser alguien que conocés, llamalo al número de siempre. Si ya transferiste, avisá a tu banco cuanto antes y hacé la denuncia.',
  pago: 'No pagues desde ahí. Si la deuda es de verdad, la vas a ver entrando vos a la app o al sitio oficial. Si ya pagaste, avisá a tu banco cuanto antes y hacé la denuncia.',
  compra: 'No pagues por adelantado. Pedí verlo en persona antes. Si ya transferiste, avisá a tu banco cuanto antes y hacé la denuncia.',
  visita: 'No le abras a nadie ni entregues plata. Llamá a un familiar y a tu banco, al número que figura en tu tarjeta. Si ya hay alguien en la puerta, llamá al 911.',
  datos: 'No mandes tus datos ni fotos del DNI. Si ya los mandaste, avisá a tu banco y fijate en la Central de Deudores del BCRA que nadie saque un crédito a tu nombre.',
}

const HACER_AMARILLO = {
  codigo: 'No pases códigos por mensaje. Si es para algo que pediste vos, usalo solo en la app o en el sitio oficial.',
  clave: 'No escribas una clave en un mensaje. Si es un trámite de verdad, vas a poder hacerlo entrando vos a la app o al sitio oficial.',
  tarjeta: 'No pases los datos de tu tarjeta por mensaje. Si tenés que pagar algo, entrá vos al sitio de siempre.',
  control: 'No instales nada desde acá. Buscá la app en el Play Store o en el App Store.',
  cuenta: 'No prestes tu cuenta si no conocés bien a quien lo pide. Si esa plata viene de una estafa, quien figura en la cuenta sos vos.',
  plata: 'Antes de mandar plata, llamá a esa persona al número de siempre y fijate a nombre de quién está la cuenta.',
  pago: 'No pagues desde este enlace. Entrá vos a la app o al sitio de siempre y fijate si la deuda figura ahí.',
  compra: 'No pagues antes de ver lo que comprás o alquilás. Si no conocés a quien vende, hacelo por una app que te devuelva la plata si algo sale mal.',
  visita: 'No le entregues plata a nadie que diga venir del banco. Llamá a un familiar y a tu banco, al número que figura en tu tarjeta.',
  datos: 'No mandes tus datos desde acá. Si es un trámite de verdad, vas a poder hacerlo entrando vos a la app o al sitio oficial.',
}

const NO_PEGUES = 'No pegues nada en tu computadora. Si ya lo hiciste, cortá internet, pasale un antivirus y cambiá tus claves desde otro aparato.'

const GENERALES = {
  mensaje: {
    rojo: 'No contestes ni toques los enlaces. Si dice ser alguien que conocés, llamalo al número de siempre; si dice ser una empresa, entrá vos a su app o a su sitio.',
    amarillo: 'Hay algo raro, aunque no alcanza para decir que es una estafa. Antes de contestar con datos tuyos, confirmá por otro lado quién te escribe.',
    gris: 'No pudimos ver a dónde lleva el enlace. No lo abras hasta confirmarlo con quien te lo mandó.',
    verde: 'No encontramos un engaño conocido en el mensaje. Igual, antes de mandar plata, una clave o un código, confirmá por otro lado quién te escribe.',
  },
  correo: {
    rojo: 'No contestes, no toques los enlaces ni abras los adjuntos. Si dice ser una empresa o un organismo, entrá vos a su sitio.',
    amarillo: 'Hay algo raro, aunque no alcanza para decir que es una estafa. No toques los enlaces hasta confirmar por otro lado que lo mandó quien dice.',
    gris: 'No pudimos ver a dónde lleva el enlace. No lo abras: si es de una empresa que conocés, entrá vos a su sitio.',
    verde: 'No encontramos señales de riesgo. Igual, fijate que la dirección de quien lo manda sea la de siempre antes de contestar con datos.',
  },
  pdf: {
    rojo: 'No lo abras ni toques sus enlaces. Si esperabas este documento, pedíselo de nuevo a quien te lo tenía que mandar por un canal que ya conozcas.',
    amarillo: 'Abrilo solo si esperabas este archivo de alguien que conocés. No toques sus enlaces ni completes datos adentro.',
    gris: 'No pudimos mirar todo lo que trae. No lo abras hasta confirmar con quien te lo mandó.',
    verde: 'No encontramos nada raro en el PDF. Si es una factura, compará los datos de la cuenta con los de siempre antes de pagar.',
  },
  archivo: {
    rojo: 'No lo abras ni lo instales: borralo. Si ya lo abriste, cortá internet, no entres a tu banco desde ese aparato y pasale un antivirus.',
    amarillo: 'Abrilo solo si lo estabas esperando y sabés quién lo mandó. Si te pide habilitar contenido, macros o permisos, decí que no.',
    gris: 'No pudimos revisarlo entero. No lo abras hasta confirmar con quien te lo mandó.',
    verde: 'No encontramos nada que se ejecute solo. Esto no reemplaza a un antivirus: si no lo esperabas, no lo abras.',
  },
  qr: {
    rojo: 'No lo uses ni lo abras con otra app.',
    amarillo: 'Seguí solo si sabés quién puso este código y para qué es.',
    gris: 'No es un código que SafeLink sepa revisar. Si no sabés qué abre, no sigas.',
    verde: 'No vimos nada raro en el código. Igual, fijate que no esté pegado arriba de otro.',
  },
}

export const ORDEN_PEDIDOS = ['control', 'codigo', 'clave', 'tarjeta', 'cuenta', 'plata', 'datos']

export function pedidoPrincipal(resultado) {
  const pide = new Set(resultado?.pide ?? [])
  return ORDEN_PEDIDOS.find((id) => pide.has(id)) ?? null
}

const SEGUN_LO_QUE_FALTO = {
  cor_adjunto_cerrado: { frase: 'No abras el adjunto todavía', consejo: 'No abras el adjunto hasta confirmar por otro lado que te lo mandó quien dice.' },
  cor_muy_largo: { frase: 'No toques los enlaces todavía', consejo: 'Copiá solo el enlace que ibas a tocar y pegalo en SafeLink: así lo miramos entero.' },
  demasiados_enlaces: { frase: 'No toques los enlaces todavía', consejo: 'Copiá solo el enlace que ibas a tocar y pegalo en SafeLink: así lo miramos entero.' },
  arc_vacio: { frase: 'Bajalo de nuevo', consejo: 'Bajalo otra vez y volvé a subirlo: así lo podemos revisar.' },
  arc_foto_cerrada: { frase: 'No escanees el código todavía', consejo: 'Si la imagen trae un código QR, no lo escanees hasta revisarlo.' },
  pdf_sin_lector: { frase: 'Probá revisarlo de nuevo', consejo: 'No lo abras todavía: recargá la página y volvé a revisarlo.' },
}

const EL_ENLACE_DE_ADENTRO = {
  frase: 'No toques el enlace todavía',
  consejo: 'Miramos el archivo, pero no pudimos verificar un enlace que trae. No lo toques hasta confirmarlo con quien te lo mandó.',
}

const EN_TU_RED = { frase: 'Es una dirección de tu propia red', consejo: CONSEJO_EN_TU_RED }

function segunLoQueFalto(resultado) {
  if (resultado?.nivel !== 'gris') return null
  const enlaces = resultado.enlaces ?? []
  if (enlaces.length && enlaces.every((enlace) => enlace.deTuRed) && !resultado.faltaMirar) return EN_TU_RED
  if (enlaces.length && resultado.faltaMirar === false) return ['archivo', 'pdf'].includes(resultado.contenido) ? EL_ENLACE_DE_ADENTRO : null
  if (enlaces.some((enlace) => enlace.sinVerificar)) return null
  const nota = (resultado.senales ?? []).find((senal) => Object.hasOwn(SEGUN_LO_QUE_FALTO, senal.id))
  return nota ? SEGUN_LO_QUE_FALTO[nota.id] : null
}

const DE_UN_CODIGO = {
  rojo: { frase: 'No escanees el código', consejo: 'No escanees el código ni entres a donde lleva. Si ya pusiste una clave o los datos de una tarjeta, cambiala y avisá a tu banco.' },
  amarillo: { frase: 'Fijate de quién es el código', consejo: 'No escanees el código si no sabés quién lo puso. Si es de una empresa que conocés, entrá vos a su sitio de siempre.' },
  gris: { frase: 'No escanees el código todavía', consejo: 'No pudimos ver a dónde lleva el código. No lo escanees hasta confirmar quién lo puso.' },
}

function segunElCodigo(resultado) {
  if (resultado?.contenido !== 'archivo' || resultado.archivo?.clase !== 'imagen') return null
  const conCodigo = resultado.enlaces?.length || resultado.senales?.some((senal) => senal.id === 'arc_qr_acceso')
  return conCodigo ? (DE_UN_CODIGO[resultado.nivel] ?? null) : null
}

const PLATA_PARA_ALGUIEN = new Set(REGLAS.filter((regla) => regla.pide === 'plata' && regla.id !== 'msj_pagar').map((regla) => regla.id))
const POR_ADELANTADO = new Set(['msj_sena', 'msj_paga_antes'])

function queConsejo(resultado) {
  const pedido = pedidoPrincipal(resultado)
  if (pedido !== 'plata') return pedido
  const ids = (resultado.senales ?? []).map((senal) => senal.id)
  if (ids.includes('msj_cambio_de_billetes')) return 'visita'
  const paraAlguien = ids.filter((id) => PLATA_PARA_ALGUIEN.has(id))
  if (!paraAlguien.length) return ids.includes('msj_pagar') ? 'pago' : 'plata'
  return paraAlguien.some((id) => POR_ADELANTADO.has(id)) && paraAlguien.every((id) => POR_ADELANTADO.has(id) || id === 'msj_transferir') ? 'compra' : 'plata'
}

export function consejoDe(resultado) {
  const generales = GENERALES[resultado?.contenido]
  const nivel = resultado?.nivel
  if (!generales) return nivel === 'rojo' && (resultado.senales ?? []).some((senal) => senal.id === 'pega_una_orden') ? NO_PEGUES : queHacer(nivel, resultado ?? undefined)
  if (resultado.consejo) return resultado.consejo
  if (faltaTexto(resultado)) return 'Pegá el mensaje entero, tal como te llegó, o el enlace completo. Con eso lo revisamos de nuevo.'
  const especial = segunElCodigo(resultado) ?? segunLoQueFalto(resultado)
  if (especial) return especial.consejo
  const pedido = queConsejo(resultado)
  if (nivel === 'rojo') return (pedido && resultado.contenido !== 'archivo' && HACER_ROJO[pedido]) || generales.rojo
  if (nivel === 'amarillo') return (pedido && resultado.contenido !== 'archivo' && HACER_AMARILLO[pedido]) || generales.amarillo
  return generales[nivel] ?? generales.gris
}

const FRASES_ROJO = {
  codigo: 'No pases el código',
  clave: 'No des tu clave',
  tarjeta: 'No pases tu tarjeta',
  control: 'No instales nada',
  cuenta: 'No prestes tu cuenta',
  plata: 'No mandes plata',
  pago: 'No pagues desde ahí',
  compra: 'No pagues por adelantado',
  visita: 'No entregues plata',
  datos: 'No mandes tus datos',
}

const FRASES_AMARILLO = {
  codigo: 'No pases códigos por mensaje',
  cuenta: 'Pensalo antes de prestar tu cuenta',
  plata: 'Llamá antes de mandar plata',
  pago: 'Fijate antes de pagar',
  compra: 'Miralo antes de pagar',
  visita: 'No entregues plata',
}

const FRASES_GENERALES = {
  mensaje: { peligroso: 'No contestes', sin_verificar: 'No toques el enlace todavía' },
  correo: { peligroso: 'No toques los enlaces', sin_verificar: 'No toques el enlace todavía' },
  pdf: { peligroso: 'No lo abras', sin_verificar: 'No lo abras hasta confirmarlo' },
  archivo: { peligroso: 'No lo abras', sospechoso: 'Abrilo solo si lo esperabas', sin_verificar: 'No lo abras hasta confirmarlo' },
  qr: { peligroso: 'No lo uses', sospechoso: 'Fijate de quién es', sin_verificar: 'No lo abras hasta confirmarlo' },
}

export function fraseSegunPedido(resultado, clave) {
  const generales = FRASES_GENERALES[resultado?.contenido]
  if (!generales) return resultado?.deTuRed && clave === 'sin_verificar' ? EN_TU_RED.frase : null
  const especial = segunElCodigo(resultado) ?? segunLoQueFalto(resultado)
  if (especial) return especial.frase
  const pedido = resultado.contenido === 'archivo' ? null : queConsejo(resultado)
  if (clave === 'peligroso') return FRASES_ROJO[pedido] ?? generales.peligroso
  if (clave === 'sospechoso') return FRASES_AMARILLO[pedido] ?? generales.sospechoso ?? null
  if (clave === 'sin_verificar' && faltaTexto(resultado)) return 'Pegá el mensaje entero'
  return generales[clave] ?? null
}
