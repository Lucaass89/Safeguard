export const MAX_TANDAS = 400

const SIN_RESPUESTA = 'El envío se cortó. Puede haber sido internet o el servidor de correo.'

function personas(cantidad) {
  return cantidad === 1 ? '1 persona' : `${cantidad} personas`
}

export async function mandarHastaTerminar(invocar, { campanaId, origen, reintentar = false, alAvanzar = () => {} }) {
  const suma = { ok: false, canal: '', destino: '', motivo: '', enviados: 0, rechazados: 0, faltan: null, error: '' }

  for (let tanda = 0; tanda < MAX_TANDAS; tanda += 1) {
    const cuerpo = { campana_id: campanaId, origen }
    if (reintentar && tanda === 0) cuerpo.reintentar = true

    let datos = null
    try {
      const { data, error } = await invocar(cuerpo)
      if (!error) datos = data
    } catch {
      datos = null
    }
    if (!datos) {
      suma.ok = false
      suma.error = SIN_RESPUESTA
      return suma
    }

    suma.ok = datos.ok === true
    suma.canal = datos.canal ?? suma.canal
    suma.destino = datos.destino ?? ''
    suma.motivo = datos.motivo ?? ''
    suma.error = datos.error ?? ''
    if (datos.canal !== 'email') return suma

    const enviados = Number(datos.enviados) || 0
    const rechazados = Number(datos.rechazados) || 0
    suma.enviados += enviados
    suma.rechazados += rechazados
    suma.faltan = Number(datos.faltan) || 0
    alAvanzar({ hechos: suma.enviados + suma.rechazados, faltan: suma.faltan })
    if (suma.faltan === 0 || enviados + rechazados === 0) return suma
  }

  return suma
}

export function textoDelEnvio(envio, canal = '') {
  if (!envio) return null
  if (envio.motivo === 'plan') return { tono: 'mal', texto: envio.error }
  if (envio.canal !== 'email' && canal !== 'email') {
    return envio.ok
      ? { tono: 'bien', texto: `Te mandamos los mensajes de cada persona a ${envio.destino || 'tu correo'}. También los copiás desde acá.` }
      : { tono: 'mal', texto: `La campaña quedó lista, pero no te llegó el correo con los mensajes: ${envio.error} Copialos desde acá.` }
  }

  const partes = []
  if (envio.enviados > 0) partes.push(`El correo salió a ${personas(envio.enviados)}.`)
  if (envio.rechazados > 0) {
    partes.push(
      envio.rechazados === 1
        ? 'A 1 persona no le llegó: su dirección no existe o no recibe correos.'
        : `A ${personas(envio.rechazados)} no les llegó: su dirección no existe o no recibe correos.`,
    )
  }
  if (envio.sinAprobar > 0) {
    partes.push(
      envio.sinAprobar === 1
        ? 'A 1 persona no se lo mandamos: su correo no está aprobado para tu empresa.'
        : `A ${personas(envio.sinAprobar)} no se lo mandamos: sus correos no están aprobados para tu empresa.`,
    )
  }
  if (envio.faltan === null || envio.faltan > 0) {
    partes.push(envio.faltan > 0 ? `${envio.faltan === 1 ? 'Falta 1' : `Faltan ${envio.faltan}`}.` : 'El correo no terminó de salir.')
    if (envio.error) partes.push(envio.error)
    partes.push('Tocá «Mandar los que faltan» para seguir: nadie lo recibe dos veces.')
    return { tono: 'mal', texto: partes.join(' ') }
  }
  if (partes.length === 0) partes.push('No quedaba ningún correo por mandar.')
  return { tono: envio.rechazados > 0 || envio.sinAprobar > 0 ? 'mal' : 'bien', texto: partes.join(' ') }
}

export function progresoDelEnvio(avance, total) {
  const hechos = Math.min(avance?.hechos ?? 0, total)
  return {
    hechos,
    total,
    porcentaje: total > 0 ? Math.round((hechos / total) * 100) : 0,
    texto: hechos === 0 ? `Mandando el correo a ${personas(total)}…` : `Mandando el correo: ${hechos} de ${total}…`,
  }
}

const ULTIMA_PASADA = [15, 7]

export function salidaDelRefuerzo(fechaInicio) {
  const desde = new Date(fechaInicio ?? NaN)
  if (Number.isNaN(desde.getTime())) return null
  const dia = new Date(Date.UTC(desde.getUTCFullYear(), desde.getUTCMonth(), desde.getUTCDate(), ...ULTIMA_PASADA))
  if (desde.getTime() > dia.getTime()) dia.setUTCDate(dia.getUTCDate() + 1)
  while (dia.getUTCDay() === 0 || dia.getUTCDay() === 6) dia.setUTCDate(dia.getUTCDate() + 1)
  return dia
}

const DIA = new Intl.DateTimeFormat('es-AR', {
  timeZone: 'America/Argentina/Buenos_Aires',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
})

export const DIAS_PARA_SALIR = 15

export function textoDelRefuerzo(campana, { enPausa = false, ahora = Date.now() } = {}) {
  if (!campana?.es_refuerzo || campana.estado !== 'programada') return ''
  if (enPausa) return 'en pausa: no sale hasta que pagues'
  const pedida = new Date(campana.fecha_inicio ?? NaN).getTime()
  if (Number.isNaN(pedida)) return ''
  if (ahora - pedida > DIAS_PARA_SALIR * 86_400_000) return 'se pasó la fecha: no sale solo'
  const salida = DIA.format(salidaDelRefuerzo(Math.max(pedida, ahora))).replace(',', '')
  const cuando = salida === DIA.format(ahora).replace(',', '') ? 'hoy' : `el ${salida}`
  return campana.canal === 'email' ? `sale solo ${cuando}` : `te mandamos los mensajes ${cuando}`
}
