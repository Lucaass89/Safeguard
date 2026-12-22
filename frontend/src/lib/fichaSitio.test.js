import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { analizar, combinarConEnriquecimiento, marcarSinAbrir } from './analisis.js'
import { avisoDeCambio, datosConFoto, direccionParaFoto, enLista, fichaDelSitio, hace, respuestaDe, resultadoConFoto, zonasDeLaFoto } from './fichaSitio.js'
import { numerosDe } from './marcasVista.js'
import { motivosCortos, SIN_ABRIR, VISTO_A_MEDIAS } from './veredicto.js'

const NADA = { clave: false, tarjeta: false, codigo: false, datos: false }
const foto = (datos) => ({ imagen: 'data:image/webp;base64,AA==', url: '', titulo: '', encabezado: '', logo: '', descarga: '', pide: NADA, ...datos })

function revisado(url, extra = {}) {
  const base = analizar(url)
  const datos = { destino: url, cadena: [url], dominio: base.dominio, edad_dias: 900, ...extra }
  return { ...combinarConEnriquecimiento(base, datos), revision: { url, base, extra: datos, abrio: true, fallo: false } }
}

describe('resultadoConFoto', () => {
  const url = 'https://acceso.example.net/'

  test('la página se arma sola y recién ahí pide la clave de un banco', () => {
    const banco = foto({ url, titulo: 'Banco Galicia', pide: { ...NADA, clave: true } })
    const viejo = revisado(url)
    assert.equal(viejo.nivel, 'verde')
    const enViejo = resultadoConFoto(viejo, banco)
    assert.equal(enViejo.subio, true)
    assert.equal(enViejo.resultado.nivel, 'amarillo')
    assert.match(enViejo.resultado.motivos.join(' '), /el título menciona Banco Galicia/)
    assert.equal(avisoDeCambio(viejo, enViejo.resultado), 'Al abrir la página vimos que pide tu clave, así que el resultado pasó a amarillo.')
    const nuevo = revisado(url, { edad_dias: 6 })
    assert.notEqual(nuevo.nivel, 'rojo')
    assert.equal(resultadoConFoto(nuevo, banco).resultado.nivel, 'rojo')
  })

  test('si el servidor no lo pudo abrir pero la foto sí, deja de decir que no se abrió', () => {
    const base = analizar(url)
    const antes = { ...marcarSinAbrir(combinarConEnriquecimiento(base, null), SIN_ABRIR), revision: { url, base, extra: null, abrio: false, fallo: false } }
    assert.equal(antes.nivel, 'gris')
    const { resultado, subio } = resultadoConFoto(antes, foto({ url, titulo: 'Panadería' }))
    assert.equal(subio, false)
    assert.equal(resultado.nivel, 'gris')
    assert.ok(resultado.motivos.includes(VISTO_A_MEDIAS))
    assert.ok(!resultado.motivos.includes(SIN_ABRIR))
  })

  test('una foto común nunca baja el color ni lo cambia', () => {
    const verde = revisado(url)
    assert.deepEqual(resultadoConFoto(verde, foto({ url, titulo: 'Panadería' })), { resultado: verde, subio: false })
    const rojo = revisado('https://galicia-seguridad-clientes.xyz/')
    assert.equal(rojo.nivel, 'rojo')
    assert.equal(resultadoConFoto(rojo, foto({ url: 'https://galicia-seguridad-clientes.xyz/' })).resultado, rojo)
  })

  test('si termina en el sitio oficial, su ingreso no cuenta en contra', () => {
    const antes = revisado(url)
    const { resultado } = resultadoConFoto(antes, foto({ url: 'https://www.galicia.ar/ingreso', titulo: 'Banco Galicia', pide: { ...NADA, clave: true } }))
    assert.notEqual(resultado.nivel, 'rojo')
    assert.doesNotMatch(resultado.motivos.join(' '), /no es el oficial/)
  })

  test('si salta sola a un sitio que imita a una marca, se revisa ese sitio', () => {
    const { resultado, subio } = resultadoConFoto(revisado(url), foto({ url: 'https://mercadopago-verificar-cuenta.xyz/', pide: { ...NADA, clave: true } }))
    assert.equal(subio, true)
    assert.equal(resultado.nivel, 'rojo')
    assert.equal(resultado.dominioDestino, 'mercadopago-verificar-cuenta.xyz')
  })

  test('si al abrirla baja una app, pasa a rojo', () => {
    const { resultado } = resultadoConFoto(revisado(url), foto({ imagen: null, url, descarga: 'banco.apk' }))
    assert.equal(resultado.nivel, 'rojo')
    assert.equal(resultadoConFoto(revisado(url), foto({ imagen: null, url, descarga: 'menu.pdf' })).subio, false)
  })

  test('un ingreso común sigue verde', () => {
    assert.equal(resultadoConFoto(revisado(url), foto({ url, titulo: 'Club', pide: { ...NADA, clave: true } })).resultado.nivel, 'verde')
  })

  test('sin datos de la revisión, o si la foto falló, queda como estaba', () => {
    const guardado = { nivel: 'verde', url, motivos: [] }
    assert.equal(resultadoConFoto(guardado, foto({ url })).resultado, guardado)
    const antes = revisado(url)
    assert.equal(resultadoConFoto(antes, { fallo: 'tiempo' }).resultado, antes)
  })

  test('una dirección ya denunciada en la lista sube a rojo', () => {
    const { resultado } = resultadoConFoto(revisado(url), foto({ url: 'https://otra.example.org/' }), { nivel: 'rojo', origen: 'openphish' })
    assert.equal(resultado.nivel, 'rojo')
  })
})

test('datosConFoto suma lo que se vio sin perder lo anterior', () => {
  const extra = datosConFoto({ destino: 'https://a.example.net/', encabezado: 'Hola', formulario_clave: true, edad_dias: 3, fallo: 'tiempo' }, foto({ url: 'https://www.a.example.net/x', encabezado: 'Chau', pide: { ...NADA, tarjeta: true } }), 'https://a.example.net/')
  assert.equal(extra.formulario_clave, true)
  assert.equal(extra.formulario_tarjeta, true)
  assert.equal(extra.encabezado, 'Hola · Chau')
  assert.equal(extra.edad_dias, 3)
  assert.equal('fallo' in extra, false)
})

test('direccionParaFoto', () => {
  assert.equal(direccionParaFoto({ url: 'https://a.example.net/x#secreto' }), 'https://a.example.net/x')
  assert.equal(direccionParaFoto({ contenido: 'mensaje', url: 'mensaje-whatsapp' }), null)
  assert.equal(direccionParaFoto({ contenido: 'mensaje', url: 'x', revision: { url: 'https://b.example.net/' } }), 'https://b.example.net/')
  assert.equal(direccionParaFoto({ url: 'https://a.example.net/', falloAlSeguir: 'no_resuelve' }), null)
  assert.equal(direccionParaFoto({ url: 'https://a.example.net/', sinSitio: true }), null)
  assert.equal(direccionParaFoto({ url: 'mailto:a@example.net' }), null)
  assert.equal(direccionParaFoto(null), null)
})

test('zonasDeLaFoto numera el campo igual que el motivo', () => {
  const url = 'https://acceso.example.net/'
  const zonas = [
    { que: 'clave', x: 0.1, y: 0.4, w: 0.8, h: 0.06 },
    { que: 'clave', x: 0.1, y: 0.5, w: 0.8, h: 0.06 },
    { que: 'datos', x: 0.1, y: 0.3, w: 0.8, h: 0.06 },
  ]
  const vista = foto({ url, titulo: 'Banco Galicia', pide: { ...NADA, clave: true }, zonas })
  const { resultado } = resultadoConFoto(revisado(url, { edad_dias: 6 }), vista)
  const { visibles } = motivosCortos(resultado.motivos, { senales: resultado.senales })
  const numeros = numerosDe(visibles)
  const [primera, segunda, datos] = zonasDeLaFoto(resultado, vista, numeros)
  assert.equal(primera.numero, visibles.findIndex((motivo) => /menciona Banco Galicia/.test(motivo)) + 1)
  assert.equal(primera.texto, 'Acá pide tu clave')
  assert.equal(segunda.numero, null)
  assert.equal(datos.numero, null)
  assert.deepEqual(zonasDeLaFoto(revisado(url), vista, new Map()), [])
  assert.deepEqual(zonasDeLaFoto(resultado, foto({ url }), numeros), [])
})

test('respuestaDe', () => {
  assert.match(respuestaDe(404), /no existe/)
  assert.match(respuestaDe(403), /No dejó entrar/)
  assert.match(respuestaDe(503), /está fallando/)
})

test('hace', () => {
  assert.deepEqual([0, 1, 5, 59, 90, 370, 800, 7300, NaN].map(hace), ['hoy', 'ayer', 'hace 5 días', 'hace 59 días', 'hace 3 meses', 'hace más de un año', 'hace 2 años', 'hace 20 años', ''])
})

test('fichaDelSitio', () => {
  const url = 'https://bit.ly/abc'
  const base = analizar(url)
  const extra = { destino: 'https://acceso.example.net/', cadena: [url, 'https://acceso.example.net/'], dominio: 'example.net', titulo: 'Acceso', formulario_clave: true, edad_dias: 4 }
  const resultado = { ...combinarConEnriquecimiento(base, extra), revision: { url, base, extra } }
  assert.deepEqual(
    fichaDelSitio(resultado).map(({ id, valor, tono }) => [id, valor, tono ?? null]),
    [
      ['titulo', 'Acceso', null],
      ['destino', 'bit.ly', 'mal'],
      ['pide', 'Tu clave', 'mal'],
      ['edad', 'Hace 4 días', 'mal'],
    ],
  )
  assert.deepEqual(fichaDelSitio({ nivel: 'gris', url }), [])
  assert.deepEqual(fichaDelSitio({ nivel: 'gris', url, revision: { url, extra: { fallo: 'tiempo' } } }), [])
  assert.equal(fichaDelSitio({ nivel: 'verde', url: 'https://a.example.net/' }, foto({ url: 'https://a.example.net/', titulo: 'Club' }))[0].valor, 'Club')
})

test('enLista', () => {
  assert.equal(enLista([]), '')
  assert.equal(enLista(['a']), 'a')
  assert.equal(enLista(['a', 'b', 'c']), 'a, b y c')
})
