import { readFileSync, writeFileSync } from 'node:fs'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { analizar, combinarConEnriquecimiento, marcarSinAbrir } from '../src/lib/analisis.js'
import { SIN_ABRIR } from '../src/lib/veredicto.js'
import { construirCasos, leerPhishingReal, PHISHING_REAL, TRANCO } from './casos.js'
import { evaluarCorreos, leerCorreos } from './correos.js'
import { ESPERADOS, evaluarMensajes, leerMensajes } from './mensajes.js'

const NIVELES = ['verde', 'gris', 'amarillo', 'rojo']
const NOMBRE = { verde: 'Sin señales', gris: 'No pudimos verificarlo', amarillo: 'Precaución', rojo: 'Peligroso' }
const DETECTA = new Set(['amarillo', 'rojo'])
const SIN_VEREDICTO = 'sin_resultado'
const PASADAS = JSON.parse(readFileSync(new URL('./datos/primeras_pasadas.json', import.meta.url), 'utf8'))

const tasa = (parte, total) => (total ? parte / total : 0)
const porciento = (valor) => `${(valor * 100).toFixed(2)} %`

function senalesDe(resultado) {
  return (resultado?.senales ?? []).filter((senal) => senal.puntos > 0).sort((a, b) => b.puntos - a.puntos)
}

export function evaluarReal(urls = leerPhishingReal()) {
  const filas = urls.map((url) => {
    const resultado = analizar(url)
    return { url, nivel: resultado?.nivel ?? SIN_VEREDICTO, senales: senalesDe(resultado).map((senal) => senal.id) }
  })
  const porNivelReal = Object.fromEntries([...NIVELES, SIN_VEREDICTO].map((nivel) => [nivel, filas.filter((fila) => fila.nivel === nivel).length]))
  return {
    casos: filas.length,
    porNivel: porNivelReal,
    deteccion: tasa(filas.filter((fila) => DETECTA.has(fila.nivel)).length, filas.length),
    sinVerificar: tasa(porNivelReal.gris, filas.length),
    sinSenales: tasa(porNivelReal.verde + porNivelReal[SIN_VEREDICTO], filas.length),
    filas,
  }
}

export function leerPopulares() {
  const lineas = readFileSync(new URL('../public/datos/populares.txt', import.meta.url), 'utf8').split('\n')
  return new Map(lineas.map((dominio, indice) => [dominio.trim(), indice + 1]).filter(([dominio]) => dominio))
}

const conPuesto = (respuesta, populares) =>
  respuesta && !respuesta.fallo && respuesta.dominio && populares.has(respuesta.dominio)
    ? { ...respuesta, puesto_popular: populares.get(respuesta.dominio) }
    : respuesta

export function phishingQueTapaLaLista(real, populares) {
  return real.filter((url) => {
    const local = analizar(url)
    if (!local || !DETECTA.has(local.nivel) || !populares.has(local.dominio)) return false
    const respuesta = { destino: local.url, cadena: [local.url], dominio: local.dominio, puesto_popular: populares.get(local.dominio) }
    return !DETECTA.has(combinarConEnriquecimiento(local, respuesta).nivel)
  })
}

export function leerRevisionCompleta() {
  return JSON.parse(readFileSync(new URL('./datos/revision-completa.json', import.meta.url), 'utf8')).casos
}

export function escenariosDe(caso, populares = new Map()) {
  const local = analizar(caso.url)
  const escenarios = []
  if (caso.respuesta) {
    escenarios.push(['con la respuesta guardada', combinarConEnriquecimiento(local, conPuesto(caso.respuesta, populares))])
  }
  escenarios.push(['sin respuesta de la función', marcarSinAbrir(local, SIN_ABRIR)])
  if (caso.esperado === 'malicioso') {
    escenarios.push(['el sitio no respondió', combinarConEnriquecimiento(local, { fallo: 'tiempo', cadena: [caso.url] })])
  }
  return escenarios
}

export function evaluarCompleta(casos = leerRevisionCompleta(), real = leerPhishingReal(), populares = leerPopulares()) {
  const filas = casos.flatMap((caso) =>
    escenariosDe(caso, populares).map(([escenario, resultado]) => ({
      url: caso.url,
      esperado: caso.esperado,
      fuente: caso.fuente,
      escenario,
      nivel: resultado.nivel,
      senales: senalesDe(resultado).map((senal) => senal.id),
    })),
  )
  const errores = filas.filter((fila) =>
    fila.esperado === 'legitimo' ? DETECTA.has(fila.nivel) : !DETECTA.has(fila.nivel),
  )
  const detectadosReal = real.map((url) => analizar(url)).filter((resultado) => resultado && DETECTA.has(resultado.nivel))
  const realSinRespuesta = detectadosReal.filter((resultado) => !DETECTA.has(marcarSinAbrir(resultado, SIN_ABRIR).nivel))
  return {
    filas,
    errores,
    real: { casos: real.length, detectados: detectadosReal.length, bajanSinRespuesta: realSinRespuesta.length },
    tapadosPorLaLista: phishingQueTapaLaLista(real, populares),
    populares: populares.size,
  }
}

export function evaluar(
  casos = construirCasos(),
  real = evaluarReal(),
  completa = evaluarCompleta(),
  mensajes = evaluarMensajes(leerMensajes(), leerPopulares()),
  correos = evaluarCorreos(leerCorreos(), leerPopulares()),
) {
  const filas = casos.map((caso) => {
    const resultado = analizar(caso.url)
    return {
      ...caso,
      nivel: resultado?.nivel ?? SIN_VEREDICTO,
      puntuacion: resultado?.puntuacion ?? null,
      senales: senalesDe(resultado).map((senal) => senal.id),
      anotaciones: (resultado?.senales ?? []).filter((senal) => senal.puntos === 0).map((senal) => senal.id),
      marcaDetectada: resultado?.parecido?.marca ?? null,
    }
  })

  const matriz = {}
  for (const esperado of ['legitimo', 'malicioso']) {
    matriz[esperado] = Object.fromEntries([...NIVELES, SIN_VEREDICTO].map((nivel) => [nivel, 0]))
  }
  for (const fila of filas) matriz[fila.esperado][fila.nivel] += 1

  const legitimos = filas.filter((fila) => fila.esperado === 'legitimo')
  const maliciosos = filas.filter((fila) => fila.esperado === 'malicioso')
  const falsosPositivos = legitimos.filter((fila) => DETECTA.has(fila.nivel))
  const detectados = maliciosos.filter((fila) => DETECTA.has(fila.nivel))

  const violaciones = maliciosos.filter(
    (fila) => ['typosquat', 'regresion'].includes(fila.categoria) && (fila.nivel === 'verde' || fila.nivel === SIN_VEREDICTO),
  )
  const fueraDeLoEsperado = filas.filter((fila) => fila.niveles && !fila.niveles.includes(fila.nivel))
  const marcaEquivocada = filas.filter((fila) => fila.categoria === 'regresion' && fila.marca !== fila.marcaDetectada)

  return {
    filas,
    matriz,
    totales: { casos: filas.length, legitimos: legitimos.length, maliciosos: maliciosos.length },
    tasas: {
      falsosPositivos: tasa(falsosPositivos.length, legitimos.length),
      deteccion: tasa(detectados.length, maliciosos.length),
      legitimosSinVerificar: tasa(matriz.legitimo.gris, legitimos.length),
      maliciososSinVerificar: tasa(matriz.malicioso.gris, maliciosos.length),
    },
    falsosPositivos,
    noDetectados: maliciosos.filter((fila) => !DETECTA.has(fila.nivel)),
    violaciones,
    fueraDeLoEsperado,
    marcaEquivocada,
    real,
    completa,
    mensajes,
    correos,
  }
}

function fallasDeMensajes(mensajes, umbrales) {
  if (!mensajes || umbrales.mensajesDeteccionMin === undefined) return []
  const { tasas } = mensajes
  const fallas = []
  if (tasas.deteccion < umbrales.mensajesDeteccionMin) {
    fallas.push(`Mensajes de estafa detectados ${porciento(tasas.deteccion)}: el mínimo es ${porciento(umbrales.mensajesDeteccionMin)}.`)
  }
  if (tasas.falsasAlarmas > umbrales.mensajesFalsasAlarmasMax) {
    fallas.push(`Mensajes comunes marcados ${porciento(tasas.falsasAlarmas)}: el máximo es ${porciento(umbrales.mensajesFalsasAlarmasMax)}.`)
  }
  if (tasas.pedidos < umbrales.mensajesPedidosMin) {
    fallas.push(`Qué te piden, bien leído ${porciento(tasas.pedidos)}: el mínimo es ${porciento(umbrales.mensajesPedidosMin)}.`)
  }
  for (const fila of mensajes.dudososEnRojo) fallas.push(`Un mensaje dudoso salió en rojo: ${fila.texto.slice(0, 90)}`)
  return fallas
}

function fallasDeCorreos(correos, umbrales) {
  if (!correos || umbrales.correosDeteccionMin === undefined) return []
  const { tasas } = correos
  const fallas = []
  if (tasas.deteccion < umbrales.correosDeteccionMin) {
    fallas.push(`Correos de engaño detectados ${porciento(tasas.deteccion)}: el mínimo es ${porciento(umbrales.correosDeteccionMin)}.`)
  }
  if (tasas.falsasAlarmas > umbrales.correosFalsasAlarmasMax) {
    fallas.push(`Correos comunes marcados ${porciento(tasas.falsasAlarmas)}: el máximo es ${porciento(umbrales.correosFalsasAlarmasMax)}.`)
  }
  if (tasas.pedidos < umbrales.correosPedidosMin) {
    fallas.push(`Qué te pide el correo, bien leído ${porciento(tasas.pedidos)}: el mínimo es ${porciento(umbrales.correosPedidosMin)}.`)
  }
  return fallas
}

export function verificarUmbrales(resultado, umbrales) {
  const fallas = []
  const { tasas } = resultado
  if (tasas.falsosPositivos > umbrales.falsosPositivosMax) {
    fallas.push(`Falsos positivos ${porciento(tasas.falsosPositivos)}: el máximo es ${porciento(umbrales.falsosPositivosMax)}.`)
  }
  if (tasas.deteccion < umbrales.deteccionMin) {
    fallas.push(`Detección ${porciento(tasas.deteccion)}: el mínimo es ${porciento(umbrales.deteccionMin)}.`)
  }
  if (tasas.maliciososSinVerificar > umbrales.maliciososSinVerificarMax) {
    fallas.push(
      `Maliciosos sin verificar ${porciento(tasas.maliciososSinVerificar)}: el máximo es ${porciento(umbrales.maliciososSinVerificarMax)}.`,
    )
  }
  if (umbrales.deteccionRealMin !== undefined && resultado.real && resultado.real.deteccion < umbrales.deteccionRealMin) {
    fallas.push(
      `Detección con phishing real ${porciento(resultado.real.deteccion)}: el mínimo es ${porciento(umbrales.deteccionRealMin)}.`,
    )
  }
  for (const fila of resultado.violaciones) {
    fallas.push(`Regla dura: ${fila.url} (${fila.tecnica ?? fila.categoria}, ${fila.marca}) salió ${fila.nivel}.`)
  }
  for (const fila of resultado.fueraDeLoEsperado) {
    fallas.push(`${fila.url} (${fila.categoria}) salió ${fila.nivel}; se esperaba ${fila.niveles.join(' o ')}.`)
  }
  for (const url of resultado.completa?.tapadosPorLaLista ?? []) {
    fallas.push(`Sitios populares: ${url} es phishing real y con la lista deja de detectarse.`)
  }
  for (const fila of resultado.completa?.errores ?? []) {
    fallas.push(`Revisión completa: ${fila.url} (${fila.esperado}, ${fila.escenario}) salió ${fila.nivel}.`)
  }
  fallas.push(...fallasDeMensajes(resultado.mensajes, umbrales), ...fallasDeCorreos(resultado.correos, umbrales))
  for (const fila of resultado.marcaEquivocada) {
    fallas.push(`${fila.url} debía imitar a ${fila.marca} y el motor marcó ${fila.marcaDetectada ?? 'ninguna marca'}.`)
  }
  return fallas
}

function tabla(encabezados, filas) {
  const linea = (celdas) => `| ${celdas.join(' | ')} |`
  return [linea(encabezados), linea(encabezados.map(() => '---')), ...filas.map(linea)].join('\n')
}

function agrupar(filas, clave) {
  const grupos = new Map()
  for (const fila of filas) {
    const nombre = typeof clave === 'function' ? clave(fila) : fila[clave]
    if (!grupos.has(nombre)) grupos.set(nombre, [])
    grupos.get(nombre).push(fila)
  }
  return [...grupos.entries()]
}

function porNivel(filas) {
  return NIVELES.map((nivel) => String(filas.filter((fila) => fila.nivel === nivel).length))
}

const celda = (texto) => String(texto).replace(/\|/g, '\\|')
const listaSenales = (fila) => (fila.senales.length ? fila.senales.join(', ') : `sin puntos (${fila.anotaciones.join(', ') || 'nada'})`)

const enUnaLinea = (texto) => celda(texto.replace(/\s+/g, ' '))

export function sumarPasadas(grupos) {
  const suma = { estafas: 0, avisa: 0, avisaAntes: 0, comunes: 0, marca: 0, marcaAntes: 0 }
  for (const grupo of grupos) for (const clave of Object.keys(suma)) suma[clave] += grupo[clave]
  return suma
}

function reporteDePasadas(grupos, que) {
  const fila = (nombre, uno) => [
    nombre,
    `${uno.avisa} de ${uno.estafas} (${porciento(tasa(uno.avisa, uno.estafas))})`,
    `${uno.avisaAntes} de ${uno.estafas} (${porciento(tasa(uno.avisaAntes, uno.estafas))})`,
    `${uno.marca} de ${uno.comunes} (${porciento(tasa(uno.marca, uno.comunes))})`,
    `${uno.marcaAntes} de ${uno.comunes} (${porciento(tasa(uno.marcaAntes, uno.comunes))})`,
  ]
  return [
    `Primera vez que el motor leyó cada grupo de ${que}, antes de ajustar nada con ellos (\`eval/datos/primeras_pasadas.json\`). Es la medida que más se`,
    'parece a lo que pasa con un texto nuevo, aunque los textos los escribió quien hizo las reglas y son pocos.',
    '',
    tabla(
      ['Grupo', 'Engaños que avisa', 'Con el detector anterior', 'Comunes marcados por error', 'Con el detector anterior'],
      [...grupos.map((uno, indice) => fila(`${indice + 1} (${uno.fecha})`, uno)), ...(grupos.length > 1 ? [fila('Total', sumarPasadas(grupos))] : [])],
    ),
    '',
  ]
}

function reporteDeMensajes(mensajes, umbrales) {
  if (!mensajes) return []
  const { matriz, tasas, totales } = mensajes
  return [
    '## Mensajes de WhatsApp, SMS y correo',
    '',
    'Textos de `eval/datos/mensajes.json` leídos por el motor de engaños (`src/lib/engano.js`). Se escribieron para este set a partir de estafas',
    'conocidas, tomados de notas de prensa o de las plantillas de PhishGuard (`fuente` lo dice en cada uno; `parecido` son mensajes comunes',
    'escritos a propósito para hacer fallar las reglas). Las reglas se ajustaron con estos mismos textos, así que esta tabla sirve para no',
    'volver atrás, no para saber cuánto acierta con un mensaje nuevo: eso está en `eval/datos/primeras_pasadas.json`.',
    '',
    tabla(
      ['Medida', 'Valor', 'Umbral'],
      [
        ['Estafas en Precaución o Peligroso', `${porciento(tasas.deteccion)} de ${totales.estafa}`, `≥ ${porciento(umbrales.mensajesDeteccionMin)}`],
        ['Mensajes comunes en Precaución o Peligroso', `${porciento(tasas.falsasAlarmas)} de ${totales.legitimo}`, `≤ ${porciento(umbrales.mensajesFalsasAlarmasMax)}`],
        ['Dice bien qué te piden (código, clave, tarjeta, cuenta, plata, datos o control)', porciento(tasas.pedidos), `≥ ${porciento(umbrales.mensajesPedidosMin)}`],
        ['Mensajes dudosos en Peligroso', mensajes.dudososEnRojo.length, '= 0'],
      ],
    ),
    '',
    tabla(
      ['Esperado', ...NIVELES],
      ESPERADOS.map((esperado) => [esperado, ...NIVELES.map((nivel) => matriz[esperado][nivel])]),
    ),
    '',
    tabla(
      ['Salió mal', 'Esperado', 'Nivel', 'Señales'],
      [...mensajes.noAvisa, ...mensajes.falsasAlarmas].map((fila) => [enUnaLinea(fila.texto), fila.esperado, fila.nivel, fila.senales.join(', ') || '-']),
    ),
    '',
  ]
}

function reporteDeCorreos(correos, umbrales) {
  if (!correos) return []
  const { matriz, tasas, totales } = correos
  return [
    '## Correos completos',
    '',
    'Correos de `eval/datos/correos.json` armados con sus cabeceras, su HTML y sus adjuntos, y leídos por `src/lib/analisisCorreo.js`. Se',
    'escribieron para este set, con nombres inventados. Las reglas se ajustaron con estos mismos correos: la tabla sirve para no volver atrás.',
    '',
    tabla(
      ['Medida', 'Valor', 'Umbral'],
      [
        ['Engaños en Precaución o Peligroso', `${porciento(tasas.deteccion)} de ${totales.engano}`, `≥ ${porciento(umbrales.correosDeteccionMin)}`],
        ['Engaños en Peligroso', `${porciento(tasas.enRojo)} de ${totales.engano}`, ''],
        ['Correos comunes en Precaución o Peligroso', `${porciento(tasas.falsasAlarmas)} de ${totales.legitimo}`, `≤ ${porciento(umbrales.correosFalsasAlarmasMax)}`],
        ['Dice bien qué te piden', porciento(tasas.pedidos), `≥ ${porciento(umbrales.correosPedidosMin)}`],
      ],
    ),
    '',
    tabla(
      ['Esperado', ...NIVELES],
      Object.entries(matriz).map(([esperado, niveles]) => [esperado, ...NIVELES.map((nivel) => niveles[nivel])]),
    ),
    '',
  ]
}

export function armarReporte(resultado, umbrales, fallas) {
  const { matriz, tasas, totales } = resultado
  const columnas = NIVELES.map((nivel) => `${nivel} (${NOMBRE[nivel]})`)

  const conteoSenales = new Map()
  for (const fila of resultado.filas) {
    for (const id of fila.senales) {
      const actual = conteoSenales.get(id) ?? { legitimo: 0, malicioso: 0, decisiva: 0 }
      actual[fila.esperado] += 1
      conteoSenales.set(id, actual)
    }
    if (fila.senales[0]) {
      const actual = conteoSenales.get(fila.senales[0])
      actual.decisiva += 1
    }
  }

  const partes = [
    '# Evaluación del motor de SafeLink',
    '',
    'Generado por `npm run eval` (frontend/eval/evaluar.js). Evalúa el análisis local de la dirección (`analizar`),',
    'el mismo que corre en el teléfono y en la web antes de consultar al servidor. No incluye el seguimiento de',
    'redirecciones, la edad del dominio ni las bases de amenazas, porque dependen de la red.',
    '',
    `Legítimos de Tranco: top ${TRANCO.cantidad} de la lista ${TRANCO.id} (${TRANCO.fecha}), ${TRANCO.url}.`,
    '',
    '## Resumen',
    '',
    tabla(
      ['Medida', 'Valor', 'Umbral'],
      [
        ['Casos', totales.casos, ''],
        ['Legítimos', totales.legitimos, ''],
        ['Maliciosos', totales.maliciosos, ''],
        ['Falsos positivos (legítimo en Precaución o Peligroso)', porciento(tasas.falsosPositivos), `≤ ${porciento(umbrales.falsosPositivosMax)}`],
        ['Detección (malicioso en Precaución o Peligroso)', porciento(tasas.deteccion), `≥ ${porciento(umbrales.deteccionMin)}`],
        ['Maliciosos en No pudimos verificarlo', porciento(tasas.maliciososSinVerificar), `≤ ${porciento(umbrales.maliciososSinVerificarMax)}`],
        ['Legítimos en No pudimos verificarlo', porciento(tasas.legitimosSinVerificar), ''],
        ['Imitaciones de marca en Sin señales (regla dura)', resultado.violaciones.length, '= 0'],
      ],
    ),
    '',
    fallas.length ? `**Falla: ${fallas.length} problema(s).**\n\n${fallas.map((falla) => `- ${falla}`).join('\n')}` : '**Pasa todos los umbrales.**',
    '',
    '## Phishing real',
    '',
    `Muestra fija de ${PHISHING_REAL.cantidad} enlaces de ${PHISHING_REAL.fuente} (${PHISHING_REAL.fecha}), uno por dominio, tomados de ${PHISHING_REAL.url}.`,
    'Son sitios reportados por terceros, no imitaciones armadas para este trabajo. Se miden aparte: no entran en las tasas de arriba.',
    'La lista puede traer algún sitio legítimo mal reportado; no se limpió a mano.',
    '',
    tabla(
      ['Medida', 'Valor', 'Umbral'],
      [
        ['Casos', resultado.real.casos, ''],
        ['Detección (Precaución o Peligroso)', porciento(resultado.real.deteccion), umbrales.deteccionRealMin === undefined ? '' : `≥ ${porciento(umbrales.deteccionRealMin)}`],
        ['No pudimos verificarlo', porciento(resultado.real.sinVerificar), ''],
        ['Sin señales', porciento(resultado.real.sinSenales), ''],
      ],
    ),
    '',
    tabla(columnas, [porNivel(resultado.real.filas)]),
    '',
    '## Revisión completa',
    '',
    'La dirección más la respuesta de `safelink-enriquecer`, con respuestas reales guardadas en `eval/datos/revision-completa.json`.',
    'Cada caso se prueba con la respuesta guardada (si hay, con el puesto de la lista de populares) y sin respuesta de la función; los maliciosos, además, con el sitio sin responder.',
    'Un legítimo en Precaución o Peligroso, o un malicioso en Sin señales o No pudimos verificarlo, hace fallar la evaluación.',
    '',
    tabla(
      ['Dirección', 'Esperado', 'Escenario', 'Nivel', 'Señales'],
      resultado.completa.filas.map((fila) => [celda(fila.url), fila.esperado, fila.escenario, fila.nivel, fila.senales.join(', ') || '-']),
    ),
    '',
    `Phishing real: de ${resultado.completa.real.detectados} enlaces detectados con la dirección sola, ${resultado.completa.real.bajanSinRespuesta} pasan a No pudimos verificarlo si la función no responde, porque lo único que suman es la falta de candado. Si el sitio mismo no responde, siguen detectados.`,
    '',
    `Sitios populares: con los ${resultado.completa.populares} primeros de Tranco (\`public/datos/populares.txt\`), ${resultado.completa.tapadosPorLaLista.length} enlaces de phishing real dejan de detectarse. Tiene que ser cero.`,
    '',
    ...reporteDeMensajes(resultado.mensajes, umbrales),
    ...(resultado.mensajes ? reporteDePasadas(PASADAS.mensajes, 'mensajes') : []),
    ...reporteDeCorreos(resultado.correos, umbrales),
    ...(resultado.correos ? reporteDePasadas(PASADAS.correos, 'correos') : []),
    '## Matriz de confusión',
    '',
    tabla(['Esperado', ...columnas], ['legitimo', 'malicioso'].map((esperado) => [esperado, ...NIVELES.map((nivel) => matriz[esperado][nivel])])),
    '',
    '## Por categoría',
    '',
    tabla(
      ['Esperado', 'Categoría', 'Casos', ...NIVELES],
      agrupar(resultado.filas, (fila) => `${fila.esperado}|${fila.categoria}`).map(([, filas]) => [
        filas[0].esperado,
        filas[0].categoria,
        filas.length,
        ...porNivel(filas),
      ]),
    ),
    '',
    '## Maliciosos por técnica',
    '',
    tabla(
      ['Técnica', 'Casos', ...NIVELES, 'Detección'],
      agrupar(
        resultado.filas.filter((fila) => fila.esperado === 'malicioso'),
        'tecnica',
      ).map(([tecnica, filas]) => [
        tecnica,
        filas.length,
        ...porNivel(filas),
        porciento(tasa(filas.filter((fila) => DETECTA.has(fila.nivel)).length, filas.length)),
      ]),
    ),
    '',
    '## Qué señal produjo cada veredicto',
    '',
    'Cuántos veredictos sumaron puntos con cada señal. "Decisiva" es la que más puntos aportó en ese caso.',
    'El detalle de cada caso está en `eval/resultados.csv`.',
    '',
    tabla(
      ['Señal', 'En legítimos', 'En maliciosos', 'Decisiva'],
      [...conteoSenales.entries()]
        .sort((a, b) => b[1].decisiva - a[1].decisiva || a[0].localeCompare(b[0]))
        .map(([id, conteo]) => [`\`${id}\``, conteo.legitimo, conteo.malicioso, conteo.decisiva]),
    ),
    '',
    `## Falsos positivos (${resultado.falsosPositivos.length})`,
    '',
    tabla(
      ['Dirección', 'Categoría', 'Nivel', 'Señales'],
      resultado.falsosPositivos.map((fila) => [celda(fila.url), fila.categoria, fila.nivel, listaSenales(fila)]),
    ),
    '',
    `## Maliciosos no detectados (${resultado.noDetectados.length})`,
    '',
    tabla(
      ['Dirección', 'Técnica', 'Marca', 'Nivel', 'Señales'],
      resultado.noDetectados.map((fila) => [celda(fila.url), fila.tecnica ?? fila.categoria, fila.marca ?? '-', fila.nivel, listaSenales(fila)]),
    ),
    '',
  ]
  return partes.join('\n')
}

function csv(filas) {
  const escapar = (valor) => {
    const texto = String(valor ?? '')
    return /[",\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto
  }
  const columnas = ['url', 'esperado', 'categoria', 'tecnica', 'marca', 'nivel', 'puntuacion', 'senales', 'anotaciones']
  return [
    columnas.join(','),
    ...filas.map((fila) =>
      [fila.url, fila.esperado, fila.categoria, fila.tecnica, fila.marca, fila.nivel, fila.puntuacion, fila.senales.join(' '), fila.anotaciones.join(' ')]
        .map(escapar)
        .join(','),
    ),
  ].join('\n')
}

export function leerUmbrales() {
  return JSON.parse(readFileSync(new URL('./umbrales.json', import.meta.url), 'utf8'))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const umbrales = leerUmbrales()
  const resultado = evaluar()
  const fallas = verificarUmbrales(resultado, umbrales)
  writeFileSync(new URL('./reporte.md', import.meta.url), armarReporte(resultado, umbrales, fallas))
  writeFileSync(new URL('./resultados.csv', import.meta.url), `${csv(resultado.filas)}\n`)

  const { tasas } = resultado
  console.log(`Casos: ${resultado.totales.casos} (${resultado.totales.legitimos} legítimos, ${resultado.totales.maliciosos} maliciosos)`)
  console.log(`Falsos positivos: ${porciento(tasas.falsosPositivos)} (máximo ${porciento(umbrales.falsosPositivosMax)})`)
  console.log(`Detección: ${porciento(tasas.deteccion)} (mínimo ${porciento(umbrales.deteccionMin)})`)
  console.log(`Phishing real: ${porciento(resultado.real.deteccion)} detectado (mínimo ${porciento(umbrales.deteccionRealMin)})`)
  console.log(`Maliciosos sin verificar: ${porciento(tasas.maliciososSinVerificar)} (máximo ${porciento(umbrales.maliciososSinVerificarMax)})`)
  console.log(
    `Mensajes: ${porciento(resultado.mensajes.tasas.deteccion)} de las estafas avisadas, ${porciento(resultado.mensajes.tasas.falsasAlarmas)} de los comunes marcados, ${porciento(resultado.mensajes.tasas.pedidos)} con el pedido bien leído`,
  )
  console.log(
    `Correos: ${porciento(resultado.correos.tasas.deteccion)} de los engaños avisados, ${porciento(resultado.correos.tasas.falsasAlarmas)} de los comunes marcados, ${porciento(resultado.correos.tasas.pedidos)} con el pedido bien leído`,
  )
  console.log(`Revisión completa: ${resultado.completa.filas.length} escenarios, ${resultado.completa.errores.length} con error`)
  console.log('Reporte: eval/reporte.md')
  if (fallas.length) {
    console.error(`\nLa evaluación falló:\n${fallas.map((falla) => `- ${falla}`).join('\n')}`)
    process.exit(1)
  }
}
