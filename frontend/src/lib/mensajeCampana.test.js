import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import {
  asuntoCreible,
  correoHtml,
  correoTexto,
  direccionRechazada,
  esc,
  kitDeCampana,
  nombreDelCanal,
  remitenteVisible,
} from '../../../supabase/functions/_shared/mensajeCampana.js'
import { esSitioPropio } from './analisis.js'
import {
  asuntoDelCorreo,
  BOTON_DEL_CORREO,
  CUERPO_CORREO_POR_DEFECTO,
  PIE_DEL_CORREO,
  remitenteDelCorreo,
} from './asiLeLlega.js'
import { SITIO } from './metaPaginas.js'

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8')
const ENLACE = 'https://safeguard-ar.vercel.app/simulacion/abc123'

describe('el correo de una campaña', () => {
  test('sale con el remitente y el asunto que muestra la vista previa', () => {
    const plantillas = [
      null,
      {},
      { remitente_falso: '   ', asunto_mail: '  ' },
      { remitente_falso: '"Banco Aurora" <aviso@aurora.com>', asunto_mail: ' Tu clave vence hoy ' },
      { remitente_falso: 'Recursos\r\nHumanos', asunto_mail: 'Recibo' },
      { remitente_falso: '<solo@correo.com>', asunto_mail: null },
    ]
    for (const plantilla of plantillas) {
      assert.equal(remitenteVisible(plantilla), remitenteDelCorreo(plantilla))
      assert.equal(asuntoCreible(plantilla), asuntoDelCorreo(plantilla))
    }
    assert.equal(remitenteVisible(plantillas[3]), 'Banco Aurora')
  })

  test('el enlace va en el botón, en su lugar, y el texto de la plantilla nunca se lee como HTML', () => {
    const html = correoHtml({ asunto_mail: 'Aviso <b>', cuerpo_html: 'Hola <script>x</script> & chau\n{link}\nGracias' }, `${ENLACE}?a=1&b="2"`)
    assert.ok(html.includes('Hola &lt;script&gt;x&lt;/script&gt; &amp; chau<br/><a href="'))
    assert.ok(html.includes('?a=1&amp;b=&quot;2&quot;"'))
    assert.ok(html.includes('<title>Aviso &lt;b&gt;</title>'))
    assert.ok(!html.includes('<script>'))
    assert.equal(html.split(`>${BOTON_DEL_CORREO}</a>`).length, 2)
    assert.ok(html.includes(PIE_DEL_CORREO))
  })

  test('si la plantilla no dice dónde va el enlace, queda al final', () => {
    const plantilla = { cuerpo_html: 'Tu recibo está listo.' }
    assert.match(correoHtml(plantilla, ENLACE), new RegExp(`Tu recibo está listo\\.</p>\\s*<a href="${ENLACE}"`))
    assert.equal(correoTexto(plantilla, ENLACE), `Tu recibo está listo.\n\n${ENLACE}`)
  })

  test('la versión de texto lleva el enlace en todos los lugares que lo piden', () => {
    assert.equal(correoTexto({ cuerpo_html: 'Entrá {link} o {link}' }, 'X'), 'Entrá X o X')
    assert.equal(correoTexto(null, ENLACE), CUERPO_CORREO_POR_DEFECTO.replace('{link}', ENLACE))
  })
})

describe('los mensajes para WhatsApp y SMS', () => {
  const personas = [
    { nombre: 'Ana <Prueba>', email: 'ana@ejemplo.com', sim: `${ENLACE}`, bien: 'https://safeguard-ar.vercel.app/bien/abc123' },
    { nombre: 'Bruno', email: '', sim: 'https://x/simulacion/2', bien: 'https://x/bien/2' },
  ]

  test('llevan el enlace de práctica y el de felicitación de cada persona', () => {
    const { html, texto } = kitDeCampana({ nombre: 'Paquete & envío', canal: 'whatsapp', personas })
    assert.ok(html.includes('Paquete &amp; envío'))
    assert.ok(html.includes('por WhatsApp'))
    assert.ok(html.includes('Ana &lt;Prueba&gt;'))
    for (const persona of personas) {
      assert.ok(html.includes(persona.sim) && html.includes(persona.bien))
      assert.ok(texto.includes(`Para mandar: ${persona.sim}\nLo hiciste bien: ${persona.bien}`))
    }
    assert.ok(texto.includes('Ana <Prueba> (ana@ejemplo.com)'))
    assert.ok(texto.includes('\nBruno\n') || texto.includes('\n\nBruno\n'))
  })

  test('sin personas lo dice', () => {
    const { html, texto } = kitDeCampana({ nombre: 'X', canal: 'sms', personas: [] })
    assert.ok(html.includes('Sin destinatarios.') && texto.endsWith('Sin destinatarios.'))
    assert.equal(nombreDelCanal('sms'), 'SMS')
    assert.equal(nombreDelCanal('email'), 'correo')
  })
})

describe('qué error es culpa de la dirección', () => {
  const de = (response, extra = {}) => direccionRechazada({ response, ...extra })

  test('una dirección que no existe o no recibe correos se anota', () => {
    for (const respuesta of [
      '550 5.1.1 The email account that you tried to reach does not exist.',
      '550-5.1.1 The email account that you tried to reach does not exist.',
      '553 5.1.3 The recipient address is not a valid RFC 5321 address.',
      '550 5.2.1 The email account that you tried to reach is inactive.',
      '550 No such user here',
      '501 5.5.2 Cannot decode address',
    ]) {
      assert.notEqual(de(respuesta), '', respuesta)
    }
    assert.notEqual(direccionRechazada({ code: 'EENVELOPE' }), '')
  })

  test('un tope de envíos, un bloqueo o un corte se vuelve a intentar', () => {
    for (const respuesta of [
      '421 4.7.0 Try again later, closing connection.',
      '450 4.2.1 The user you are trying to contact is receiving mail too quickly.',
      '452 4.5.3 Too many recipients',
      '535 5.7.8 Username and Password not accepted.',
      '550 5.4.5 Daily user sending limit exceeded.',
      '550 5.7.1 Our system has detected that this message is likely unsolicited mail.',
      '554 5.7.0 Message rejected',
      'sin código',
    ]) {
      assert.equal(de(respuesta), '', respuesta)
    }
    assert.equal(direccionRechazada({ code: 'ETIMEDOUT' }), '')
    assert.equal(direccionRechazada(null), '')
  })
})

test('escapa lo que podría cerrar un atributo o abrir una etiqueta', () => {
  assert.equal(esc('<a href="x">&</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;')
  assert.equal(esc(5), '5')
})

describe('la dirección de los enlaces', () => {
  test('las funciones usan el sitio publicado y solo aceptan los propios', () => {
    const envios = leer('../../../supabase/functions/_shared/envios.ts')
    assert.equal(envios.match(/export const SITIO = '([^']+)'/)[1], SITIO)
    const [, lista] = leer('../../../supabase/functions/_shared/seguridad.ts').match(/ORIGENES = new Set\(\[([^\]]+)\]\)/)
    const origenes = [...lista.matchAll(/'(https?:\/\/[^']+)'/g)].map(([, origen]) => origen)
    assert.ok(origenes.includes(SITIO))
    for (const origen of origenes) {
      const { hostname } = new URL(origen)
      assert.ok(esSitioPropio(hostname) || ['localhost', '127.0.0.1'].includes(hostname), origen)
    }
  })
})
