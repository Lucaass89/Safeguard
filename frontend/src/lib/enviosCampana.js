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

export const NOTA_SIN_SENALES =
  'Puede haber sido el antivirus del correo, que abre los enlaces para revisarlos, o vos al probarlo. No cuenta como clic.'

export function cuentaDeEnvios(eventos) {
  const total = eventos.length
  const clic = eventos.filter(cayo).length
  const datos = eventos.filter((e) => e.ingreso_datos).length
  const cap = eventos.filter((e) => e.completo_capacitacion).length
  const bien = eventos.filter((e) => e.vio_reconocimiento && !cayo(e)).length
  return {
    total,
    clic,
    datos,
    cap,
    bien,
    enviados: eventos.filter((e) => e.mail_enviado).length,
    sinPersona: eventos.filter(seAbrioSinPersona).length,
    faltan: eventos.filter((e) => cayo(e) && !e.completo_capacitacion).length,
    pctClic: porcentaje(clic, total),
    pctDatos: porcentaje(datos, total),
    pctCap: porcentaje(cap, total),
  }
}

export function fraseDeEnvios(cuenta, canal) {
  if (cuenta.total === 0) return 'Todavía no hay destinatarios en esta campaña.'
  const frases = [
    `De ${cuenta.total}, ${cuenta.clic === 1 ? '1 persona tocó el enlace' : `${cuenta.clic} tocaron el enlace`} (${cuenta.pctClic}%).`,
    cuenta.datos === 1 ? '1 cargó datos.' : `${cuenta.datos} cargaron datos.`,
    cuenta.cap === 1 ? '1 se capacitó.' : `${cuenta.cap} se capacitaron.`,
    cuenta.bien === 1
      ? '1 no tocó el enlace y vio el reconocimiento.'
      : `${cuenta.bien} no tocaron el enlace y vieron el reconocimiento.`,
  ]
  if (canal === 'email' && cuenta.enviados > 0) frases.push(`El correo salió a ${cuenta.enviados}.`)
  if (cuenta.sinPersona > 0) {
    frases.push(
      cuenta.sinPersona === 1
        ? 'Un enlace se abrió sin señales de una persona y no lo contamos.'
        : `${cuenta.sinPersona} enlaces se abrieron sin señales de una persona y no los contamos.`,
    )
  }
  return frases.join(' ')
}

export function estadoDelEnvio(evento) {
  if (cayo(evento)) {
    const hizo = evento.ingreso_datos ? 'Cargó datos' : 'Tocó el enlace'
    return { texto: `${hizo} y ${evento.completo_capacitacion ? 'terminó' : 'le falta'} la explicación`, nota: '' }
  }
  if (evento.vio_reconocimiento) return { texto: 'Reconoció el engaño', nota: '' }
  if (seAbrioSinPersona(evento)) return { texto: 'El enlace se abrió sin señales de una persona', nota: NOTA_SIN_SENALES }
  return { texto: evento.mail_enviado ? 'Correo enviado' : 'Pendiente', nota: '' }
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
  const cuerpo = (plantilla?.cuerpo_html ?? CUERPO_CHAT_POR_DEFECTO).replaceAll(
    '{link}',
    enlaceDePractica(origen, evento.token_unico),
  )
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
