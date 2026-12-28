import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { analizar, combinarConEnriquecimiento, marcarSinAbrir } from './analisis.js'
import { analizarWhatsapp } from './analisisWhatsapp.js'
import { avisoDeCambio, datosConFoto, direccionParaFoto, enLista, fichaDelSitio, hace, nombresNuevosDeLaFoto, respuestaDe, resultadoConFoto, zonasDeLaFoto } from './fichaSitio.js'
import { numerosDe } from './marcasVista.js'
import { CON_ERROR, motivosCortos, notaSinContenido, SIN_ABRIR, SIN_CONTENIDO, SIN_DEJAR_VER, VISTO_A_MEDIAS } from './veredicto.js'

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

describe('cuando el sitio no deja ver la página', () => {
  const url = 'https://acceso.example.net/'
  const control = foto({ url, titulo: 'Un momento…', estado: 403 })
  const frenado = (datos = {}) => revisado(url, { titulo: 'Just a moment...', estado: 403, ...datos })
  const fila = (filas, id) => filas.find((una) => una.id === id)?.valor
  const sinAbrir = () => {
    const base = analizar(url)
    return { ...marcarSinAbrir(combinarConEnriquecimiento(base, null), SIN_ABRIR), revision: { url, base, extra: null, fallo: false } }
  }

  test('un sitio desconocido con un control pasa de verde a gris y lo explica', () => {
    const antes = frenado()
    assert.equal(antes.nivel, 'verde')
    assert.equal(antes.contenidoRevisado, false)
    assert.equal(notaSinContenido(antes), SIN_CONTENIDO)
    const { resultado, subio } = resultadoConFoto(antes, control)
    assert.equal(subio, true)
    assert.equal(resultado.nivel, 'gris')
    assert.ok(resultado.motivos.includes(SIN_DEJAR_VER))
    assert.equal(notaSinContenido(resultado), null)
    assert.equal(avisoDeCambio(antes, resultado), 'El sitio no nos dejó ver la página, así que el resultado pasó a gris.')
  })

  test('la ficha dice que no lo sabemos en vez de decir que no pide nada', () => {
    const filas = fichaDelSitio(frenado(), control)
    assert.equal(fila(filas, 'estado'), 'Un control de «no soy un robot», no la página')
    assert.equal(fila(filas, 'pide'), 'No lo sabemos: no llegamos a ver la página')
    assert.equal(fila(fichaDelSitio(frenado()), 'pide'), 'No lo sabemos: no llegamos a ver la página')
    assert.equal(fila(fichaDelSitio(revisado(url), foto({ url, titulo: 'Panadería' })), 'pide'), 'No vimos que pida claves ni tarjetas')
    const caida = fichaDelSitio(revisado(url, { estado: 500 }), foto({ url, titulo: 'Error', estado: 500 }))
    assert.equal(fila(caida, 'estado'), 'El sitio está fallando (error 500)')
    assert.equal(fila(caida, 'pide'), 'No lo sabemos: no llegamos a ver la página')
  })

  test('si el sitio es oficial o de los más visitados, sigue verde', () => {
    const oficial = 'https://www.galicia.ar/'
    const banco = revisado(oficial, { titulo: 'Access Denied', estado: 403 })
    assert.equal(resultadoConFoto(banco, foto({ url: oficial, titulo: 'Access Denied', estado: 403 })).resultado, banco)
    const conocido = 'https://example.net/'
    const visitado = revisado(conocido, { titulo: 'Just a moment...', estado: 403, puesto_popular: 900 })
    assert.equal(visitado.puestoPopular, 900)
    const enVisitado = foto({ url: conocido, titulo: 'Un momento…', estado: 403 })
    assert.equal(resultadoConFoto(visitado, enVisitado).resultado, visitado)
    assert.equal(fila(fichaDelSitio(visitado, enVisitado), 'pide'), 'No lo sabemos: no llegamos a ver la página')
  })

  test('en un correo cuenta el sitio del enlace, no el de quien escribe', () => {
    const enCorreo = (direccion, datos) => {
      const base = { ...analizar('https://remitente.example.org/'), contenido: 'correo' }
      const extra = { destino: direccion, cadena: [direccion], titulo: 'Access Denied', estado: 403, edad_dias: 900, ...datos }
      return { ...combinarConEnriquecimiento(base, extra), revision: { url: direccion, base, extra, fallo: false } }
    }
    const nivel = (antes) => resultadoConFoto(antes, foto({ url: antes.revision.url, titulo: 'Access Denied', estado: 403 })).resultado.nivel
    assert.equal(nivel(enCorreo('https://www.example.net/x', { dominio: 'example.net', puesto_popular: 900 })), 'verde')
    assert.equal(nivel(enCorreo('https://www.galicia.ar/x', { dominio: 'galicia.ar' })), 'verde')
    assert.equal(nivel(enCorreo('https://acceso.example.net/x', { dominio: 'example.net', puesto_popular: 900 })), 'gris')
    assert.equal(nivel(enCorreo('https://www.example.net/x', { dominio: 'example.net' })), 'gris')
  })

  test('alcanza con que uno de los dos haya visto la página', () => {
    const vista = revisado(url, { titulo: 'Panadería', estado: 200 })
    assert.equal(resultadoConFoto(vista, control).resultado, vista)
    assert.equal(datosConFoto(vista.revision.extra, control, url).titulo, 'Panadería')
    const { resultado, subio } = resultadoConFoto(frenado(), foto({ url, titulo: 'Panadería', estado: 200 }))
    assert.equal(subio, false)
    assert.equal(resultado.nivel, 'verde')
    assert.equal(resultado.contenidoRevisado, true)
    assert.equal(notaSinContenido(resultado), null)
  })

  test('si el servidor no pudo abrirlo, la foto de un control no cuenta como verlo', () => {
    const { resultado, subio } = resultadoConFoto(sinAbrir(), control)
    assert.equal(subio, false)
    assert.equal(resultado.nivel, 'gris')
    assert.ok(resultado.motivos.includes(SIN_DEJAR_VER))
    assert.ok(!resultado.motivos.includes(VISTO_A_MEDIAS))
    const caido = resultadoConFoto(sinAbrir(), foto({ url, titulo: 'Bad gateway', estado: 502 })).resultado
    assert.ok(caido.motivos.includes(CON_ERROR))
    assert.ok(!caido.motivos.includes(VISTO_A_MEDIAS))
  })

  test('una clave a la vista pesa más que el título de control', () => {
    const trampa = foto({ url, titulo: 'Security check', pide: { ...NADA, clave: true } })
    assert.equal(fila(fichaDelSitio(revisado(url), trampa), 'pide'), 'Tu clave')
    assert.equal(fila(fichaDelSitio(revisado(url), trampa), 'estado'), undefined)
  })

  test('un control falso que hace pegar una orden da rojo', () => {
    const antes = revisado(url)
    const { resultado, subio } = resultadoConFoto(antes, foto({ url, titulo: 'Verify you are human', control: false, orden: true }))
    assert.equal(subio, true)
    assert.equal(resultado.nivel, 'rojo')
    assert.match(resultado.motivos.join(' '), /pegar una orden/)
    assert.equal(avisoDeCambio(antes, resultado), 'Al abrir la página vimos que te hace pegar una orden en tu computadora, así que el resultado pasó a rojo.')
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

test('la foto de un enlace de un mensaje no dice que te manda a otro sitio', () => {
  const url = 'https://tienda-linda.com/oferta'
  const base = analizarWhatsapp(`Mirá https://bit.ly/abc y también ${url} cuando puedas`)
  const extra = { destino: url, cadena: [url], dominio: 'tienda-linda.com', edad_dias: 900 }
  const antes = { ...combinarConEnriquecimiento(base, extra, { de: url }), revision: { url, base, extra, abrio: true, fallo: false } }
  const { resultado } = resultadoConFoto(antes, foto({ url, titulo: 'Tienda', pide: { ...NADA, clave: true } }))
  assert.doesNotMatch(resultado.motivos.join(' '), /te manda a otro sitio/)
  assert.equal(resultado.destino, undefined)
})

test('respuestaDe', () => {
  assert.match(respuestaDe(404), /no existe/)
  assert.match(respuestaDe(403), /No dejó entrar/)
  assert.match(respuestaDe(503), /está fallando/)
  assert.match(respuestaDe(403, true), /no soy un robot/)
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

describe('la foto que termina en otro sitio', () => {
  const revision = { url: 'https://tienda-linda.com/promo', extra: { cadena: ['https://tienda-linda.com/promo', 'https://pagos.otro-sitio.com/'], destino: 'https://pagos.otro-sitio.com/', dominio: 'otro-sitio.com' } }

  test('busca solo los nombres que no se habían buscado', () => {
    assert.deepEqual(nombresNuevosDeLaFoto({ url: 'https://clave.otro-sitio.com/ya' }, revision), ['clave.otro-sitio.com'])
    assert.deepEqual(nombresNuevosDeLaFoto({ url: 'https://ingreso.sitio-raro.com/' }, revision), ['sitio-raro.com', 'ingreso.sitio-raro.com'])
  })

  test('si termina donde ya se había mirado, no busca nada', () => {
    assert.deepEqual(nombresNuevosDeLaFoto({ url: 'https://www.tienda-linda.com/promo' }, revision), [])
    assert.deepEqual(nombresNuevosDeLaFoto({ url: 'https://pagos.otro-sitio.com/x' }, revision), [])
    assert.deepEqual(nombresNuevosDeLaFoto({ url: null }, revision), [])
    assert.deepEqual(nombresNuevosDeLaFoto({ url: 'https://sitio-raro.com/' }, null), [])
  })
})
