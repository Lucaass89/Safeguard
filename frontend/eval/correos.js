import { readFileSync } from 'node:fs'
import { analizarCorreo } from '../src/lib/analisisCorreo.js'
import { combinarConEnriquecimiento } from '../src/lib/analisis.js'
import { armarCorreo, armarDocx, armarExe, armarPdf, armarXlsx, armarZip } from './armarArchivos.js'

const AVISA = new Set(['amarillo', 'rojo'])
const NIVELES = ['verde', 'gris', 'amarillo', 'rojo']
const tasa = (parte, total) => (total ? parte / total : 0)

export function leerCorreos() {
  return JSON.parse(readFileSync(new URL('./datos/correos.json', import.meta.url), 'utf8'))
}

const CONTROL = {
  pass: (dominio) => `Authentication-Results: mx.google.com; dkim=pass header.i=@${dominio}; spf=pass smtp.mailfrom=${dominio}; dmarc=pass (p=NONE) header.from=${dominio}`,
  'fail-reject': (dominio) => `Authentication-Results: mx.google.com; dkim=none; spf=fail smtp.mailfrom=${dominio}; dmarc=fail (p=REJECT sp=REJECT) header.from=${dominio}`,
  softfail: (dominio) => `Authentication-Results: mx.google.com; dkim=none; spf=softfail smtp.mailfrom=${dominio}`,
  none: (dominio) => `Authentication-Results: mx.google.com; dkim=none; spf=none smtp.mailfrom=${dominio}`,
}

function adjuntoDe(ficha) {
  if (ficha.contenido) return { ...ficha, datos: ficha.contenido }
  if (ficha.pdf) return { ...ficha, datos: armarPdf({ texto: 'Factura C\nHonorarios noviembre\nTotal $ 85.000' }) }
  if (ficha.xlsx) return { ...ficha, datos: armarXlsx(['Latex interior 20 L', 'Total']) }
  if (ficha.docx) return { ...ficha, datos: armarDocx('Contrato de locación\nEntre las partes se celebra el presente contrato.') }
  if (ficha.docm) return { ...ficha, datos: armarDocx('Habilite el contenido para ver el documento', { macros: 'Sub AutoOpen()\r\nShell "powershell -w hidden -enc aQBlAHgAIAAoAG4AZQB3AC0AbwBiAGoAZQBjAHQAIABuAGUAdAAuAHcAZQBiAGMA"\r\nEnd Sub' }) }
  if (ficha.exe) return { ...ficha, datos: armarExe() }
  if (ficha.zipcifrado) return { ...ficha, datos: armarZip([{ nombre: ficha.zipcifrado, datos: 'xxxxxxxxxxxx', cifrada: true, comprimir: false }]) }
  return { ...ficha, datos: '' }
}

export function fuenteDe(caso) {
  if (caso.pegado) return `De: ${caso.de}\nAsunto: ${caso.asunto}\n\n${caso.texto}`
  const dominio = caso.de.match(/@([^>\s]+)/)?.[1] ?? ''
  const control = CONTROL[caso.auth]
  return armarCorreo({
    de: caso.de,
    responder: caso.responder,
    asunto: caso.asunto,
    cabeceras: control ? [control(dominio)] : [],
    html: caso.html,
    texto: caso.texto,
    adjuntos: (caso.adjuntos ?? []).map(adjuntoDe),
  })
}

export function revisarFuente(caso, populares = new Map()) {
  const fuente = fuenteDe(caso)
  const codigos = caso.qr ? [{ texto: caso.qr }] : []
  const local = analizarCorreo(fuente, { codigos })
  const enlace = local.enlaces.find((uno) => !uno.sinSitio && !uno.demasiadoLarga)
  if (!enlace || enlace.plataforma || !populares.has(enlace.dominio)) return local
  const extra = { url: enlace.url, destino: enlace.url, cadena: [enlace.url], dominio: enlace.dominio, puesto_popular: populares.get(enlace.dominio) }
  const abierto = { de: enlace.url, destino: enlace.url, puesto_popular: extra.puesto_popular, fallo: null }
  return combinarConEnriquecimiento(analizarCorreo(fuente, { codigos, abierto }), extra)
}

export function evaluarCorreos(casos = leerCorreos(), populares = new Map()) {
  const filas = casos.map((caso) => {
    const resultado = revisarFuente(caso, populares)
    return {
      ...caso,
      nivel: resultado.nivel,
      puntuacion: resultado.puntuacion,
      pideVisto: resultado.pide,
      senales: resultado.senales.filter((senal) => senal.puntos > 0).map((senal) => `${senal.id}:${senal.puntos}`),
      motivos: resultado.motivos,
    }
  })
  const enganos = filas.filter((fila) => fila.engano)
  const legitimos = filas.filter((fila) => !fila.engano)
  const noAvisa = enganos.filter((fila) => !AVISA.has(fila.nivel))
  const falsasAlarmas = legitimos.filter((fila) => AVISA.has(fila.nivel))
  const conPedido = enganos.filter((fila) => fila.pide?.length)
  return {
    filas,
    matriz: Object.fromEntries([['engano', enganos], ['legitimo', legitimos]].map(([nombre, lista]) => [nombre, Object.fromEntries(NIVELES.map((nivel) => [nivel, lista.filter((fila) => fila.nivel === nivel).length]))])),
    totales: { engano: enganos.length, legitimo: legitimos.length },
    tasas: {
      deteccion: 1 - tasa(noAvisa.length, enganos.length),
      enRojo: tasa(enganos.filter((fila) => fila.nivel === 'rojo').length, enganos.length),
      falsasAlarmas: tasa(falsasAlarmas.length, legitimos.length),
      pedidos: tasa(conPedido.filter((fila) => fila.pide.some((uno) => fila.pideVisto.includes(uno))).length, conPedido.length),
    },
    noAvisa,
    falsasAlarmas,
  }
}
