import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  areasDeEjemplo,
  avisoDeCaida,
  CAMPANAS_EJEMPLO,
  BOTON_DEL_CORREO,
  correoDeEjemplo,
  filasDeEjemplo,
  pistasDeEjemplo,
  PLANTILLA_EJEMPLO,
  recomendacionesDeEjemplo,
  PLANTILLAS_ESCUELA,
  PLANTILLAS_LISTAS,
  plantillasDeEjemplo,
  resumenDeEjemplo,
  TITULO_LECCION,
} from './ejemploPhishguard.js'

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8')
const ficticias = leer('../../../supabase/migrations/20261129120000_plantillas_marcas_ficticias.sql')
const region = leer('../../../supabase/migrations/20261013181000_plantillas_region.sql')
const comoSql = (texto) => texto.replaceAll('\n', '\\n')

test('el correo del ejemplo es la plantilla de Banco Aurora tal como está en la base', () => {
  assert.ok(ficticias.includes(`asunto_mail = '${PLANTILLA_EJEMPLO.asunto}'`))
  assert.ok(ficticias.includes(`remitente_falso = '${PLANTILLA_EJEMPLO.remitente}'`))
  assert.ok(ficticias.includes(`cuerpo_html = E'${comoSql(PLANTILLA_EJEMPLO.cuerpo)}'`))
  assert.ok(ficticias.includes(`titulo = '${PLANTILLA_EJEMPLO.titulo}'`))
  assert.ok(ficticias.includes(`"titulo":"${PLANTILLA_EJEMPLO.leccion}"`))
})

test('las plantillas de colegio del ejemplo son las de la base', () => {
  const { cuota, circular } = PLANTILLAS_ESCUELA
  for (const texto of [cuota.titulo, cuota.asunto, cuota.remitente, circular.titulo, circular.remitente]) {
    assert.ok(region.includes(`'${texto}',`), texto)
  }
  assert.ok(region.includes(`E'${comoSql(cuota.cuerpo)}'`))
  assert.ok(region.includes(comoSql(circular.cuerpo)))
  assert.ok(region.includes(`"titulo":"${cuota.leccion}"`))
  assert.ok(region.includes(`"titulo":"${circular.leccion}"`))
})

test('los mensajes listos usan títulos, categoría, canal y dificultad de la base', () => {
  const originales = {
    'Banco Ceibo — compra que no hiciste': 'Banco Galicia — compra que no hiciste',
    'Rutamax — tu envío está en camino': 'OCA — tu envío está en camino',
    'Banco Aurora — clave de home banking': 'Banco Nación — clave de home banking',
  }
  const todas = [...PLANTILLAS_LISTAS, PLANTILLA_EJEMPLO, PLANTILLAS_ESCUELA.cuota, PLANTILLAS_ESCUELA.circular]
  for (const plantilla of todas) {
    const original = originales[plantilla.titulo] ?? plantilla.titulo
    if (original !== plantilla.titulo) {
      assert.ok(ficticias.includes(`titulo = '${plantilla.titulo}'`), plantilla.titulo)
      assert.ok(ficticias.includes(`where titulo = '${original}'`), original)
    }
    const bloque = region.split('insert into').find((parte) => parte.includes(`'${original}',`))
    assert.ok(bloque, original)
    assert.match(bloque, new RegExp(`'${plantilla.nivel}',\\s*'${plantilla.categoria}',\\s*'${plantilla.canal}'`))
  }
  assert.deepEqual(
    plantillasDeEjemplo().map(({ marca, categoria, canal, dificultad }) => [marca, categoria, canal, dificultad]),
    [
      ['Banco Ceibo', 'Banco', 'Correo', 'Difícil de detectar'],
      ['Rutamax', 'Envíos', 'SMS', 'Intermedia'],
      ['Colegio', 'Colegio', 'WhatsApp', 'Fácil de detectar'],
    ],
  )
})

test('el correo se parte en bloques y el enlace es el botón que manda la función', () => {
  const funcion = leer('../../../supabase/functions/phishguard-avisar-campana/index.ts')
  assert.ok(funcion.includes(`>${BOTON_DEL_CORREO}</a>`))
  const correo = correoDeEjemplo()
  assert.equal(correo.nombre, 'Banco Aurora')
  assert.equal(correo.direccion, 'seguridad@bancoaurora-acceso.com')
  assert.deepEqual(correo.bloques.at(0), { texto: 'Estimado cliente,' })
  assert.deepEqual(correo.bloques.at(-2), { boton: BOTON_DEL_CORREO })
  assert.deepEqual(correo.bloques.at(-1), { texto: 'Banco Aurora' })
})

test('la explicación usa el mismo título y las mismas pistas que la página de la simulación', () => {
  const simulacion = leer('../pages/Simulacion.jsx')
  assert.ok(simulacion.includes(`<h1>${TITULO_LECCION}</h1>`))
  const marcas = pistasDeEjemplo()
  assert.deepEqual(
    marcas.pistas.map((pista) => pista.id),
    ['remitente', 'plata', 'apuro', 'enlace'],
  )
  assert.equal(marcas.remitente.nombre, 'Banco Aurora')
  assert.ok(marcas.asunto.some((tramo) => tramo.pista === 'apuro' && tramo.texto === 'vence hoy'))
})

test('el resumen compara con la campaña anterior y escala las barras', () => {
  const resumen = resumenDeEjemplo()
  assert.equal(resumen.porcentaje, 24)
  assert.equal(resumen.mejoro, true)
  assert.equal(resumen.comparacion, '12 puntos menos que la campaña anterior')
  assert.deepEqual(resumen.barras.map((barra) => barra.alto), [100, 88, 59])
  assert.equal(resumenDeEjemplo([{ nombre: 'A', porcentaje: 10 }, { nombre: 'B', porcentaje: 11 }]).comparacion, '1 punto más que la campaña anterior')
  assert.equal(resumenDeEjemplo([{ nombre: 'A', porcentaje: 10 }]).comparacion, '')
})

test('cada barra mide según su porcentaje, sin un tope que deje iguales a las más altas', () => {
  const barra = leer('../components/DibujosEmpresas.css').match(/\.de-evolucion i \{([^}]+)\}/)[1]
  assert.match(barra, /[^-]height: calc\(\(100% - \d+px\) \* var\(--alto\)\);/)
  assert.doesNotMatch(barra, /max-height/)
  assert.ok(leer('../components/DibujosEmpresas.jsx').includes("<i style={{ '--alto': barra.alto / 100 }} />"))
})

test('las filas usan las mismas etiquetas que el tablero', () => {
  const filas = filasDeEjemplo()
  assert.deepEqual(filas[0].resultado, { etiqueta: 'Cayó', tono: 'rojo' })
  assert.equal(filas[0].despues, 'Terminó la explicación')
  assert.equal(filas[0].iniciales, 'AL')
  assert.deepEqual(filas[1].resultado, { etiqueta: 'No cayó', tono: 'verde' })
  assert.equal(filas[1].despues, 'Reconoció el engaño')
  assert.equal(filas[2].despues, 'Le falta terminar la explicación')
})

test('el aviso de caída dice lo mismo que el correo de la función', () => {
  const funcion = leer('../../../supabase/functions/phishguard-avisar-caida/index.ts')
  assert.ok(funcion.includes('asunto: `PhishGuard: ${persona.nombre} tocó el enlace`'))
  assert.ok(funcion.includes('`${persona.nombre}, de ${area}, tocó el enlace de ${pieza} «${nombreCampana}».`'))
  assert.ok(funcion.includes('`En ${area} es la primera persona de esta campaña.`'))
  assert.ok(funcion.includes('`En ${area}, ${enArea} personas tocaron el enlace en esta campaña.`'))
  const aviso = avisoDeCaida({ nombre: 'Ana López', area: 'Administración', enArea: 3 })
  assert.ok(funcion.includes(`'${aviso.cierre}'`))
  assert.equal(aviso.asunto, 'PhishGuard: Ana López tocó el enlace')
  assert.equal(aviso.texto, 'Ana López, de Administración, tocó el enlace de la simulación «Aviso del banco».')
  assert.equal(aviso.cuantos, 'En Administración, 3 personas tocaron el enlace en esta campaña.')
  assert.ok(funcion.includes(`const pieza = campana.es_refuerzo ? 'el refuerzo' : 'la simulación'`))
  assert.equal(avisoDeCaida({ nombre: 'Ana', area: 'Ventas' }).cuantos, 'En Ventas es la primera persona de esta campaña.')
})

test('las áreas suman la misma campaña que muestra el anillo y la peor se marca para reforzar', () => {
  const areas = areasDeEjemplo()
  assert.deepEqual(
    areas.map((area) => [area.area, area.porcentaje, area.reforzar]),
    [
      ['Administración', 38, true],
      ['Ventas', 22, false],
      ['Depósito', 13, false],
    ],
  )
  const cayeron = areas.reduce((total, area) => total + area.cayo, 0)
  const evaluadas = areas.reduce((total, area) => total + area.evaluadas, 0)
  assert.equal(Math.round((cayeron / evaluadas) * 100), CAMPANAS_EJEMPLO.at(-1).porcentaje)
})

test('las recomendaciones del ejemplo salen de la misma función que el tablero', () => {
  assert.deepEqual(
    recomendacionesDeEjemplo().map((reco) => reco.titulo),
    ['Mandá un refuerzo a Administración.', '1 persona cayó y no terminó la explicación.', 'Vas bien.'],
  )
  assert.equal(recomendacionesDeEjemplo()[2].texto, 'Pasaron de 41 % a 24 % en 3 campañas. Repetí una simulación en un mes para que no se olviden.')
})
