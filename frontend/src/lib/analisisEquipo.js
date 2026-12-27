import { coincideBusqueda } from './buscarTexto.js'
import { campanasConDatos } from './resumenPhishguard.js'
import { soloCerradas, toco } from './tableroEquipo.js'

function porcentaje(parte, total) {
  return total > 0 ? Math.round((parte / total) * 100) : 0
}

function personas(cantidad) {
  return cantidad === 1 ? '1 persona' : `${cantidad} personas`
}

export function cifrasEquipo(porPersona) {
  const evaluadas = porPersona.filter((persona) => persona.resultado !== 'sin').length
  const cayeron = porPersona.filter((persona) => persona.veces > 0).length
  const faltan = porPersona.filter((persona) => persona.falta).length
  return {
    personas: porPersona.length,
    evaluadas,
    cayeron,
    pctCayeron: porcentaje(cayeron, evaluadas),
    faltan,
    pctCapacitados: porcentaje(cayeron - faltan, cayeron),
    mejoraron: porPersona.filter((persona) => persona.resultado === 'mejoro').length,
  }
}

export function deQuienesCayeron({ cayeron, pctCapacitados, mejoraron }) {
  if (!cayeron) return { explicacion: '—', sinRecaer: '—' }
  return { explicacion: `${pctCapacitados} %`, sinRecaer: `${mejoraron} de ${cayeron}` }
}

export const PUNTOS_DEL_GRAFICO = 8

export function evolucionCampanas(campanas, eventos) {
  return campanasConDatos({ campanas, eventos })
    .reverse()
    .map((campana) => ({
      id: campana.id,
      nombre: campana.nombre,
      fecha: campana.fecha,
      esRefuerzo: campana.esRefuerzo,
      porcentaje: campana.porcentaje,
      recibieron: campana.recibieron,
    }))
}

export function lecturaEvolucion(puntos, ahora = Date.now()) {
  const cerradas = soloCerradas(puntos, ahora)
  if (cerradas.length < 2) return 'La última recién salió: todavía puede cambiar.'
  const diferencia = cerradas[cerradas.length - 1].porcentaje - cerradas[0].porcentaje
  if (diferencia < 0) return 'Cada vez cae menos gente: el equipo está aprendiendo.'
  if (diferencia > 0) return 'Cae más gente que al principio: conviene reforzar.'
  return 'Se mantiene igual que en la primera campaña.'
}

export function notaDelGrafico(evolucion, ahora = Date.now()) {
  const lectura = lecturaEvolucion(evolucion, ahora)
  if (evolucion.length <= PUNTOS_DEL_GRAFICO) return `% que cayó en cada campaña. ${lectura}`
  return `% que cayó en las últimas ${PUNTOS_DEL_GRAFICO} campañas. En la primera fue ${evolucion[0].porcentaje} %. ${lectura}`
}

export function recomendaciones({ areas, porPersona, evolucion: todas, ahora = Date.now() }) {
  const evolucion = soloCerradas(todas, ahora)
  const lista = []
  const peor = areas.find((area) => area.reforzar)
  if (peor) {
    lista.push({
      id: 'refuerzo',
      tono: 'amarillo',
      titulo: `Mandá un refuerzo a ${peor.area}.`,
      texto: `Es el área donde más gente cayó la última vez: ${peor.cayo} de ${peor.evaluadas} (${peor.porcentaje} %).`,
      accion: { texto: 'Armar el refuerzo', destino: 'campanas', area: peor.area },
    })
  }
  const faltan = porPersona.filter((persona) => persona.falta).length
  if (faltan > 0) {
    const una = faltan === 1
    lista.push({
      id: 'capacitacion',
      tono: 'rojo',
      titulo: una ? '1 persona cayó y no terminó la explicación.' : `${faltan} personas cayeron y no terminaron la explicación.`,
      texto: una
        ? 'Mandásela desde Campañas, con «Copiar la explicación». Es corta y le sirve para la próxima.'
        : 'Mandásela a cada una desde Campañas, con «Copiar la explicación». Es corta y les sirve para la próxima.',
      accion: { texto: una ? 'Ver quién es' : 'Ver quiénes son', destino: 'falta' },
    })
  }
  if (evolucion.length >= 2) {
    const primera = evolucion[0]
    const ultima = evolucion[evolucion.length - 1]
    const campanas = `${evolucion.length} campañas`
    if (ultima.porcentaje < primera.porcentaje) {
      lista.push({
        id: 'evolucion',
        tono: 'verde',
        titulo: 'Vas bien.',
        texto: `Pasaron de ${primera.porcentaje} % a ${ultima.porcentaje} % en ${campanas}. Repetí una simulación en un mes para que no se olviden.`,
        accion: { texto: 'Programar la próxima', destino: 'campanas' },
      })
    } else if (ultima.porcentaje > primera.porcentaje) {
      lista.push({
        id: 'evolucion',
        tono: 'amarillo',
        titulo: 'Subió la cantidad de gente que cae.',
        texto: `Pasaron de ${primera.porcentaje} % a ${ultima.porcentaje} % en ${campanas}. Charlalo con el equipo y probá con una plantilla más conocida.`,
        accion: { texto: 'Armar otra campaña', destino: 'campanas' },
      })
    }
  }
  if (evolucion.length > 0 && evolucion[evolucion.length - 1].porcentaje === 0) {
    lista.push({
      id: 'dificil',
      tono: 'verde',
      titulo: 'Nadie cayó en la última campaña.',
      texto: 'Probá con una plantilla más difícil para seguir entrenando al equipo.',
      accion: { texto: 'Elegir una más difícil', destino: 'campanas' },
    })
  }
  return lista
}

export const NIVELES_CALOR = [
  { nivel: 0, texto: 'Nadie' },
  { nivel: 1, texto: 'Menos de 25 %' },
  { nivel: 2, texto: 'De 25 a 49 %' },
  { nivel: 3, texto: '50 % o más' },
]

export function nivelDeCalor(valor) {
  if (!(valor > 0)) return 0
  if (valor < 25) return 1
  if (valor < 50) return 2
  return 3
}

export function mapaDeCalor({ areas, empleados, eventos, campanas }, maximo = 4) {
  const columnas = evolucionCampanas(campanas, eventos).slice(-maximo)
  const areaDe = new Map(empleados.map((persona) => [persona.id, persona.departamento || 'General']))
  const filas = areas.map((area) => ({
    area: area.area,
    reforzar: area.reforzar,
    total: {
      porcentaje: area.porcentaje,
      cayeron: area.cayo,
      evaluadas: area.evaluadas,
      nivel: nivelDeCalor(area.porcentaje),
    },
    celdas: columnas.map((columna) => {
      const propios = eventos.filter(
        (evento) => evento.campana_id === columna.id && areaDe.get(evento.empleado_id) === area.area,
      )
      if (propios.length === 0) return null
      const cayeron = propios.filter(toco).length
      const valor = porcentaje(cayeron, propios.length)
      return { porcentaje: valor, cayeron, recibieron: propios.length, nivel: nivelDeCalor(valor) }
    }),
  }))
  return {
    columnas: columnas.map(({ id, nombre, fecha, esRefuerzo }) => ({ id, nombre, fecha, esRefuerzo })),
    filas,
  }
}

export const FILTROS_PERSONAS = [
  { id: 'todos', etiqueta: 'Todos' },
  { id: 'cayo', etiqueta: 'Cayó' },
  { id: 'mejoro', etiqueta: 'Mejoró' },
  { id: 'nocayo', etiqueta: 'No cayó' },
  { id: 'falta', etiqueta: 'Le falta la explicación' },
  { id: 'sin', etiqueta: 'Sin campaña' },
]

export function filtrarPersonas(porPersona, filtro = 'todos', busqueda = '') {
  return porPersona.filter((persona) => {
    if (filtro === 'falta' && !persona.falta) return false
    if (filtro !== 'falta' && filtro !== 'todos' && persona.resultado !== filtro) return false
    return coincideBusqueda([persona.nombre, persona.email, persona.departamento], busqueda)
  })
}

export function iniciales(nombre) {
  const partes = String(nombre ?? '').trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return '?'
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase()
}

const TONOS_RESULTADO = { cayo: 'rojo', mejoro: 'verde', nocayo: 'verde', sin: 'gris' }

export function filtroPedido(estado) {
  return FILTROS_PERSONAS.some((opcion) => opcion.id === estado?.filtro) ? estado.filtro : 'todos'
}

export function resultadoPersona(persona) {
  const id = TONOS_RESULTADO[persona.resultado] ? persona.resultado : 'sin'
  return { etiqueta: FILTROS_PERSONAS.find((opcion) => opcion.id === id).etiqueta, tono: TONOS_RESULTADO[id] }
}

export function vecesPersona({ veces = 0, recibio = 0 }) {
  if (veces === 0 || recibio < 2) return ''
  return `Cayó ${veces} de ${recibio} veces`
}

export function despuesPersona(persona) {
  if (persona.resultado === 'sin') return 'Todavía no recibió ninguna simulación'
  if (persona.falta) return 'Le falta terminar la explicación'
  if (persona.veces > 0) return 'Terminó la explicación'
  if (persona.reconocio) return 'Reconoció el engaño'
  return '—'
}

export function textoPersonas(cantidad) {
  return personas(cantidad)
}
