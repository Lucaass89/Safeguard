import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import {
  avisoDeKit,
  avisoDePlan,
  avisoDeRefuerzo,
  fechaLarga,
} from '../../../supabase/functions/phishguard-diario/avisos.js'
import { botonDePago, DIAS_DEL_REFUERZO, fechaDelPlan, vigenciaDelPlan } from './planPhishguard.js'

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8')
const APP = leer('../App.jsx')
const HASTA = '2027-01-31T02:59:59Z'
const DIA = 86_400_000

function existeLaPantalla(ruta) {
  const [, primera, segunda] = ruta.split('/')
  return APP.includes(`path="${primera}"`) && (!segunda || APP.includes(`path="${segunda}"`))
}

describe('el correo del día que sale un refuerzo', () => {
  test('dice a cuántas personas les salió y que no hay que hacer nada', () => {
    const aviso = avisoDeRefuerzo({ nombre: 'Refuerzo · Banco', enviados: 3 })
    assert.equal(aviso.asunto, 'PhishGuard: hoy salió «Refuerzo · Banco»')
    assert.match(aviso.parrafos[0], /a 3 personas/)
    assert.match(aviso.parrafos[1], /No hace falta que hagas nada/)
    assert.equal(aviso.parrafos.length, 2)
    assert.match(avisoDeRefuerzo({ nombre: 'X', enviados: 1 }).parrafos[0], /a 1 persona:/)
  })

  test('avisa si alguna dirección no existe', () => {
    assert.match(avisoDeRefuerzo({ nombre: 'X', enviados: 4, rechazados: 1 }).parrafos[2], /^A 1 persona no le llegó/)
    assert.match(avisoDeRefuerzo({ nombre: 'X', enviados: 4, rechazados: 2 }).parrafos[2], /^A 2 personas no les llegó/)
  })

  test('si no le llegó a nadie no dice que salió', () => {
    for (const rechazados of [1, 2]) {
      const aviso = avisoDeRefuerzo({ nombre: 'X', enviados: 0, rechazados })
      assert.match(aviso.asunto, /no pudo salir/)
      assert.ok(!aviso.parrafos.join(' ').includes('0 personas'))
      assert.ok(existeLaPantalla(aviso.ruta))
    }
  })

  test('las tres semanas son las de la base y las del panel', () => {
    const migracion = leer('../../../supabase/migrations/20261224120000_phishguard_plan_piloto_y_envios.sql')
    assert.equal(DIAS_DEL_REFUERZO, 21)
    assert.ok(migracion.includes(`now() + interval '${DIAS_DEL_REFUERZO} days'`))
    assert.match(avisoDeRefuerzo({ nombre: 'X', enviados: 2 }).parrafos[0], /tres semanas/)
    assert.match(avisoDeKit({ nombre: 'X', canal: 'SMS' }).entrada, /tres semanas/)
  })

  test('por WhatsApp y SMS aclara que los mensajes los manda la persona', () => {
    const { asunto, entrada } = avisoDeKit({ nombre: 'Refuerzo · Paquete', canal: 'WhatsApp' })
    assert.equal(asunto, 'PhishGuard: hoy toca mandar «Refuerzo · Paquete» por WhatsApp')
    assert.match(entrada, /PhishGuard no manda mensajes por WhatsApp/)
  })
})

describe('el correo de cuando termina el piloto o el plan', () => {
  const casos = [
    { tipo: 'por_terminar', piloto: true, ahora: Date.parse(HASTA) - 5 * DIA },
    { tipo: 'por_terminar', piloto: false, ahora: Date.parse(HASTA) - 5 * DIA },
    { tipo: 'termino', piloto: true, ahora: Date.parse(HASTA) + DIA },
    { tipo: 'termino', piloto: false, ahora: Date.parse(HASTA) + DIA },
  ]

  test('la fecha es la de Argentina, como en el panel', () => {
    assert.equal(fechaLarga(HASTA), '30 de enero de 2027')
    assert.equal(fechaLarga(HASTA), fechaDelPlan(HASTA))
  })

  test('el botón dice lo mismo que el panel y lleva a pagar', () => {
    for (const { tipo, piloto, ahora } of casos) {
      const aviso = avisoDePlan({ tipo, piloto, hasta: HASTA, nombre: 'Prueba SA' })
      const vigencia = vigenciaDelPlan({ plan_hasta: HASTA, estado_suscripcion: piloto ? 'prueba_gratis' : 'activa' }, ahora)
      assert.equal(vigencia.estado, tipo === 'termino' ? 'terminado' : 'por_terminar')
      assert.equal(aviso.boton, botonDePago(vigencia))
      assert.equal(aviso.ruta, '/adquirir')
      assert.ok(existeLaPantalla(aviso.ruta))
      assert.match(aviso.asunto, piloto ? /tu piloto de PhishGuard/i : /tu plan de PhishGuard/i)
      assert.match(aviso.parrafos[0], /Prueba SA.*30 de enero de 2027/)
    }
  })

  test('nunca dice que se cobra solo', () => {
    for (const { tipo, piloto } of casos) {
      const texto = avisoDePlan({ tipo, piloto, hasta: HASTA, nombre: 'X' }).parrafos.join(' ')
      assert.match(texto, tipo === 'termino' ? /Nada se cobra solo/ : /no se cobra nada/)
      assert.match(texto, /en pausa/)
    }
  })
})
