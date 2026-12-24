import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  alternarGrupo,
  areasDeEmpleados,
  categoriasDePlantillas,
  cuantasPersonas,
  dominioCorto,
  estadoGrupo,
  etiquetaCategoria,
  etiquetaDificultad,
  faltaEnPaso,
  filtrarPorCategoria,
  nombrePorDefecto,
  plantillaDeAmenaza,
  PASOS_CAMPANA,
  primerPasoIncompleto,
  puedeIrAlPaso,
  resumenFila,
  textoDeFila,
  vistaPrevia,
} from './armarCampana.js'

describe('textos de plantilla', () => {
  test('dificultad y categoría en palabras simples', () => {
    assert.equal(etiquetaDificultad('alto'), 'Difícil de detectar')
    assert.equal(etiquetaDificultad('raro'), 'Intermedia')
    assert.equal(etiquetaCategoria('BANCO'), 'Banco')
    assert.equal(etiquetaCategoria('BANCO', 'algo.com'), 'Engaño real visto en SafeLink')
    assert.equal(etiquetaCategoria('TIENDA'), 'Compras')
  })

  test('la vista previa saca el HTML, cambia el enlace y recorta', () => {
    assert.equal(vistaPrevia({ cuerpo_html: '<p>Hola,<br>entrá en {link}</p>' }), 'Hola, entrá en [enlace]')
    const largo = vistaPrevia({ cuerpo_html: 'a '.repeat(200) }, 20)
    assert.ok(largo.endsWith('…'))
    assert.ok(largo.length <= 21)
  })
})

describe('destinatarios por área', () => {
  const empleados = [
    { id: '1', departamento: 'Docentes' },
    { id: '2', departamento: 'Administración' },
    { id: '3', departamento: 'Docentes' },
    { id: '4', departamento: '' },
  ]

  test('agrupa y ordena las áreas', () => {
    assert.deepEqual(areasDeEmpleados(empleados), [
      { area: 'Administración', ids: ['2'] },
      { area: 'Docentes', ids: ['1', '3'] },
      { area: 'General', ids: ['4'] },
    ])
  })

  test('marca y desmarca un área entera', () => {
    assert.equal(estadoGrupo(['1', '3'], ['1']), 'parte')
    assert.deepEqual(alternarGrupo(['1', '3'], ['1']), ['1', '3'])
    assert.deepEqual(alternarGrupo(['1', '3'], ['1', '3', '2']), ['2'])
    assert.equal(estadoGrupo(['1'], []), 'nada')
  })
})

describe('nombrePorDefecto y resumenFila', () => {
  test('usa la plantilla y el mes', () => {
    assert.match(nombrePorDefecto({ titulo: 'Bono' }, new Date(2026, 10, 24)), /^Bono · noviembre/)
    assert.match(nombrePorDefecto(null, new Date(2026, 10, 24)), /^Simulación · /)
  })

  test('resume una campaña', () => {
    assert.deepEqual(resumenFila([{ hizo_clic: true }, { hizo_clic: false }, {}, {}]), {
      total: 4,
      recibieron: 4,
      porSalir: 0,
      clics: 1,
      porcentaje: 25,
      conResultados: true,
    })
    assert.equal(resumenFila([{}]).conResultados, false)
  })

  test('por correo no cuenta a quien todavía no le llegó', () => {
    const eventos = [{ mail_enviado: true, hizo_clic: true }, { mail_enviado: true }, {}, { envio_error: 'No existe.' }]
    assert.deepEqual(resumenFila(eventos, 'email'), {
      total: 4,
      recibieron: 2,
      porSalir: 1,
      clics: 1,
      porcentaje: 50,
      conResultados: true,
    })
    assert.equal(resumenFila([{}, {}], 'email').porcentaje, 0)
    assert.equal(resumenFila(eventos, 'whatsapp').recibieron, 4)
  })
})

describe('la fila de cada campaña', () => {
  const correo = { canal: 'email', estado: 'en_proceso' }
  const texto = (eventos, campana = correo) => textoDeFila(resumenFila(eventos, campana.canal), campana)

  test('dice cuántas tocaron el enlace entre las que lo recibieron', () => {
    assert.equal(texto([{ mail_enviado: true, hizo_clic: true }, { mail_enviado: true }]), '50 % tocó el enlace · 1 de 2')
    assert.equal(texto([{}, { hizo_clic: true }], { canal: 'sms', estado: 'en_proceso' }), '50 % tocó el enlace · 1 de 2')
    assert.equal(texto([{ mail_enviado: true }]), '1 persona · todavía sin resultados')
  })

  test('avisa si el correo quedó a medias o no salió', () => {
    assert.equal(texto([{ mail_enviado: true, hizo_clic: true }, {}]), '100 % tocó el enlace · 1 de 1 · falta 1')
    assert.equal(texto([{ mail_enviado: true }, {}, {}]), '1 persona · todavía sin resultados · faltan 2')
    assert.equal(texto([{}, {}]), '2 personas · el correo todavía no salió')
  })

  test('un refuerzo programado todavía no tiene personas', () => {
    assert.match(texto([], { canal: 'email', es_refuerzo: true, estado: 'programada' }), /quienes cayeron/)
    assert.equal(texto([]), 'Sin personas')
  })
})

test('cada paso dice qué falta para seguir', () => {
  assert.equal(faltaEnPaso('canal', { canal: 'email' }), null)
  assert.match(faltaEnPaso('canal', { canal: 'fax' }), /por dónde/)
  assert.match(faltaEnPaso('mensaje', { plantillaId: '' }), /mensaje/)
  assert.equal(faltaEnPaso('mensaje', { plantillaId: 'p1' }), null)
  assert.match(faltaEnPaso('personas', { elegidos: [] }), /al menos una persona/)
  assert.equal(faltaEnPaso('personas', { elegidos: ['a'] }), null)
  assert.equal(faltaEnPaso('revisar', {}), null)
})

test('solo se puede saltar hasta el primer paso que falta completar', () => {
  const vacio = { canal: 'whatsapp', plantillaId: '', elegidos: [] }
  assert.equal(primerPasoIncompleto(vacio), 1)
  assert.equal(puedeIrAlPaso(0, vacio), true)
  assert.equal(puedeIrAlPaso(1, vacio), true)
  assert.equal(puedeIrAlPaso(2, vacio), false)
  const listo = { canal: 'whatsapp', plantillaId: 'p1', elegidos: ['a', 'b'] }
  assert.equal(primerPasoIncompleto(listo), PASOS_CAMPANA.length - 1)
  assert.equal(puedeIrAlPaso(3, listo), true)
  assert.equal(puedeIrAlPaso(4, listo), false)
  assert.equal(puedeIrAlPaso(-1, listo), false)
})

test('cuenta a las personas elegidas en palabras', () => {
  assert.equal(cuantasPersonas(0), 'Nadie todavía')
  assert.equal(cuantasPersonas(1), '1 persona')
  assert.equal(cuantasPersonas(7), '7 personas')
})

const CATALOGO = [
  { id: 1, categoria: 'BANCO' },
  { id: 2, categoria: 'TIENDA' },
  { id: 3, categoria: 'MERCADOLIBRE' },
  { id: 4, categoria: 'BANCO', amenaza_dominio: 'algo.com' },
  { id: 5, categoria: 'BANCO' },
]

test('las categorías de las plantillas se agrupan por lo que ve quien administra, con su cantidad', () => {
  assert.deepEqual(categoriasDePlantillas(CATALOGO), [
    { etiqueta: 'Banco', cantidad: 2 },
    { etiqueta: 'Compras', cantidad: 2 },
    { etiqueta: 'Engaño real visto en SafeLink', cantidad: 1 },
  ])
  assert.deepEqual(categoriasDePlantillas([]), [])
  assert.deepEqual(categoriasDePlantillas(undefined), [])
})

test('filtrar por categoría deja solo las plantillas de esa categoría, y sin filtro deja todas', () => {
  assert.deepEqual(filtrarPorCategoria(CATALOGO, 'Compras').map((p) => p.id), [2, 3])
  assert.deepEqual(filtrarPorCategoria(CATALOGO, 'Banco').map((p) => p.id), [1, 5])
  assert.equal(filtrarPorCategoria(CATALOGO, '').length, CATALOGO.length)
  assert.deepEqual(filtrarPorCategoria(CATALOGO, 'Colegio'), [])
})

const LARGO = '00387sfyrukkuyuyfygfmank85387sfyruk5387sfyrukkuyuyfygfmank8538.weeblysite.com'

test('un dominio largo se acorta dejando a la vista el sitio que lo aloja', () => {
  const corto = dominioCorto(LARGO)
  assert.ok(corto.length <= 32)
  assert.ok(corto.endsWith('weeblysite.com'))
  assert.ok(corto.startsWith('00387'))
  assert.equal(dominioCorto('bna-acceso.com'), 'bna-acceso.com')
  assert.equal(dominioCorto(''), '')
  assert.ok(dominioCorto('a'.repeat(60)).length <= 32)
})

test('la plantilla de una estafa real no repite el dominio largo en el mensaje', () => {
  const p = plantillaDeAmenaza({ dominio: LARGO, motivo: 'Denunciado' })
  assert.equal(p.amenaza_dominio, LARGO)
  assert.equal(p.categoria, 'AMENAZA_REAL')
  assert.ok(p.cuerpo_html.includes('{link}'))
  for (const texto of [p.titulo, p.asunto_mail, p.remitente_falso, p.cuerpo_html, p.metadata.lesson.titulo, p.metadata.lesson.cuerpo]) {
    assert.ok(!texto.includes(LARGO), texto)
  }
  assert.ok(p.titulo.includes('weeblysite.com'))
  assert.ok(p.metadata.lesson.cuerpo.includes('Denunciado'))
})
