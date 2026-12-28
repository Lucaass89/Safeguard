import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { analizarWhatsapp } from './analisisWhatsapp.js'
import { armarConsulta, respuestaLocal } from './faro.js'
import { FRASES_DE_ACCESO, FRASES_DE_ARCHIVO, FRASES_DE_CORREO, FRASES_DE_FARO, FRASES_DE_MENSAJE, FRASES_DE_PDF, FRASES_DE_QR, FRASES_DE_SITIO, sinDatosPropios } from './frasesFaro.js'

const fuente = (nombre) => readFileSync(new URL(nombre, import.meta.url), 'utf8')

test('cada señal de un mensaje tiene su frase para Faro', () => {
  const ids = new Set(
    ['./reglasEngano.js', './engano.js', './lecturaMensaje.js', './analisisWhatsapp.js'].flatMap((archivo) =>
      [...fuente(archivo).matchAll(/\bid: '(msj_[a-z_]+)'/g)].map((hallado) => hallado[1]),
    ),
  )
  ids.delete('msj_codigo_propio')
  assert.ok(ids.size > 60)
  for (const id of ids) assert.ok(FRASES_DE_MENSAJE[id], id)
  for (const id of Object.keys(FRASES_DE_MENSAJE)) assert.ok(ids.has(id), `${id} ya no existe`)
})

const idsCon = (prefijo, archivos) =>
  new Set(archivos.flatMap((archivo) => [...fuente(archivo).matchAll(new RegExp(`(?:\\bid: |senal\\(|sumar\\()'(${prefijo}_[a-z_]+)'`, 'g'))].map((hallado) => hallado[1])))

const idsDeLista = (archivo) => [...fuente(archivo).matchAll(/^ {4}id: '([a-z]+)',$/gm)].map((hallado) => hallado[1])

test('también las de correos, PDF y archivos', () => {
  const deCorreo = idsCon('cor', ['./analisisCorreo.js', './remitente.js'])
  const dePdf = idsCon('pdf', ['./pdfEstructura.js', './analisisPdf.js'])
  const deArchivo = idsCon('arc', ['./analisisArchivo.js', './inspeccionArchivo.js', './documentosOffice.js', './paginaAdjunta.js', './programas.js'])
  for (const id of idsDeLista('./manifiestoApk.js')) deArchivo.add(`arc_apk_${id}`)
  for (const id of idsDeLista('./ordenes.js')) deArchivo.add(`arc_orden_${id}`)
  const sinPeso = new Set(['cor_sin_control', 'cor_sin_remitente', 'pdf_con_clave', 'pdf_ilegible', 'pdf_sin_lector', 'pdf_incompleto', 'arc_foto_cerrada', 'arc_captura', 'arc_grande', 'arc_desconocido', 'arc_cerrado', 'arc_ilegible', 'arc_vacio', 'cor_adjunto_cerrado', 'cor_muy_largo'])
  for (const [ids, frases, minimo] of [
    [deCorreo, FRASES_DE_CORREO, 25],
    [dePdf, FRASES_DE_PDF, 20],
    [deArchivo, FRASES_DE_ARCHIVO, 55],
  ]) {
    assert.ok(ids.size >= minimo, `${ids.size}`)
    for (const id of ids) assert.ok(frases[id] || sinPeso.has(id), id)
    for (const id of Object.keys(frases)) assert.ok(ids.has(id), `${id} ya no existe`)
  }
})

test('y las de lo que hay adentro de una página', () => {
  const ids = new Set(
    [...fuente('./senalesPagina.js').matchAll(/\bid: ['`]([a-z_$({})]+)['`]/g)].flatMap(([, id]) => (id.includes('${cosa}') ? ['clave', 'tarjeta'].map((cosa) => id.replace('${cosa}', cosa)) : [id])),
  )
  assert.ok(ids.size >= 13, `${ids.size}`)
  for (const id of ids) assert.ok(FRASES_DE_SITIO[id], id)
  for (const id of Object.keys(FRASES_DE_SITIO)) assert.ok(ids.has(id), `${id} ya no existe`)
})

test('y las de un código que da acceso a una cuenta o que trae un QR', () => {
  for (const id of Object.keys(FRASES_DE_ACCESO)) assert.match(fuente('./analisis.js'), new RegExp(`'${id}'`), id)
  const tipos = new Set([...fuente('./qrContenido.js').matchAll(/(?:ficha\(|tipo: )'([a-z]+)'/g)].map((hallado) => hallado[1]))
  for (const tipo of ['texto', 'correo', 'contacto', 'evento', 'ubicacion', 'web']) tipos.delete(tipo)
  for (const tipo of tipos) assert.ok(FRASES_DE_QR[`qr_${tipo}`], tipo)
  for (const id of Object.keys(FRASES_DE_QR)) assert.ok(tipos.has(id.slice(3)), `${id} ya no existe`)
})

test('a Faro no le llegan nombres de archivos, asuntos ni direcciones de correo', () => {
  assert.equal(sinDatosPropios('Adjunto «dni de ana.pdf»: dice ser un PDF.'), 'Adjunto un archivo: dice ser un PDF.')
  assert.equal(sinDatosPropios('Adentro viene un programa (factura ana.exe) que puede hacerle daño.'), 'Adentro viene un programa (un archivo) que puede hacerle daño.')
  assert.equal(sinDatosPropios('Muestra ana@example.com, pero escribe desde example.net.'), 'Muestra una dirección de correo, pero escribe desde example.net.')
  assert.equal(sinDatosPropios('No toques «Habilitar contenido» si no lo esperabas.'), 'No toques «Habilitar contenido» si no lo esperabas.')
  const consulta = armarConsulta('rojo', ['Adjunto «dni de ana.pdf»: trae un programa.'], '¿Y si es de mi hermana?', [], 'simple', {
    canal: 'correo',
    url: 'Asunto privado',
    dominio: 'example.net',
    senales: [{ id: 'arc_programa', grupo: 'archivo', peso: 60, fuerza: 'fuerte', texto: 'Adjunto «dni de ana.pdf»: trae un programa.' }],
  })
  assert.doesNotMatch(JSON.stringify(consulta), /dni de ana|Asunto privado/)
})

test('las frases siguen a «porque» sin mayúscula, punto ni emojis', () => {
  for (const [id, frase] of Object.entries(FRASES_DE_FARO)) {
    assert.match(frase, /^[a-záéíóúñ]/, id)
    assert.doesNotMatch(frase, /[.!?]$|\p{Extended_Pictographic}/u, id)
    assert.ok(frase.length <= 110, id)
  }
})

test('Faro explica un mensaje con lo que pide, no con una frase genérica', () => {
  const caso = analizarWhatsapp('Hola, soy de soporte de WhatsApp. Te llegó un código de 6 dígitos, pasámelo para verificar tu cuenta')
  const respuesta = respuestaLocal('rojo', caso.motivos, '¿Por qué dio este resultado?', 'simple', { ...caso, canal: 'whatsapp', dominio: '' })
  assert.match(respuesta, /te pide un código que te llegó/)
  assert.doesNotMatch(respuesta, /otra revisión de la dirección/)
})

test('si es un mensaje sin enlace, Faro no habla de entrar a un sitio', () => {
  const caso = { canal: 'whatsapp', url: 'mensaje-whatsapp', dominio: '', senales: [] }
  for (const nivel of ['rojo', 'amarillo', 'gris', 'verde']) {
    const abrir = respuestaLocal(nivel, [], '¿Se puede abrir?', 'simple', caso)
    assert.doesNotMatch(abrir, /enlace no es para entrar|compará la dirección|En la dirección/, nivel)
  }
  assert.match(respuestaLocal('rojo', [], '¿Qué pasa si ya hice clic?', 'simple', caso), /contestaste|pasaste/)
})
