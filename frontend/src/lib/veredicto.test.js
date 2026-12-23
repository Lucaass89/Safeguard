import assert from 'node:assert/strict'
import { test } from 'node:test'
import { analizar, combinarConEnriquecimiento, marcarSinAbrir } from './analisis.js'
import { nuevaSenal } from './puntaje.js'
import {
  casoGuardado,
  desarmar,
  fraseOficial,
  motivosCortos,
  motivosOrdenados,
  notaSinContenido,
  porQueSinVerificar,
  SIN_ABRIR,
  SIN_BASE,
  SIN_CONTENIDO,
  textoAlerta,
  veredictoDe,
} from './veredicto.js'

test('"Seguro" solo para el dominio oficial de una marca de la lista', () => {
  assert.equal(veredictoDe(analizar('https://www.google.com/search?q=clima')).titulo, 'Seguro')
  assert.equal(veredictoDe(analizar('https://www.mercadolibre.com.ar')).titulo, 'Seguro')
})

test('un dominio desconocido sin señales no promete seguridad', () => {
  const r = analizar('https://www.panaderiadelbarrio.com.ar')
  assert.equal(r.nivel, 'verde')
  assert.equal(veredictoDe(r).titulo, 'Sin señales de riesgo')
})

test('verde con algo sin verificar o en plataforma de terceros no es "Seguro"', () => {
  assert.equal(veredictoDe({ nivel: 'verde', dominio: 'google.com', sinVerificar: true }).clave, 'sin_senales')
  assert.equal(veredictoDe({ nivel: 'verde', dominio: 'google.com', plataforma: { tipo: 'contenido' } }).clave, 'sin_senales')
  assert.equal(veredictoDe({ nivel: 'verde', dominio: 'g0ogle.com', dominioDestino: 'google.com' }).clave, 'seguro')
})

test('los demás niveles y cualquier valor raro', () => {
  assert.equal(veredictoDe({ nivel: 'amarillo' }).titulo, 'Precaución')
  assert.equal(veredictoDe({ nivel: 'rojo' }).titulo, 'Peligroso')
  assert.equal(veredictoDe({ nivel: 'gris' }).titulo, 'No pudimos verificarlo')
  assert.equal(veredictoDe({ nivel: 'otro' }).titulo, 'No pudimos verificarlo')
  assert.equal(veredictoDe(null).titulo, 'No pudimos verificarlo')
})

test('los typosquats de las regresiones nunca salen como "Seguro" ni "Sin señales de riesgo"', () => {
  for (const entrada of ['wwww.tikt0ok.-com', "wwww.tikt'ok.-com", 'www.g0ogle.com', 'tikt0ok.com']) {
    const { clave } = veredictoDe(analizar(entrada))
    assert.ok(!['seguro', 'sin_senales'].includes(clave), `${entrada} salió ${clave}`)
  }
})

test('por qué no se pudo verificar, en una línea', () => {
  assert.equal(porQueSinVerificar(analizar('wwww.tikt0ok.-com')), 'El enlace no es válido.')
  assert.equal(porQueSinVerificar(analizar('intent://algo#Intent;end')), 'No es una dirección web: abre otra aplicación.')
  assert.equal(porQueSinVerificar(analizar('https://bit.ly/abc123')), 'Es un acortador y no pudimos ver a dónde lleva.')
  assert.equal(porQueSinVerificar({ nivel: 'gris', sinVerificar: true, motivos: [SIN_ABRIR] }), null)
  assert.equal(
    porQueSinVerificar({ nivel: 'gris', sinVerificar: true, motivos: [SIN_BASE] }),
    'No pudimos consultar la base de amenazas.',
  )
  assert.equal(porQueSinVerificar(analizar('https://www.google.com')), null)
})

test('si el sitio no responde, no va arriba como error: va abajo como nota informativa', () => {
  const local = analizar('https://ejemplo.com.ar/')
  const final = combinarConEnriquecimiento(local, { fallo: 'conexion', cadena: [] })
  assert.equal(porQueSinVerificar(final), null)
  assert.equal(notaSinContenido(final), SIN_CONTENIDO)
  assert.equal(notaSinContenido({ nivel: 'gris', motivos: [SIN_ABRIR] }), SIN_CONTENIDO)
  assert.equal(notaSinContenido(local), null)
  assert.ok(!/error|inocente|seguro/i.test(SIN_CONTENIDO))

  const { lista } = motivosCortos(final.motivos, { senales: final.senales, sinContenido: true })
  assert.ok(!lista.some((motivo) => /conexión/.test(motivo)))

  const acortado = combinarConEnriquecimiento(analizar('https://bit.ly/abc123'), { fallo: 'tiempo', cadena: [] })
  assert.equal(porQueSinVerificar(acortado), 'Es un acortador y no pudimos ver a dónde lleva.')
})

test('un sitio oficial que no pudimos abrir sigue en gris, pero dice que la dirección es la oficial', () => {
  const banco = analizar('https://hb.redlink.com.ar/bna/login.htm')
  assert.equal(veredictoDe(banco).titulo, 'Seguro')
  for (const fallo of ['tls', 'tiempo', 'conexion']) {
    const final = combinarConEnriquecimiento(banco, { fallo, cadena: [banco.url], destino: banco.url })
    assert.equal(final.nivel, 'gris', fallo)
    assert.equal(
      porQueSinVerificar(final),
      'Es la dirección oficial de Red Link, donde varios bancos tienen su home banking, pero no pudimos abrir la página para confirmarlo.',
    )
  }
  assert.match(porQueSinVerificar(marcarSinAbrir(analizar('https://www.google.com'), SIN_ABRIR)), /^Es la dirección oficial de Google, pero/)

  const inexistente = combinarConEnriquecimiento(analizar('https://no-existe.bna.com.ar/'), { fallo: 'no_resuelve', cadena: [] })
  assert.equal(porQueSinVerificar(inexistente), null)
  const conClaveALaVista = combinarConEnriquecimiento(analizar('https://www.google.com/?clave=1234'), { fallo: 'tiempo', cadena: [] })
  assert.equal(conClaveALaVista.nivel, 'amarillo')
  assert.equal(porQueSinVerificar(conClaveALaVista), null)
})

test('la frase del sitio oficial nombra la marca y aclara cuál es si el nombre solo no alcanza', () => {
  assert.equal(fraseOficial('www.mercadolibre.com.ar'), 'Es la dirección oficial de Mercado Libre')
  assert.equal(fraseOficial('hb.redlink.com.ar'), 'Es la dirección oficial de Red Link, donde varios bancos tienen su home banking')
  assert.equal(fraseOficial('safeguard-ar.vercel.app'), 'Es una dirección oficial')
})

test('motivos cortos: tres a la vista y el resto plegado, sin repetir la nota', () => {
  const motivos = ['Uno.', 'Dos.', 'Tres.', 'Cuatro.', SIN_ABRIR]
  assert.deepEqual(motivosCortos(motivos).visibles, ['Uno.', 'Dos.', 'Tres.'])
  assert.equal(motivosCortos(motivos).ocultos, 2)
  assert.equal(motivosCortos(motivos, { abierto: true }).visibles.length, 5)
  assert.equal(motivosCortos(motivos, { sinContenido: true }).lista.includes(SIN_ABRIR), false)
})

test('dos señales que dicen lo mismo se muestran una sola vez, la más fuerte', () => {
  const senales = [
    nuevaSenal({ id: 'pdf_marca_ajena', grupo: 'pdf_marca', peso: 25, fuerza: 'media', texto: 'El PDF habla de Banco Nación, pero el enlace va a otro lado.' }),
    nuevaSenal({ id: 'msj_se_hace_pasar', grupo: 'msj_marca', peso: 45, fuerza: 'fuerte', texto: 'Se presenta como Banco Nación.' }),
    nuevaSenal({ id: 'marca_nombre', grupo: 'marca', peso: 55, fuerza: 'fuerte', texto: 'Usa el nombre de Banco Nación.' }),
    nuevaSenal({ id: 'msj_apuro', grupo: 'msj_presion', peso: 12, fuerza: 'media', texto: 'Te apura.' }),
    nuevaSenal({ id: 'tld_barato', grupo: 'debiles', peso: 20, fuerza: 'debil', texto: 'El final .xyz se usa mucho.' }),
    nuevaSenal({ id: 'tld_barato', grupo: 'debiles', peso: 10, fuerza: 'debil', texto: 'El final .top se usa mucho.' }),
  ]
  const { lista, repetidos } = motivosCortos(senales.map((senal) => senal.texto), { senales })
  assert.deepEqual(lista, ['Usa el nombre de Banco Nación.', 'Te apura.', 'El final .xyz se usa mucho.'])
  assert.equal(repetidos.get('Se presenta como Banco Nación.'), 'Usa el nombre de Banco Nación.')
  assert.equal(repetidos.get('El final .top se usa mucho.'), 'El final .xyz se usa mucho.')
})

test('dos marcas distintas en la dirección se muestran las dos', () => {
  const senales = ['Usa el nombre de Banco Nación.', 'Usa el nombre de Netflix.'].map((texto) => nuevaSenal({ id: 'marca_nombre', grupo: 'marca', peso: 55, fuerza: 'fuerte', texto }))
  assert.equal(motivosCortos(senales.map((senal) => senal.texto), { senales }).lista.length, 2)
})

test('los motivos salen ordenados por fuerza y peso, con las frases de una señal juntas', () => {
  const r = analizar('http://mercadolibre.pagos-seguridad.click/premio')
  const orden = motivosOrdenados(r.motivos, r.senales)
  assert.match(orden[0], /Mercado Libre/)
  assert.ok(orden.findIndex((m) => m.startsWith('El final .click')) > orden.findIndex((m) => m.includes('"pagos"')))
  assert.ok(orden.some((m) => m.startsWith('No tiene candado') && m.includes('no escribas claves')))
  assert.equal(new Set(orden).size, orden.length)
})

test('ningún texto de la tarjeta dice que el sitio es seguro o está garantizado', async () => {
  const { queHacer } = await import('./analisis.js')
  for (const nivel of ['rojo', 'amarillo', 'verde', 'gris']) {
    assert.ok(!/\bes seguro\b|garantizad/i.test(queHacer(nivel)), nivel)
  }
  assert.match(queHacer('verde'), /^No encontramos señales de riesgo\. Esto no garantiza que el sitio sea seguro/)
  assert.match(queHacer('amarillo'), /algo raro/)
})

test('la alerta lleva el dominio desarmado para que no se vuelva un enlace', () => {
  assert.equal(desarmar('g0ogle.com'), 'g0ogle[.]com')
  const r = analizar('www.g0ogle.com')
  const texto = textoAlerta(r, veredictoDe(r).titulo)
  assert.ok(texto.startsWith(`SafeLink: ${veredictoDe(r).titulo}.`))
  assert.ok(texto.includes('g0ogle[.]com'))
  assert.ok(!texto.includes('g0ogle.com'))
  assert.equal(textoAlerta({ nivel: 'verde', dominio: 'whatsapp', motivos: [] }, 'Sin señales de riesgo'), 'SafeLink: Sin señales de riesgo.')
})

test('un caso del historial rearma la comparación solo con lo que se guardó', () => {
  const r = analizar('www.g0ogle.com')
  const caso = casoGuardado({
    nivel_riesgo: r.nivel,
    url_analizada: r.url,
    dominio: r.dominio,
    explicacion: r.motivos.join(' '),
  })
  assert.equal(caso.nivel, r.nivel)
  assert.ok(caso.diferencia)
  assert.ok(caso.motivos.includes(caso.diferencia.frase))
  assert.equal(casoGuardado({ nivel_riesgo: 'gris', url_analizada: '', dominio: '', explicacion: '' }).sinVerificar, true)
})
