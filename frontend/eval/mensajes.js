import { readFileSync } from 'node:fs'
import { combinarConEnriquecimiento } from '../src/lib/analisis.js'
import { analizarWhatsapp } from '../src/lib/analisisWhatsapp.js'

export const ESPERADOS = ['estafa', 'legitimo', 'dudoso']
const NIVELES = ['verde', 'gris', 'amarillo', 'rojo']
const AVISA = new Set(['amarillo', 'rojo'])

const tasa = (parte, total) => (total ? parte / total : 0)

export function leerMensajes() {
  const { ajuste, comprobacion } = JSON.parse(readFileSync(new URL('./datos/mensajes.json', import.meta.url), 'utf8'))
  return [...ajuste.map((caso) => ({ ...caso, grupo: 'ajuste' })), ...comprobacion.map((caso) => ({ ...caso, grupo: 'comprobacion' }))]
}

function abrirSiEsPopular(enlaces, populares) {
  const enlace = enlaces.find((uno) => !uno.sinSitio && !uno.demasiadoLarga)
  if (!enlace || enlace.plataforma || !populares.has(enlace.dominio)) return null
  return { url: enlace.url, destino: enlace.url, cadena: [enlace.url], dominio: enlace.dominio, puesto_popular: populares.get(enlace.dominio) }
}

export function revisarMensaje(texto, populares = new Map()) {
  const local = analizarWhatsapp(texto)
  if (!local) return null
  const respuesta = abrirSiEsPopular(local.enlaces, populares)
  if (!respuesta) return local
  const abierto = { de: respuesta.url, destino: respuesta.destino, puesto_popular: respuesta.puesto_popular, fallo: null }
  return combinarConEnriquecimiento(analizarWhatsapp(texto, { abierto }), respuesta)
}

export function evaluarMensajes(casos = leerMensajes(), populares = new Map()) {
  const filas = casos.map((caso) => {
    const resultado = revisarMensaje(caso.texto, populares)
    return {
      ...caso,
      nivel: resultado.nivel,
      pideVisto: resultado.pide,
      senales: resultado.senales.filter((senal) => senal.puntos > 0).map((senal) => senal.id),
    }
  })
  const de = (esperado) => filas.filter((fila) => fila.esperado === esperado)
  const matriz = Object.fromEntries(
    ESPERADOS.map((esperado) => [
      esperado,
      Object.fromEntries(NIVELES.map((nivel) => [nivel, de(esperado).filter((fila) => fila.nivel === nivel).length])),
    ]),
  )
  const conPedido = de('estafa').filter((fila) => fila.pide)
  const noAvisa = de('estafa').filter((fila) => !AVISA.has(fila.nivel))
  const falsasAlarmas = de('legitimo').filter((fila) => AVISA.has(fila.nivel))
  return {
    filas,
    matriz,
    totales: Object.fromEntries(ESPERADOS.map((esperado) => [esperado, de(esperado).length])),
    tasas: {
      deteccion: 1 - tasa(noAvisa.length, de('estafa').length),
      falsasAlarmas: tasa(falsasAlarmas.length, de('legitimo').length),
      pedidos: tasa(conPedido.filter((fila) => fila.pideVisto.includes(fila.pide)).length, conPedido.length),
    },
    noAvisa,
    falsasAlarmas,
    dudososEnRojo: de('dudoso').filter((fila) => fila.nivel === 'rojo'),
  }
}
