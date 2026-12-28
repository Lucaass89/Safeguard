import { leerMensaje } from './lecturaMensaje.js'

const LARGO_CORTO = 2500
const LARGO_LEIDO = 9000

const COMUNES = new Set([
  'msj_pagar', 'msj_transferir', 'msj_sena', 'msj_pide_plata', 'msj_pide_cuenta', 'msj_pide_identidad', 'msj_datos_por_enlace', 'msj_formulario', 'msj_apuro',
  'msj_amenaza', 'msj_conocido', 'msj_dice_ser', 'msj_no_llames', 'msj_ir_a_otro_canal', 'msj_deuda_a_un_alias', 'msj_entidad_pide_datos',
  'msj_instalar', 'msj_paquete', 'msj_trabajo', 'msj_prestamo', 'msj_bono', 'msj_premio', 'msj_pide_ayuda', 'msj_emergencia', 'msj_cadena', 'msj_carga_clave',
  'msj_carga_tarjeta', 'msj_excusa_y_enlace', 'msj_datos_a_un_enlace', 'msj_jefe', 'msj_secreto', 'msj_dolares',
  'msj_conocido_pide_plata', 'msj_plata_por_emergencia', 'msj_trabajo_que_cobra', 'msj_comprador_pide_datos', 'msj_paga_antes',
])

const DE_QUIEN_ESCRIBE = new Set(['msj_numero_de_afuera'])

export function leerTextoDeDocumento(texto, { direcciones = [], abierto = null } = {}) {
  const fuente = String(texto ?? '').slice(0, LARGO_LEIDO)
  const leido = leerMensaje(fuente, { direcciones, abierto, completos: true, conHttp: false })
  const corto = fuente.trim().length <= LARGO_CORTO
  const conGancho = corto && leido.tipo === 'ajeno'
  const sirve = (id) => !COMUNES.has(id) || conGancho
  const cuenta = (senal) => !DE_QUIEN_ESCRIBE.has(senal.id) && sirve(senal.id) && (corto || senal.fuerza === 'fuerte')
  const senales = leido.engano.senales.filter(cuenta)
  const quedan = new Set(senales.map((senal) => senal.texto))
  return {
    ...leido,
    engano: {
      ...leido.engano,
      senales,
      puntos: senales.reduce((total, senal) => total + senal.puntos, 0),
      motivos: leido.engano.motivos.filter((motivo) => quedan.has(motivo)),
      pide: senales.length ? leido.engano.pide : [],
      evidencias: leido.engano.evidencias.filter((evidencia) => quedan.has(evidencia.texto)),
    },
  }
}
