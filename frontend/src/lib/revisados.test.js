import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { analizarCorreoLeido } from './analisisCorreo.js'
import { leerCorreo } from './correoMime.js'
import {
  buscarEnRevisados,
  casoDeRevisado,
  conteoDeTotales,
  conteoPorNivel,
  fechaDeTabla,
  filaDeAnalisis,
  haceCuanto,
  motivoCorto,
  partesDeFila,
  partesDeTotales,
  resumenDe,
  tipoRevisado,
  tituloDeFila,
  tramosDelAnillo,
} from './revisados.js'
import { tituloDelDia } from './safelinkApp.js'

const enlace = {
  id: 'a1',
  entrada: 'web',
  tipo: 'Enlace',
  texto: 'afterpay-account.com/',
  dominio: 'afterpay-account.com',
  url: 'https://afterpay-account.com/',
  nivelRiesgo: 'rojo',
  motivos: ['Motivo'],
  diferencia: null,
}

describe('lo que se lee en cada fila', () => {
  test('una dirección se separa en sitio y ruta', () => {
    assert.deepEqual(partesDeFila({ entrada: 'web', url_analizada: 'https://pagos-aurora.xyz/validar?a=1' }), {
      titulo: 'pagos-aurora.xyz',
      ruta: '/validar?a=1',
      host: 'pagos-aurora.xyz',
    })
    assert.equal(partesDeFila({ entrada: 'web', url_analizada: 'https://ejemplo.com.ar/' }).ruta, '')
  })

  test('el asunto de un correo con dos puntos no se toma por una dirección', () => {
    const fila = { entrada: 'correo', url_analizada: 'URGENTE: su cuenta será suspendida', dominio: 'avisos-clientes.xyz' }
    assert.deepEqual(partesDeFila(fila), { titulo: 'URGENTE: su cuenta será suspendida', ruta: '', host: '' })
  })

  test('un archivo, un PDF y un correo muestran su nombre; un mensaje o un enlace, el dominio', () => {
    assert.equal(tituloDeFila({ entrada: 'archivo', url_analizada: 'Factura.pdf.exe', dominio: 'algo.com' }), 'Factura.pdf.exe')
    assert.equal(tituloDeFila({ entrada: 'pdf', url_analizada: '', dominio: 'algo.com' }), 'algo.com')
    assert.equal(tituloDeFila({ entrada: 'web', url_analizada: 'algo.com/x', dominio: 'algo.com' }), 'algo.com')
    assert.ok(tituloDeFila({ entrada: 'archivo', url_analizada: 'a'.repeat(200) }).length <= 73)
    assert.equal(tituloDeFila(null), '')
  })

  test('un archivo se guarda como lo que resultó ser', () => {
    assert.equal(tipoRevisado('archivo', { contenido: 'correo' }), 'correo')
    assert.equal(tipoRevisado('archivo', { contenido: 'pdf' }), 'pdf')
    assert.equal(tipoRevisado('archivo', { contenido: 'archivo' }), 'archivo')
    assert.equal(tipoRevisado('archivo', null), 'archivo')
    assert.equal(tipoRevisado('enlace', { contenido: 'pdf' }), 'enlace')
  })

  test('de un correo se guarda el asunto y no el texto', () => {
    assert.equal(resumenDe('correo', 'Return-Path: <a@b.c>', '', { correo: { asunto: 'Tu factura' } }), 'Tu factura')
    assert.equal(resumenDe('archivo', '', 'fotos.zip'), 'fotos.zip')
  })
})

describe('casoDeRevisado', () => {
  test('arma el caso de un enlace sin subtítulo', () => {
    const caso = casoDeRevisado(enlace)
    assert.equal(caso.canal, 'enlace')
    assert.equal(caso.caso.nivel, 'rojo')
    assert.equal(caso.subtitulo, undefined)
  })

  test('un archivo lleva su nombre como subtítulo y se lee como archivo', () => {
    const caso = casoDeRevisado({ ...enlace, entrada: 'archivo', texto: 'Factura.pdf.exe' })
    assert.equal(caso.canal, 'archivo')
    assert.equal(caso.subtitulo, 'Factura.pdf.exe')
    assert.equal(caso.caso.contenido, 'archivo')
  })

  test('un mensaje lleva su texto como subtítulo y va por el canal de WhatsApp', () => {
    const caso = casoDeRevisado({ ...enlace, entrada: 'whatsapp', texto: 'Hola ma', nivelRiesgo: 'gris' })
    assert.equal(caso.canal, 'whatsapp')
    assert.equal(caso.subtitulo, 'Hola ma')
    assert.equal(caso.caso.sinVerificar, true)
  })
})

describe('buscarEnRevisados', () => {
  const items = [enlace, { ...enlace, id: 'b', texto: 'mercadolibre.com', dominio: 'mercadolibre.com', tipo: 'Enlace' }]

  test('sin texto devuelve todo', () => {
    assert.equal(buscarEnRevisados(items, '  ').length, 2)
  })

  test('busca sin importar mayúsculas', () => {
    assert.deepEqual(buscarEnRevisados(items, 'MERCADO').map((item) => item.id), ['b'])
  })

  test('busca sin importar las tildes', () => {
    const mensaje = { ...enlace, id: 'c', texto: 'Tu envío está retenido', tipo: 'Mensaje' }
    assert.deepEqual(buscarEnRevisados([...items, mensaje], 'envio retenido').map((item) => item.id), ['c'])
  })

  test('aguanta una lista vacía', () => {
    assert.deepEqual(buscarEnRevisados(null, 'x'), [])
  })
})

describe('haceCuanto', () => {
  const domingo = new Date(2026, 11, 27, 8, 0)
  const antes = (dia, hora, minuto = 0) => new Date(2026, 11, dia, hora, minuto).toISOString()

  test('cuenta minutos y horas dentro de las primeras 24', () => {
    assert.equal(haceCuanto(antes(27, 8), domingo), 'Recién')
    assert.equal(haceCuanto(antes(27, 7, 35), domingo), 'Hace 25 min')
    assert.equal(haceCuanto(antes(26, 23), domingo), 'Hace 9 h')
  })

  test('dice «Ayer» solo si fue ayer en el calendario, igual que el título del grupo', () => {
    assert.equal(haceCuanto(antes(26, 7), domingo), 'Ayer')
    assert.equal(haceCuanto(antes(25, 23), domingo), 'Hace 2 días')
    assert.equal(tituloDelDia(antes(26, 7), domingo), 'Ayer')
    assert.notEqual(tituloDelDia(antes(25, 23), domingo), 'Ayer')
  })

  test('desde una semana muestra la fecha', () => {
    assert.equal(haceCuanto(antes(21, 23), domingo), 'Hace 6 días')
    assert.equal(haceCuanto(antes(20, 23), domingo), '20/12')
  })
})

describe('partesDeTotales', () => {
  test('reparte en porcentajes', () => {
    const partes = partesDeTotales({ seguros: 2, dudosos: 1, peligrosos: 1 })
    assert.deepEqual(partes.map((parte) => parte.porcentaje), [50, 25, 25])
  })

  test('lo que quedó en gris también cuenta, así la leyenda suma el total', () => {
    const partes = partesDeTotales({ total: 10, seguros: 4, dudosos: 1, peligrosos: 1 })
    assert.deepEqual(partes.map((parte) => [parte.id, parte.cantidad]), [['verde', 4], ['amarillo', 1], ['rojo', 1], ['gris', 4]])
    assert.deepEqual(partesDeTotales({ total: 1 }).at(-1), { id: 'gris', etiqueta: 'Sin verificar', cantidad: 1, porcentaje: 100 })
    assert.equal(partesDeTotales({ total: 6, seguros: 4, dudosos: 1, peligrosos: 1 }).length, 3)
  })

  test('sin revisiones no hay partes', () => {
    assert.deepEqual(partesDeTotales({}), [])
  })
})

describe('fechaDeTabla', () => {
  const hoy = new Date(2026, 10, 21, 15, 0)

  test('dice hoy y ayer', () => {
    assert.match(fechaDeTabla(new Date(2026, 10, 21, 9, 5), hoy), /^Hoy, /)
    assert.match(fechaDeTabla(new Date(2026, 10, 20, 9, 5), hoy), /^Ayer, /)
  })

  test('agrega el año solo si es otro', () => {
    assert.doesNotMatch(fechaDeTabla(new Date(2026, 10, 4, 9, 5), hoy), /2026/)
    assert.match(fechaDeTabla(new Date(2025, 10, 4, 9, 5), hoy), /2025/)
  })
})

describe('resumenDe', () => {
  test('recorta lo largo y usa el nombre del PDF', () => {
    assert.equal(resumenDe('pdf', '', 'aviso.pdf'), 'aviso.pdf')
    assert.equal(resumenDe('mensaje', 'x'.repeat(100), '').length, 73)
  })
})

describe('conteoDeTotales', () => {
  test('usa los mismos filtros que la lista y lo que falta es gris', () => {
    assert.deepEqual(conteoDeTotales({ total: 350, peligrosos: 40, dudosos: 60, seguros: 230 }), { todos: 350, rojo: 40, amarillo: 60, verde: 230, gris: 20 })
    assert.deepEqual(conteoDeTotales(), { todos: 0, rojo: 0, amarillo: 0, verde: 0, gris: 0 })
    assert.deepEqual(Object.keys(conteoDeTotales()).sort(), Object.keys(conteoPorNivel([])).sort())
  })
})

describe('conteoPorNivel', () => {
  test('cuenta por color y suma las repetidas', () => {
    const conteo = conteoPorNivel([
      { nivelRiesgo: 'rojo', veces: 2 },
      { nivelRiesgo: 'verde' },
      { nivelRiesgo: 'otro' },
    ])
    assert.deepEqual(conteo, { todos: 4, rojo: 2, amarillo: 0, verde: 1, gris: 1 })
  })
})

describe('motivoCorto', () => {
  test('toma la primera oración del primer motivo', () => {
    assert.equal(motivoCorto({ motivos: ['Imita a Afterpay. Además es nuevo.'] }), 'Imita a Afterpay.')
  })

  test('no muestra el texto de sin señales ni nada si no hay motivo', () => {
    assert.equal(motivoCorto({ motivos: ['No aparecen señales fuertes en la dirección.'] }), '')
    assert.equal(motivoCorto({}), '')
  })

  test('recorta lo largo', () => {
    assert.ok(motivoCorto({ motivos: ['x'.repeat(300)] }, 20).endsWith('…'))
  })
})

describe('el anillo de tu actividad', () => {
  test('reparte la vuelta entre los colores con un hueco entre cada uno', () => {
    const tramos = tramosDelAnillo(partesDeTotales({ seguros: 8, dudosos: 2, peligrosos: 2 }))
    assert.deepEqual(tramos, [
      { id: 'verde', desde: 0, largo: 62.67 },
      { id: 'amarillo', desde: 64.67, largo: 15.67 },
      { id: 'rojo', desde: 82.33, largo: 15.67 },
    ])
  })

  test('saltea los colores sin revisiones y con uno solo da la vuelta entera', () => {
    assert.deepEqual(tramosDelAnillo(partesDeTotales({ seguros: 0, dudosos: 0, peligrosos: 3 })), [{ id: 'rojo', desde: 0, largo: 100 }])
    assert.deepEqual(
      tramosDelAnillo(partesDeTotales({ seguros: 1, dudosos: 0, peligrosos: 1 })).map((tramo) => tramo.id),
      ['verde', 'rojo'],
    )
  })

  test('sin revisiones no hay anillo', () => {
    assert.deepEqual(tramosDelAnillo(partesDeTotales({})), [])
    assert.deepEqual(tramosDelAnillo(), [])
  })
})

describe('lo que se guarda de cada revisión', () => {
  const resultado = {
    url: 'https://afterpay-account.com/',
    dominio: 'afterpay-account.com',
    nivel: 'rojo',
    motivos: ['Se hace pasar por otra marca.', 'Es un sitio nuevo.'],
    puntuacion: 80,
  }

  test('lleva la dirección, el sitio al que llega, el color, los motivos y el puntaje', () => {
    assert.deepEqual(filaDeAnalisis('u1', { ...resultado, dominioDestino: 'otro-sitio.com' }, 'web'), {
      usuario_id: 'u1',
      url_analizada: 'https://afterpay-account.com/',
      dominio: 'otro-sitio.com',
      nivel_riesgo: 'rojo',
      explicacion: 'Se hace pasar por otra marca. Es un sitio nuevo.',
      puntuacion_riesgo: 80,
      entrada: 'web',
    })
    assert.equal(filaDeAnalisis('u1', resultado, 'web').dominio, 'afterpay-account.com')
  })

  test('un correo con un carácter nulo en el asunto también se guarda, así se le avisa a la familia', () => {
    const correo = leerCorreo(
      [
        'From: "Banco Aurora" <avisos@banco-aurora.top>',
        'To: vos@ejemplo.com',
        'Subject: =?utf-8?Q?Factura=00_vencida?=',
        'Content-Type: text/plain; charset=utf-8',
        '',
        'Tu cuenta fue suspendida: ingresá tu clave hoy en https://banco-aurora.top/ingresar',
      ].join('\r\n'),
    )
    const fila = filaDeAnalisis('u1', analizarCorreoLeido(correo), 'correo')
    assert.equal(fila.url_analizada, 'Factura vencida')
    assert.equal(fila.nivel_riesgo, 'rojo')
    assert.doesNotMatch(JSON.stringify(fila), /\\u0000/)
  })
})
