import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import {
  ASUNTO_POR_DEFECTO,
  asuntoDelCorreo,
  BOTON_DEL_CORREO,
  CUERPO_CHAT_POR_DEFECTO,
  CUERPO_CORREO_POR_DEFECTO,
  destinatarios,
  enlaceDeMuestra,
  partesDelMensaje,
  PIE_DEL_CORREO,
  REMITENTE_POR_DEFECTO,
  remitenteDelCorreo,
  textoDeLasPartes,
} from './asiLeLlega.js'
import { textoSimulacion } from './enviosCampana.js'

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8')
const ENLACE = 'https://safeguard-ar.vercel.app/simulacion/…'

const EQUIPO = [
  { id: 'a', nombre: 'Ana Prueba', departamento: 'Depósito' },
  { id: 'b', nombre: 'Bruno Díaz', departamento: 'Depósito' },
  { id: 'c', nombre: 'Carla Gómez', departamento: 'Ventas' },
  { id: 'd', nombre: 'Diego Ruiz', departamento: 'Administración' },
  { id: 'e', nombre: 'Elena Sosa', departamento: '' },
]

describe('remitente y asunto del correo', () => {
  test('usa el nombre falso de la plantilla, sin etiquetas, comillas ni saltos', () => {
    assert.equal(remitenteDelCorreo({ remitente_falso: '  "Recursos <b>Humanos</b>"\n ' }), 'Recursos Humanos')
  })

  test('sin nombre ni asunto pone los mismos que el correo de verdad', () => {
    assert.equal(remitenteDelCorreo({ remitente_falso: '   ' }), REMITENTE_POR_DEFECTO)
    assert.equal(remitenteDelCorreo(null), 'Notificaciones')
    assert.equal(asuntoDelCorreo({ asunto_mail: '' }), ASUNTO_POR_DEFECTO)
    assert.equal(asuntoDelCorreo({ asunto_mail: ' Tu clave vence hoy ' }), 'Tu clave vence hoy')
  })

  test('coinciden con la función que manda el correo y con el kit de WhatsApp y SMS', () => {
    const funcion = leer('../../../supabase/functions/phishguard-avisar-campana/index.ts')
    for (const texto of [REMITENTE_POR_DEFECTO, ASUNTO_POR_DEFECTO, CUERPO_CORREO_POR_DEFECTO, BOTON_DEL_CORREO, PIE_DEL_CORREO]) {
      assert.ok(funcion.includes(texto), `falta «${texto}» en phishguard-avisar-campana`)
    }
    assert.equal(
      textoSimulacion({ canal: 'sms' }, { token_unico: 'tok-1' }, 'https://ejemplo.com'),
      CUERPO_CHAT_POR_DEFECTO.replace('{link}', 'https://ejemplo.com/simulacion/tok-1'),
    )
  })
})

describe('partesDelMensaje', () => {
  test('en el correo el enlace es el botón, en el mismo lugar', () => {
    const partes = partesDelMensaje({ cuerpo_html: 'Actualizala acá: {link} hoy.' }, 'email', ENLACE)
    assert.deepEqual(partes, [
      { tipo: 'texto', texto: 'Actualizala acá: ' },
      { tipo: 'boton', texto: BOTON_DEL_CORREO },
      { tipo: 'texto', texto: ' hoy.' },
    ])
  })

  test('si el correo no tiene enlace, el botón va al final', () => {
    const partes = partesDelMensaje({ cuerpo_html: 'Revisá tu cuenta.' }, 'email', ENLACE)
    assert.deepEqual(partes.at(-1), { tipo: 'boton', texto: BOTON_DEL_CORREO })
    assert.equal(partes.length, 2)
  })

  test('en WhatsApp y SMS va la dirección del enlace, y sin enlace no se agrega nada', () => {
    const conEnlace = partesDelMensaje({ cuerpo_html: 'Reprogramá acá: {link}' }, 'whatsapp', ENLACE)
    assert.deepEqual(conEnlace.at(-1), { tipo: 'enlace', texto: ENLACE })
    const sinEnlace = partesDelMensaje({ cuerpo_html: 'Llamame' }, 'sms', ENLACE)
    assert.deepEqual(sinEnlace, [{ tipo: 'texto', texto: 'Llamame' }])
  })

  test('sin cuerpo usa el texto por defecto de cada canal', () => {
    assert.equal(textoDeLasPartes(partesDelMensaje({}, 'email', ENLACE)), 'Tenés una notificación pendiente. Ingresá para verla: [botón «Ingresar ahora»]')
    assert.equal(textoDeLasPartes(partesDelMensaje({}, 'whatsapp', ENLACE)), `Entrá acá: ${ENLACE}`)
  })

  test('el enlace de muestra apunta a la página de la simulación del sitio', () => {
    assert.equal(enlaceDeMuestra('https://safeguard-ar.vercel.app/'), ENLACE)
  })
})

describe('destinatarios', () => {
  test('sin nadie elegido lo dice', () => {
    const para = destinatarios(EQUIPO, [])
    assert.equal(para.cantidad, 0)
    assert.equal(para.frase, 'Todavía no elegiste a quiénes.')
    assert.deepEqual(para.caras, [])
  })

  test('con una persona dice quién es y de qué área', () => {
    assert.equal(destinatarios(EQUIPO, ['c']).frase, 'Carla Gómez, de Ventas')
    assert.equal(destinatarios(EQUIPO, ['e']).frase, 'Elena Sosa, de General')
  })

  test('nombra una o dos áreas y cuenta las demás', () => {
    assert.equal(destinatarios(EQUIPO, ['a', 'b']).frase, '2 personas de Depósito')
    assert.equal(destinatarios(EQUIPO, ['a', 'c']).frase, '2 personas de Depósito y Ventas')
    assert.equal(destinatarios(EQUIPO, ['a', 'c', 'd']).frase, '3 personas de 3 áreas')
    assert.equal(destinatarios(EQUIPO, EQUIPO.map((p) => p.id)).frase, 'Todo el equipo: 5 personas')
  })

  test('muestra hasta cuatro caras con el color de su área y cuenta el resto', () => {
    const para = destinatarios(EQUIPO, EQUIPO.map((p) => p.id))
    assert.equal(para.caras.length, 4)
    assert.equal(para.resto, 1)
    assert.deepEqual(para.caras[0], { id: 'a', iniciales: 'AP', area: 'Depósito', tono: 1 })
    assert.equal(para.caras[3].tono, 0)
  })
})
