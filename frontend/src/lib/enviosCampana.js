import { CUERPO_CHAT_POR_DEFECTO } from './asiLeLlega.js'

function porcentaje(parte, total) {
  if (total <= 0) return 0
  return Math.round((parte / total) * 100)
}

function cayo(evento) {
  return Boolean(evento.hizo_clic || evento.ingreso_datos)
}

function seAbrioSinPersona(evento) {
  return Boolean(evento.pagina_abierta) && !cayo(evento) && !evento.vio_reconocimiento
}

export function leLlego(evento, canal) {
  return canal !== 'email' || Boolean(evento.mail_enviado || cayo(evento) || evento.completo_capacitacion || evento.vio_reconocimiento)
}

export const ENVIO_SIN_APROBAR = 'Su correo no está aprobado para la empresa.'

export function comoSalio(evento, canal) {
  if (leLlego(evento, canal)) return 'llego'
  if (evento.envio_error) return evento.envio_error === ENVIO_SIN_APROBAR ? 'sin_aprobar' : 'rechazado'
  const estado = evento.empleados?.estado
  return estado && estado !== 'activo' ? 'fuera' : 'falta'
}

export const NOTA_SIN_SENALES =
  'Puede haber sido el antivirus del correo, que abre los enlaces para revisarlos, o vos al probarlo. No cuenta como clic.'

export const NOTA_RECHAZADO =
  'Si el correo está mal escrito, quitá a esa persona en Tu empresa y volvé a cargarla. Si está bien, probá de nuevo.'

export const NOTA_SIN_APROBAR = 'Si trabaja con ustedes, escribinos y lo aprobamos. Después tocá «Probar de nuevo».'

export function cuentaDeEnvios(eventos, canal = '') {
  const total = eventos.length
  const salidas = eventos.map((e) => comoSalio(e, canal))
  const cuantos = (salida) => salidas.filter((una) => una === salida).length
  const recibieron = cuantos('llego')
  const clic = eventos.filter(cayo).length
  const datos = eventos.filter((e) => e.ingreso_datos).length
  const cap = eventos.filter((e) => e.completo_capacitacion).length
  const bien = eventos.filter((e) => e.vio_reconocimiento && !cayo(e)).length
  return {
    total,
    recibieron,
    porSalir: cuantos('falta'),
    rechazados: cuantos('rechazado'),
    sinAprobar: cuantos('sin_aprobar'),
    fuera: cuantos('fuera'),
    clic,
    datos,
    cap,
    bien,
    enviados: eventos.filter((e) => e.mail_enviado).length,
    sinPersona: eventos.filter(seAbrioSinPersona).length,
    faltan: eventos.filter((e) => cayo(e) && !e.completo_capacitacion).length,
    pctClic: porcentaje(clic, recibieron),
    pctDatos: porcentaje(datos, recibieron),
    pctCap: porcentaje(cap, recibieron),
  }
}

function frasesSinSalir({ porSalir, rechazados, sinAprobar, fuera }) {
  const frases = []
  if (porSalir > 0) frases.push(porSalir === 1 ? 'Falta mandarle el correo a 1.' : `Falta mandarles el correo a ${porSalir}.`)
  if (rechazados > 0) {
    frases.push(
      rechazados === 1
        ? 'A 1 no le llegó: su dirección no existe o no recibe correos.'
        : `A ${rechazados} no les llegó: su dirección no existe o no recibe correos.`,
    )
  }
  if (sinAprobar > 0) {
    frases.push(
      sinAprobar === 1
        ? 'A 1 no se lo mandamos porque su correo no está aprobado para tu empresa.'
        : `A ${sinAprobar} no se lo mandamos porque sus correos no están aprobados para tu empresa.`,
    )
  }
  if (fuera > 0) {
    frases.push(
      fuera === 1
        ? 'A 1 no se lo mandamos porque ya no está activa en tu equipo.'
        : `A ${fuera} no se lo mandamos porque ya no están activas en tu equipo.`,
    )
  }
  return frases
}

export function fraseDeEnvios(cuenta, canal) {
  if (cuenta.total === 0) return 'Todavía no hay destinatarios en esta campaña.'
  const sinSalir = frasesSinSalir(cuenta)
  if (cuenta.recibieron === 0) return ['Todavía no le llegó a nadie.', ...sinSalir].join(' ')
  const frases = [
    `De ${cuenta.recibieron}, ${cuenta.clic === 1 ? '1 persona tocó el enlace' : `${cuenta.clic} tocaron el enlace`} (${cuenta.pctClic}%).`,
    cuenta.datos === 1 ? '1 cargó datos.' : `${cuenta.datos} cargaron datos.`,
    cuenta.cap === 1 ? '1 se capacitó.' : `${cuenta.cap} se capacitaron.`,
    cuenta.bien === 1
      ? '1 no tocó el enlace y vio el reconocimiento.'
      : `${cuenta.bien} no tocaron el enlace y vieron el reconocimiento.`,
  ]
  if (canal === 'email' && cuenta.enviados > 0) frases.push(`El correo salió a ${cuenta.enviados}.`)
  frases.push(...sinSalir)
  if (cuenta.sinPersona > 0) {
    frases.push(
      cuenta.sinPersona === 1
        ? 'Un enlace se abrió sin señales de una persona y no lo contamos.'
        : `${cuenta.sinPersona} enlaces se abrieron sin señales de una persona y no los contamos.`,
    )
  }
  return frases.join(' ')
}

export function estadoDelEnvio(evento, canal = '') {
  if (cayo(evento)) {
    const hizo = evento.ingreso_datos ? 'Cargó datos' : 'Tocó el enlace'
    return { texto: `${hizo} y ${evento.completo_capacitacion ? 'terminó' : 'le falta'} la explicación`, nota: '' }
  }
  if (evento.vio_reconocimiento) return { texto: 'Reconoció el engaño', nota: '' }
  if (seAbrioSinPersona(evento)) return { texto: 'El enlace se abrió sin señales de una persona', nota: NOTA_SIN_SENALES }
  if (evento.mail_enviado) return { texto: 'Correo enviado', nota: '' }
  if (canal !== 'email') return { texto: 'Pendiente', nota: '' }
  const salida = comoSalio(evento, canal)
  if (salida === 'rechazado') return { texto: 'No le llegó: la dirección no existe o no recibe correos', nota: NOTA_RECHAZADO }
  if (salida === 'sin_aprobar') return { texto: 'No se lo mandamos: su correo no está aprobado para tu empresa', nota: NOTA_SIN_APROBAR }
  if (salida === 'fuera') return { texto: 'No se lo mandamos: ya no está activa en tu equipo', nota: '' }
  return { texto: 'El correo todavía no salió', nota: '' }
}

export function copiasDelEnvio(evento) {
  if (cayo(evento)) return evento.completo_capacitacion ? [] : ['explicacion']
  return evento.vio_reconocimiento ? ['bien'] : ['simulacion', 'bien']
}

export function enlaceDePractica(origen, token, tipo = 'simulacion') {
  return `${origen}/${tipo === 'bien' ? 'bien' : 'simulacion'}/${token}`
}

function plantillaDe(campana) {
  const p = campana.plantillas_phishing
  return Array.isArray(p) ? p[0] : p
}

function saludo(evento) {
  const nombre = (evento.empleados?.nombre ?? '').trim().split(' ')[0]
  return nombre ? `${nombre}, ` : ''
}

export function textoSimulacion(campana, evento, origen) {
  const plantilla = plantillaDe(campana)
  const enlace = enlaceDePractica(origen, evento.token_unico)
  const crudo = plantilla?.cuerpo_html ?? CUERPO_CHAT_POR_DEFECTO
  const cuerpo = crudo.includes('{link}') ? crudo.replaceAll('{link}', enlace) : `${crudo.trimEnd()}\n${enlace}`
  if (campana.canal !== 'email') return cuerpo
  const de = plantilla?.remitente_falso ? `De: ${plantilla.remitente_falso}\n` : ''
  const asunto = plantilla?.asunto_mail ? `Asunto: ${plantilla.asunto_mail}\n\n` : ''
  return `${de}${asunto}${cuerpo}`
}

export function textoBien(evento, origen) {
  return `${saludo(evento)}esto era una simulación de PhishGuard. No tenías que tocar el enlace. La explicación está acá: ${enlaceDePractica(origen, evento.token_unico, 'bien')}`
}

export function textoExplicacion(evento, origen) {
  return `${saludo(evento)}el mensaje que te llegó era un ejercicio de PhishGuard, no una estafa de verdad. Nadie te va a retar. Acá está la explicación, es corta: ${enlaceDePractica(origen, evento.token_unico)}`
}

export function textoKit(campana, origen) {
  return [
    `Campaña: ${campana.nombre_campana}`,
    `Canal: ${campana.canal}`,
    '',
    ...(campana.eventos_simulacion ?? []).flatMap((evento) => [
      evento.empleados?.nombre ?? 'Empleado',
      `Simulación: ${enlaceDePractica(origen, evento.token_unico)}`,
      `Lo hiciste bien: ${enlaceDePractica(origen, evento.token_unico, 'bien')}`,
      '',
    ]),
  ].join('\n')
}
