import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  analizar,
  combinarConAmenaza,
  combinarConEnriquecimiento,
  esNotaConTitulo,
  iframeAjeno,
  marcarSinAbrir,
  marcarSinVerificar,
  SIN_FORMATO,
} from './analisis.js'
import { analizarWhatsapp, enlacesEn } from './analisisWhatsapp.js'

describe('nunca da Seguro si la dirección no se puede verificar', () => {
  for (const entrada of [
    'wwww.tikt0ok.-com',
    "wwww.tikt'ok.-com",
    'tiktok.-com',
    'sitio..com',
    'hola',
    'ejemplo.c0m',
    'exa_mple.com',
    '-banco.com',
  ]) {
    test(entrada, () => {
      const resultado = analizar(entrada)
      assert.ok(resultado, 'tiene que poder leerse como enlace')
      assert.notEqual(resultado.nivel, 'verde')
      assert.equal(resultado.sinVerificar, true)
    })
  }

  test('queda en gris con el motivo de formato', () => {
    const resultado = analizar('ejemplo.-com')
    assert.equal(resultado.nivel, 'gris')
    assert.equal(resultado.motivos[0], SIN_FORMATO)
  })

  test('un dominio inválido que imita una marca queda en Sospechoso, sin verificar', () => {
    const resultado = analizar("wwww.tikt'ok.-com")
    assert.equal(resultado.nivel, 'amarillo')
    assert.equal(resultado.sinVerificar, true)
    assert.equal(resultado.motivos[0], SIN_FORMATO)
    assert.ok(resultado.motivos.some((motivo) => motivo.includes('TikTok (tiktok.com)')))
  })
})

describe('doble w y letras cambiadas', () => {
  test('wwww. no pasa como verde', () => {
    const resultado = analizar('wwww.tiktok.com')
    assert.equal(resultado.nivel, 'amarillo')
    assert.ok(resultado.motivos.some((motivo) => motivo.includes('"wwww."')))
  })

  test('ww. no pasa como verde', () => {
    assert.notEqual(analizar('ww.mercadolibre.com.ar').nivel, 'verde')
  })

  test('una letra cambiada por un número es Peligroso; una letra de más en una marca corta, Precaución', () => {
    assert.equal(analizar('www.g0ogle.com').nivel, 'rojo')
    assert.equal(analizar('tikt0ok.com').nivel, 'amarillo')
  })

  test('paypa1.com es Peligroso aun sin otra señal', () => {
    assert.equal(analizar('https://paypa1.com').nivel, 'rojo')
    assert.equal(analizar('https://paypa1.com/login').nivel, 'rojo')
  })
})

describe('URL malformada', () => {
  for (const entrada of ['http://', 'ht!tp://exa mple']) {
    test(JSON.stringify(entrada), () => {
      const resultado = analizar(entrada)
      assert.equal(resultado.nivel, 'gris')
      assert.equal(resultado.motivos[0], SIN_FORMATO)
    })
  }

  test('javascript: es rojo y ftp: no se puede verificar', () => {
    assert.equal(analizar('javascript:alert(1)').nivel, 'rojo')
    assert.equal(analizar('ftp://sitio.com').nivel, 'gris')
  })
})

describe('sitios reales siguen en verde', () => {
  for (const entrada of ['https://www.google.com', 'mercadolibre.com.ar', 'https://www.argentina.gob.ar']) {
    test(entrada, () => {
      const resultado = analizar(entrada)
      assert.equal(resultado.nivel, 'verde')
      assert.equal(resultado.sinVerificar, false)
    })
  }

  test('www. normal no suma', () => {
    assert.equal(analizar('www.google.com').puntuacion, 0)
    assert.equal(analizar('www.google.com').nivel, 'verde')
  })
})

describe('lo que no se pudo verificar después', () => {
  test('si no se pudo abrir el sitio, un verde pasa a gris', () => {
    const final = marcarSinVerificar(analizar('ejemplo.com'), 'No pudimos abrir el sitio.')
    assert.equal(final.nivel, 'gris')
    assert.ok(final.motivos.includes('No pudimos abrir el sitio.'))
  })

  test('un rojo sigue rojo', () => {
    assert.equal(marcarSinVerificar(analizar('www.g0ogle.xyz'), 'x.').nivel, 'rojo')
  })

  test('una imitación de marca sigue en Sospechoso aunque no se pueda abrir', () => {
    assert.equal(marcarSinVerificar(analizar('tikt0ok.com'), 'x.').nivel, 'amarillo')
  })

  test('la base de amenazas no lo vuelve verde', () => {
    assert.equal(combinarConAmenaza(analizar('ejemplo.-com'), null).nivel, 'gris')
  })

  test('el enriquecimiento no lo vuelve verde', () => {
    assert.equal(combinarConEnriquecimiento(analizar('ejemplo.-com'), { dominio: 'ejemplo.-com' }).nivel, 'gris')
  })

  test('un acortador que termina en un dominio inválido queda sin verificar', () => {
    const final = combinarConEnriquecimiento(analizar('https://bit.ly/abc'), {
      acortado: true,
      destino: 'https://wwww.tikt0ok.-com/',
      dominio: 'tikt0ok.-com',
    })
    assert.notEqual(final.nivel, 'verde')
    assert.equal(final.sinVerificar, true)
  })
})

describe('enlaces en un texto compartido o copiado', () => {
  test('saca el enlace de un mensaje', () => {
    assert.deepEqual(enlacesEn('Mirá esto: https://g0ogle.com/premio ya'), ['https://g0ogle.com/premio'])
  })

  test('encuentra un dominio sin https', () => {
    assert.deepEqual(enlacesEn('entrá a mercadolibr3.com'), ['mercadolibr3.com'])
  })

  test('destapa un enlace camuflado', () => {
    assert.ok(enlacesEn('hxxps://banco-seguro[.]xyz/login').some((enlace) => enlace.includes('banco-seguro.xyz')))
  })

  test('no se come las w de más', () => {
    assert.deepEqual(enlacesEn('Mirá esto wwww.tikt0ok.-com/video'), ['wwww.tikt0ok.-com/video'])
    assert.deepEqual(enlacesEn('entrá a www.google.com'), ['www.google.com'])
  })

  test('un texto sin enlaces no devuelve nada', () => {
    assert.deepEqual(enlacesEn('Hola, ¿cómo andás?'), [])
  })
})

describe('mensajes', () => {
  test('un mensaje con un enlace inválido no da verde', () => {
    const resultado = analizarWhatsapp('Mirá esto: https://wwww.tikt0ok.-com/video')
    assert.notEqual(resultado.nivel, 'verde')
    assert.equal(resultado.sinVerificar, true)
  })

  test('revisar el enlace en el servidor no baja el nivel que ya tenía el texto del mensaje', () => {
    const texto = 'Hola, soy del Banco. Tu cuenta se bloquea hoy. Mandame el código que te llegó por SMS y entrá acá: bit.ly/3xYzAbc'
    const local = analizarWhatsapp(texto)
    assert.equal(local.nivel, 'rojo')
    const final = combinarConEnriquecimiento(local, {
      destino: 'https://bit.ly/3xYzAbc',
      cadena: ['https://bit.ly/3xYzAbc'],
      fallo: 'no_resuelve',
    })
    assert.equal(final.nivel, 'rojo')
    assert.ok(final.puntuacion >= local.puntuacion)
  })

  test('un enlace sano no sube por el piso del texto', () => {
    const final = combinarConEnriquecimiento(analizar('https://www.mercadolibre.com.ar'), { dominio: 'mercadolibre.com.ar' })
    assert.equal(final.nivel, 'verde')
  })
})

test('una nota de un diario con el título en la dirección no cuenta como página suelta', () => {
  const nota = analizar('https://www.ole.com.ar/boca-juniors/mercado-pases-boca-negocia-refuerzos-francisco-alvarez-matias-galarza_0_LZFzqGmeal.html')
  assert.equal(nota.nivel, 'verde')
  assert.ok(!(nota.senales ?? []).some((senal) => senal.id === 'pagina_suelta' && senal.puntos > 0))
  assert.equal(esNotaConTitulo('/deportes/mercado-pases-boca-negocia-refuerzos-galarza_0_LZFzqGmeal.html'), true)
  assert.equal(esNotaConTitulo('/tr/kur-korumali-tl-vadeli-mevduat-hesaplari/yuvam-tl-vadeli-mevduat-hesabi.html'), false)
  assert.equal(esNotaConTitulo('/secure/login.html'), false)
})

test('una página suelta dice qué archivo abre', () => {
  const r = analizar('https://ejemplo-raro.com/sccu/security.html')
  assert.ok(r.motivos.some((motivo) => motivo.includes('security.html')))
})

test('si el enlace http termina en la versión https del mismo sitio, no se cuenta la falta de candado', () => {
  const inicio = 'http://ole.com.ar/boca-juniors/mercado-pases-boca-negocia-refuerzos-francisco-alvarez-matias-galarza_0_LZFzqGmeal.html'
  const fin = 'https://www.ole.com.ar/boca-juniors/mercado-pases-boca-negocia-refuerzos-francisco-alvarez-matias-galarza_0_LZFzqGmeal.html'
  const local = analizar(inicio)
  assert.equal(local.nivel, 'amarillo')
  const final = combinarConEnriquecimiento(local, { destino: fin, cadena: [inicio, fin], dominio: 'ole.com.ar' })
  assert.equal(final.nivel, 'verde')
  assert.ok(!final.motivos.some((motivo) => motivo.startsWith('No tiene candado')))
  assert.ok(final.motivos.some((motivo) => motivo.includes('versión con candado')))
})

test('si el enlace http lleva a otro sitio, la falta de candado se sigue contando', () => {
  const local = analizar('http://hardwoodbr.com/sccu/security.html')
  const final = combinarConEnriquecimiento(local, { destino: 'https://otro-sitio.com/x', cadena: [], dominio: 'otro-sitio.com' })
  assert.ok(final.motivos.some((motivo) => motivo.startsWith('No tiene candado')))
})

describe('cuando no pudimos abrir el sitio por un problema nuestro', () => {
  const frase = 'No pudimos abrir el sitio.'

  test('la falta de candado sola no alcanza para Precaución: queda en No pudimos verificarlo', () => {
    const local = analizar('http://www.lanacion.com.ar/m1/?utm_source=lanacion_web')
    assert.equal(local.nivel, 'amarillo')
    const final = marcarSinAbrir(local, frase)
    assert.equal(final.nivel, 'gris')
    assert.equal(final.puntuacion, 0)
    assert.ok(final.motivos.includes(frase))
    assert.ok(final.motivos.some((motivo) => motivo.startsWith('No tiene candado')))
  })

  test('si hay otra señal además de la falta de candado, el resultado no baja', () => {
    const local = analizar('http://mercadopago-validar-cuenta.xyz/login')
    const final = marcarSinAbrir(local, frase)
    assert.equal(final.nivel, local.nivel)
    assert.equal(final.puntuacion, local.puntuacion)
    assert.ok(['amarillo', 'rojo'].includes(final.nivel))
  })

  test('sin señales queda igual que antes', () => {
    const local = analizar('https://www.ole.com.ar/')
    assert.deepEqual(marcarSinAbrir(local, frase), marcarSinVerificar(local, frase))
  })

  test('si los puntos vienen del texto del mensaje, no se tocan', () => {
    const conTexto = { ...analizar('http://ejemplo-tienda.com.ar/'), puntuacion: 45, nivel: 'amarillo' }
    assert.equal(marcarSinAbrir(conTexto, frase).puntuacion, 45)
  })
})

describe('sitios incrustados', () => {
  test('Google Tag Manager, YouTube o un mapa de Google no cuentan', () => {
    assert.equal(iframeAjeno('www.googletagmanager.com', 'tycsports.com'), false)
    assert.equal(iframeAjeno('www.youtube.com', 'ole.com.ar'), false)
    assert.equal(iframeAjeno('maps.google.com', 'pizzeria.com.ar'), false)
  })

  test('un subdominio del mismo sitio no cuenta', () => {
    assert.equal(iframeAjeno('player.ole.com.ar', 'ole.com.ar'), false)
  })

  test('otro sitio cualquiera sí cuenta', () => {
    assert.equal(iframeAjeno('login-seguro.xyz', 'tienda.com.ar'), true)
    assert.equal(iframeAjeno(null, 'tienda.com.ar'), false)
  })

  test('la nota de TyC Sports con Google Tag Manager no suma puntos', () => {
    const url = 'https://www.tycsports.com/river-plate/deyverson-river-copa-libertadores-2024-atletico-mineiro--id772573.html'
    const final = combinarConEnriquecimiento(analizar(url), {
      destino: url,
      cadena: [url],
      dominio: 'tycsports.com',
      iframe_otro: 'www.googletagmanager.com',
    })
    assert.equal(final.nivel, 'verde')
    assert.equal(final.puntuacion, 0)
  })
})

describe('un mensaje, un correo o un documento que trae enlaces', () => {
  const DENUNCIADO = { dominio: 'denunciado.com', nivel: 'rojo', veces_reportado: 3 }
  const TEXTO = 'Mirá https://tienda-linda.com/oferta cuando puedas, y también https://bit.ly/abc'
  const abre = (url, datos) => ({ destino: url, cadena: [url], dominio: new URL(url).hostname, ...datos })

  test('dice qué dominio está denunciado, y en un enlace solo no hace falta', () => {
    assert.ok(combinarConAmenaza(analizarWhatsapp(TEXTO), DENUNCIADO).motivos.includes('El dominio denunciado.com ya fue denunciado en la base de SafeLink (3 veces).'))
    assert.ok(combinarConAmenaza(analizar('https://denunciado.com/'), DENUNCIADO).motivos.includes('Este dominio ya fue denunciado en la base de SafeLink (3 veces).'))
    assert.ok(combinarConAmenaza(analizar('https://denunciado.com/'), { ...DENUNCIADO, origen: 'openphish' }, { conNombre: true }).motivos[0].startsWith('El dominio denunciado.com aparece en la lista pública de phishing'))
  })

  test('al subir de color deja de decir que no había nada raro', () => {
    const antes = analizarWhatsapp(TEXTO)
    const tranquilo = { ...antes, nivel: 'verde', motivos: [antes.siNada], sinVerificar: false }
    const calma = combinarConAmenaza(tranquilo, null).motivos
    assert.ok(calma.length)
    assert.deepEqual(combinarConAmenaza(tranquilo, DENUNCIADO).motivos, ['El dominio denunciado.com ya fue denunciado en la base de SafeLink (3 veces).'])
    const nuevo = combinarConEnriquecimiento(tranquilo, abre('https://tienda-linda.com/oferta', { edad_dias: 2 }), { de: 'https://tienda-linda.com/oferta' })
    assert.equal(nuevo.nivel, 'amarillo')
    assert.equal(nuevo.motivos.some((motivo) => calma.includes(motivo)), false)
  })

  test('lo que contestó un enlace se compara con ese enlace y no con el primero', () => {
    const local = analizarWhatsapp(TEXTO)
    const mismo = combinarConEnriquecimiento(local, abre('https://tienda-linda.com/oferta'), { de: 'https://tienda-linda.com/oferta' })
    assert.equal(mismo.destino, undefined)
    assert.doesNotMatch(mismo.motivos.join(' '), /te manda a otro sitio/)
    const otro = combinarConEnriquecimiento(local, abre('https://ejemplo-comun.com/'), { de: 'https://tienda-linda.com/oferta' })
    assert.match(otro.motivos.join(' '), /La dirección te manda a otro sitio: ejemplo-comun\.com\./)
    const corto = combinarConEnriquecimiento(local, abre('https://ejemplo-comun.com/'), { de: 'https://bit.ly/abc' })
    assert.match(corto.motivos.join(' '), /El acortador lleva a ejemplo-comun\.com\./)
  })
})
