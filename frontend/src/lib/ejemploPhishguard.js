import { despuesPersona, iniciales, recomendaciones, resultadoPersona } from './analisisEquipo.js'
import { CANALES_CAMPANA, etiquetaCategoria, etiquetaDificultad } from './armarCampana.js'
import { pistasDelMensaje, separarRemitente } from './pistasMensaje.js'
import { areasConPorcentaje } from './tableroEquipo.js'

export const CAMPANA_EJEMPLO = 'Aviso del banco'

export const BOTON_DEL_CORREO = 'Ingresar ahora'

export const TITULO_LECCION = 'Tranqui: era un ejercicio de tu organización.'

export const PLANTILLA_EJEMPLO = {
  titulo: 'Banco Aurora — clave de home banking',
  categoria: 'BANCO',
  canal: 'email',
  nivel: 'alto',
  asunto: 'Banco Aurora: tu clave de home banking vence hoy',
  remitente: 'Banco Aurora <seguridad@bancoaurora-acceso.com>',
  cuerpo:
    'Estimado cliente,\n\nPor una actualización de seguridad, tu clave de home banking vence hoy a las 18.\nRenovala acá para no quedar sin acceso:\n\n{link}\n\nBanco Aurora',
  leccion: 'La clave no se renueva por un enlace',
}

export const PLANTILLAS_ESCUELA = {
  cuota: {
    titulo: 'Colegio — cuota vencida',
    categoria: 'COLEGIO',
    canal: 'email',
    nivel: 'medio',
    asunto: 'Cuota de marzo vencida',
    remitente: 'Administración <cuotas@colegio-pagos.com>',
    cuerpo: 'Familia,\n\nLa cuota de marzo figura impaga. Para evitar el recargo, pagala hoy con este enlace:\n\n{link}\n\nAdministración',
    leccion: 'La cuota no se paga por un enlace suelto',
  },
  circular: {
    titulo: 'Colegio — circular de la dirección',
    categoria: 'COLEGIO',
    canal: 'whatsapp',
    nivel: 'bajo',
    remitente: 'Dirección',
    cuerpo: 'Familias, salió la circular de la salida educativa. Confirmen la autorización acá: {link}',
    leccion: 'La circular llega por el canal del colegio',
  },
}

export const PLANTILLAS_LISTAS = [
  { titulo: 'Banco Ceibo — compra que no hiciste', categoria: 'BANCO', canal: 'email', nivel: 'alto' },
  { titulo: 'Rutamax — tu envío está en camino', categoria: 'PAQUETE', canal: 'sms', nivel: 'medio' },
  { titulo: 'Colegio — circular de la dirección', categoria: 'COLEGIO', canal: 'whatsapp', nivel: 'bajo' },
]

export const CAMPANAS_EJEMPLO = [
  { nombre: 'Paquete retenido', porcentaje: 41 },
  { nombre: 'Compra pendiente', porcentaje: 36 },
  { nombre: CAMPANA_EJEMPLO, porcentaje: 24 },
]

export const AREAS_EJEMPLO = [
  { area: 'Administración', cayo: 3, noCayo: 5 },
  { area: 'Ventas', cayo: 2, noCayo: 7 },
  { area: 'Depósito', cayo: 1, noCayo: 7 },
]

export const PERSONAS_EJEMPLO = [
  { nombre: 'Ana López', departamento: 'Administración', resultado: 'cayo', veces: 1, falta: false, evento: 'Tocó el enlace', hora: '10:42' },
  { nombre: 'Diego Paz', departamento: 'Ventas', resultado: 'nocayo', veces: 0, falta: false, reconocio: true, evento: 'No tocó el enlace', hora: '' },
  { nombre: 'Sofía Ruiz', departamento: 'Depósito', resultado: 'cayo', veces: 1, falta: true, evento: 'Cargó datos', hora: '11:05' },
  { nombre: 'Martín Gómez', departamento: 'Ventas', resultado: 'nocayo', veces: 0, falta: false, evento: 'No tocó el enlace', hora: '' },
]

function nombreDeCanal(canal) {
  return CANALES_CAMPANA.find((item) => item.id === canal)?.etiqueta ?? 'Correo'
}

export function correoDeEjemplo(plantilla = PLANTILLA_EJEMPLO) {
  const { nombre, direccion } = separarRemitente(plantilla.remitente)
  const bloques = String(plantilla.cuerpo ?? '')
    .split(/\n{2,}/)
    .map((bloque) => bloque.trim())
    .filter(Boolean)
    .map((bloque) => (bloque === '{link}' ? { boton: BOTON_DEL_CORREO } : { texto: bloque }))
  return { nombre, direccion, asunto: plantilla.asunto ?? '', bloques }
}

export function pistasDeEjemplo(plantilla = PLANTILLA_EJEMPLO) {
  return pistasDelMensaje({
    remitente: plantilla.remitente,
    asunto: plantilla.asunto ?? '',
    cuerpo: plantilla.cuerpo,
    canal: plantilla.canal,
  })
}

export function resumenDeEjemplo(campanas = CAMPANAS_EJEMPLO) {
  const ultima = campanas.at(-1)
  const anterior = campanas.at(-2)
  const diferencia = anterior ? anterior.porcentaje - ultima.porcentaje : 0
  let comparacion = ''
  if (anterior && diferencia > 0) comparacion = `${diferencia} ${diferencia === 1 ? 'punto' : 'puntos'} menos que la campaña anterior`
  else if (anterior && diferencia < 0) comparacion = `${-diferencia} ${diferencia === -1 ? 'punto' : 'puntos'} más que la campaña anterior`
  else if (anterior) comparacion = 'Igual que la campaña anterior'
  const maximo = Math.max(...campanas.map((campana) => campana.porcentaje), 1)
  return {
    campana: ultima.nombre,
    porcentaje: ultima.porcentaje,
    mejoro: diferencia > 0,
    comparacion,
    barras: campanas.map((campana) => ({ ...campana, alto: Math.round((campana.porcentaje / maximo) * 100) })),
  }
}

export function filasDeEjemplo(personas = PERSONAS_EJEMPLO) {
  return personas.map((persona) => ({
    nombre: persona.nombre,
    iniciales: iniciales(persona.nombre),
    area: persona.departamento,
    resultado: resultadoPersona(persona),
    despues: despuesPersona(persona),
    evento: persona.evento,
    hora: persona.hora,
  }))
}

export function avisoDeCaida({ nombre, area, campana = CAMPANA_EJEMPLO, enArea = 1 }) {
  return {
    asunto: `PhishGuard: ${nombre} tocó el enlace`,
    texto: `${nombre}, de ${area}, tocó el enlace de la simulación «${campana}».`,
    cuantos:
      enArea === 1
        ? `En ${area} es la primera persona de esta campaña.`
        : `En ${area}, ${enArea} personas tocaron el enlace en esta campaña.`,
    cierre: 'No es una sanción. En el tablero ves si ya terminó la explicación.',
  }
}

export function plantillasDeEjemplo(lista = PLANTILLAS_LISTAS) {
  return lista.map((plantilla) => {
    const [marca, ...resto] = plantilla.titulo.split(' — ')
    return {
      titulo: plantilla.titulo,
      marca,
      detalle: resto.join(' — '),
      categoria: etiquetaCategoria(plantilla.categoria),
      canal: nombreDeCanal(plantilla.canal),
      dificultad: etiquetaDificultad(plantilla.nivel),
    }
  })
}

export function areasDeEjemplo(areas = AREAS_EJEMPLO) {
  return areasConPorcentaje(areas)
}

export function recomendacionesDeEjemplo() {
  return recomendaciones({ areas: areasDeEjemplo(), porPersona: PERSONAS_EJEMPLO, evolucion: CAMPANAS_EJEMPLO })
}
