import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { REGRESIONES, typosquats } from '../../eval/casos.js'
import {
  escenariosDe,
  evaluar,
  evaluarCompleta,
  evaluarReal,
  leerPopulares,
  leerUmbrales,
  phishingQueTapaLaLista,
  verificarUmbrales,
} from '../../eval/evaluar.js'
import { analizar } from './analisis.js'

describe('regresiones', () => {
  for (const { url, nivel, marca } of REGRESIONES) {
    test(`${JSON.stringify(url)} queda en ${nivel} e imita a ${marca}`, () => {
      const resultado = analizar(url)
      assert.equal(resultado.nivel, nivel)
      assert.equal(resultado.parecido?.marca, marca)
    })
  }
})

describe('regla dura', () => {
  test('ningún typosquat generado sobre la lista de marcas sale como Sin señales', () => {
    const verdes = typosquats().filter(({ url }) => {
      const resultado = analizar(url)
      return !resultado || resultado.nivel === 'verde'
    })
    assert.deepEqual(
      verdes.map(({ url }) => url),
      [],
    )
  })
})

describe('set de evaluación', () => {
  const resultado = evaluar()

  test('cumple los umbrales guardados', () => {
    assert.deepEqual(verificarUmbrales(resultado, leerUmbrales()), [])
  })

  test('una tasa peor que el umbral hace fallar la verificación', () => {
    const estricto = { falsosPositivosMax: 0, deteccionMin: 1, maliciososSinVerificarMax: 0 }
    assert.equal(verificarUmbrales(resultado, estricto).length, 3)
  })

  test('la muestra de phishing real se mide aparte y tiene su umbral', () => {
    assert.equal(resultado.real.casos, 1000)
    assert.equal(resultado.totales.casos, resultado.filas.length)
    const fallas = verificarUmbrales(resultado, { ...leerUmbrales(), deteccionRealMin: 1 })
    assert.equal(fallas.length, 1)
    assert.match(fallas[0], /phishing real/)
  })

  test('evaluarReal cuenta cada nivel', () => {
    const real = evaluarReal(['https://www.google.com/', 'http://mercadolibre.pagos-seguridad.click/premio'])
    assert.equal(real.casos, 2)
    assert.equal(real.deteccion, 0.5)
    assert.equal(real.porNivel.verde, 1)
  })

  test('cada veredicto con puntos dice qué señal los sumó', () => {
    const sinSenal = resultado.filas.filter((fila) => fila.puntuacion > 0 && fila.senales.length === 0)
    assert.deepEqual(
      sinSenal.map((fila) => fila.url),
      [],
    )
  })
})

describe('señales del phishing real', () => {
  test('una página escondida en las carpetas de WordPress suma', () => {
    const resultado = analizar('https://usgolfteacherscup.com/wp-admin/ionx/v1/index.html')
    assert.ok(resultado.senales.some((senal) => senal.id === 'pagina_en_cms'))
    assert.notEqual(resultado.nivel, 'verde')
  })

  test('una foto subida a WordPress no suma', () => {
    const resultado = analizar('https://www.ejemplo.com.ar/wp-content/uploads/2026/05/foto.jpg')
    assert.ok(!resultado.senales.some((senal) => senal.id === 'pagina_en_cms'))
  })

  test('un sitio armado en un servicio de páginas gratis no sale como Sin señales', () => {
    assert.equal(analizar('https://alguien.webflow.io/').nivel, 'gris')
  })
})

describe('señales nuevas del set', () => {
  test('una marca que es palabra común cuenta si viene escrita con trucos', () => {
    assert.equal(analizar('https://c1aro.com.ar/').parecido?.marca, 'claro')
    assert.equal(analizar('https://rnacro.com.ar/').parecido?.marca, 'macro')
    assert.equal(analizar('https://claro.com.ar/').nivel, 'verde')
    assert.equal(analizar('https://www.lanacion.com.ar/').nivel, 'verde')
  })

  test('se compara también la forma literal del nombre', () => {
    assert.equal(analizar('https://narnjax.com/').parecido?.marca, 'naranjax')
    assert.equal(analizar('https://ofice365.com/').parecido?.marca, 'microsoft')
  })

  test('las coordenadas de Google Maps no cuentan como una arroba sospechosa', () => {
    const mapa = analizar('https://www.google.com/maps/place/Obelisco/@-34.6037389,-58.3815704,17z')
    assert.equal(mapa.nivel, 'verde')
    assert.ok(analizar('https://sitio-ejemplo.com/ingresar/@evil.com/').senales.some((senal) => senal.id === 'arroba_en_camino'))
  })
})

describe('revisión completa', () => {
  test('ningún escenario de los casos guardados sale con el color equivocado', () => {
    const completa = evaluarCompleta()
    assert.ok(completa.filas.length > 0)
    assert.deepEqual(completa.errores, [])
  })

  test('cada legítimo se prueba con la respuesta guardada y sin respuesta de la función', () => {
    const escenarios = escenariosDe({ url: 'http://www.lanacion.com.ar/', esperado: 'legitimo', respuesta: { destino: 'https://www.lanacion.com.ar/', cadena: ['http://www.lanacion.com.ar/', 'https://www.lanacion.com.ar/'], dominio: 'lanacion.com.ar' } })
    assert.deepEqual(
      escenarios.map(([nombre, resultado]) => [nombre, resultado.nivel]),
      [
        ['con la respuesta guardada', 'verde'],
        ['sin respuesta de la función', 'gris'],
      ],
    )
  })

  test('un malicioso también se prueba con el sitio sin responder y sigue detectado', () => {
    const escenarios = escenariosDe({ url: 'http://tkmallalliancea01.top/wap', esperado: 'malicioso', respuesta: null })
    assert.deepEqual(
      escenarios.map(([nombre, resultado]) => [nombre, resultado.nivel]),
      [
        ['sin respuesta de la función', 'amarillo'],
        ['el sitio no respondió', 'amarillo'],
      ],
    )
  })

  test('un legítimo en Precaución hace fallar la evaluación', () => {
    const completa = evaluarCompleta([{ url: 'http://www.lanacion.com.ar/', esperado: 'legitimo', respuesta: { fallo: 'tiempo', cadena: ['http://www.lanacion.com.ar/'] } }], [])
    const fallas = verificarUmbrales({ ...evaluar(), completa }, leerUmbrales())
    assert.equal(fallas.length, 1)
    assert.match(fallas[0], /Revisión completa/)
  })
})

describe('sitios populares en la evaluación', () => {
  test('la lista de populares no tapa ningún phishing de la muestra real', () => {
    assert.deepEqual(evaluarCompleta().tapadosPorLaLista, [])
  })

  test('si un phishing con señales chicas estuviera en la lista, se cuenta y hace fallar la evaluación', () => {
    const url = 'http://tienda-ejemplo.xyz/'
    const tapados = phishingQueTapaLaLista([url], new Map([['tienda-ejemplo.xyz', 10]]))
    assert.deepEqual(tapados, [url])
    const fallas = verificarUmbrales({ ...evaluar(), completa: { errores: [], tapadosPorLaLista: tapados } }, leerUmbrales())
    assert.equal(fallas.length, 1)
    assert.match(fallas[0], /Sitios populares/)
  })

  test('la lista que lee la evaluación es la publicada', () => {
    const populares = leerPopulares()
    assert.equal(populares.get('google.com'), 1)
    assert.equal(populares.get('ole.com.ar'), 7370)
  })
})
