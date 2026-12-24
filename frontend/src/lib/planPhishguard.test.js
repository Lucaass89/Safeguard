import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import {
  accionDelPlan,
  botonDePago,
  DIAS_DE_AVISO,
  DIAS_DEL_REFUERZO,
  estadoDelPlan,
  faltanLugares,
  fechaDelPlan,
  notaDelRefuerzo,
  pausaDelPlan,
  pendienteDeVencimiento,
  PERSONAS_DEL_MINIMO,
  personasMinimas,
  personasSugeridas,
  resumenDelPlan,
  vigenciaConPago,
  vigenciaDelPlan,
} from './planPhishguard.js'
import { estadoPlan, limitePersonas, precioPhishguard } from './precioPhishguard.js'

const AHORA = Date.parse('2027-01-10T15:00:00Z')
const hasta = (dia) => `2027-01-${String(dia + 1).padStart(2, '0')}T02:59:59Z`
const plan = (dia, estado = 'activa') => vigenciaDelPlan({ plan_hasta: hasta(dia), estado_suscripcion: estado }, AHORA)

describe('hasta cuándo dura el plan', () => {
  test('la fecha es la del último día en la Argentina, aunque en otro huso ya sea el siguiente', () => {
    assert.equal(fechaDelPlan('2027-02-23T02:59:59Z'), '22 de febrero de 2027')
    assert.equal(fechaDelPlan(null), '')
    assert.equal(fechaDelPlan('no es una fecha'), '')
  })

  test('cuenta los días por calendario y no por horas', () => {
    assert.deepEqual(plan(10), { estado: 'por_terminar', piloto: false, fecha: '10 de enero de 2027', dias: 0 })
    assert.equal(plan(11).dias, 1)
    const deNoche = Date.parse('2027-01-11T02:30:00Z')
    assert.equal(vigenciaDelPlan({ plan_hasta: hasta(11) }, deNoche).dias, 1)
  })

  test('avisa desde una semana antes', () => {
    assert.equal(plan(10 + DIAS_DE_AVISO).estado, 'por_terminar')
    assert.equal(plan(11 + DIAS_DE_AVISO).estado, 'vigente')
    assert.equal(plan(9).estado, 'terminado')
    assert.equal(plan(9).dias, 0)
  })

  test('sin fecha no vence, y con la base anterior tampoco se rompe', () => {
    for (const organizacion of [{ plan_hasta: null, estado_suscripcion: 'prueba_gratis' }, { nombre_empresa: 'Estudio Sur' }]) {
      const vigencia = vigenciaDelPlan(organizacion, AHORA)
      assert.equal(vigencia.estado, 'sin_fecha')
      assert.equal(vigencia.piloto, false)
      assert.equal(estadoDelPlan(vigencia), null)
      assert.equal(pausaDelPlan(vigencia), null)
      assert.equal(pendienteDeVencimiento(vigencia), null)
    }
    assert.equal(vigenciaDelPlan(null, AHORA), null)
    assert.equal(estadoDelPlan(null), null)
  })
})

describe('qué dice el panel', () => {
  test('un piloto y un plan se nombran distinto', () => {
    assert.deepEqual(estadoDelPlan(plan(28, 'prueba_gratis')), {
      tono: 'verde',
      icono: 'bien',
      rotulo: 'Piloto gratis',
      texto: 'Hasta el 28 de enero de 2027.',
    })
    assert.equal(estadoDelPlan(plan(28)).rotulo, 'Plan activo')
    assert.equal(botonDePago(plan(28, 'prueba_gratis')), 'Pagar el primer mes')
    assert.equal(botonDePago(plan(28)), 'Pagar otro mes')
    assert.equal(botonDePago(null), 'Pagar otro mes')
  })

  test('cuando falta poco dice cuánto y qué pasa si no se paga', () => {
    assert.equal(estadoDelPlan(plan(10)).rotulo, 'Tu plan termina hoy')
    assert.equal(estadoDelPlan(plan(11, 'prueba_gratis')).rotulo, 'Tu piloto termina mañana')
    const estado = estadoDelPlan(plan(15))
    assert.equal(estado.rotulo, 'Tu plan termina en 5 días')
    assert.match(estado.texto, /15 de enero de 2027.*quedan en pausa y no se borra nada/)
  })

  test('al terminar queda en pausa, sin perder nada y sin cobrar solo', () => {
    const pausa = pausaDelPlan(plan(5, 'prueba_gratis'))
    assert.match(pausa.texto, /^Tu piloto terminó el 5 de enero de 2027\. No se borró nada/)
    assert.match(pausa.nota, /Nada se cobra solo/)
    assert.equal(pausa.boton, 'Pagar el primer mes')
    assert.equal(pausaDelPlan(plan(15)), null)
    assert.equal(estadoDelPlan(plan(5)).rotulo, 'En pausa')
  })

  test('el pendiente es urgente cuando ya terminó o faltan dos días', () => {
    assert.equal(pendienteDeVencimiento(plan(5)).tono, 'urgente')
    assert.equal(pendienteDeVencimiento(plan(12)).tono, 'urgente')
    assert.equal(pendienteDeVencimiento(plan(13)).tono, 'normal')
    assert.equal(pendienteDeVencimiento(plan(28)), null)
    assert.deepEqual(pendienteDeVencimiento(plan(14, 'prueba_gratis')), {
      id: 'vencimiento',
      tono: 'normal',
      texto: 'Tu piloto termina en 4 días. Si no pagás, las campañas quedan en pausa.',
      accion: 'Pagar el primer mes',
      to: '/adquirir',
    })
  })
})

describe('qué se ofrece en Tu empresa', () => {
  const con = (activos, contratadas = 10) =>
    estadoPlan(contratadas, Array.from({ length: activos }, (_, i) => ({ id: i, estado: 'activo' })))

  test('con el plan terminado lo primero es pagar, aunque no entren todas', () => {
    assert.deepEqual(accionDelPlan(plan(5), con(11)), { texto: 'Pagar otro mes', to: '/adquirir', principal: true })
  })

  test('si no entran todas ofrece ampliar para esa cantidad', () => {
    assert.deepEqual(accionDelPlan(plan(28), con(11)), { texto: 'Ampliar el plan', to: '/adquirir?personas=12', principal: true })
    assert.deepEqual(accionDelPlan(plan(28), con(21, 20)), { texto: 'Ampliar el plan', to: '/adquirir?personas=21', principal: true })
  })

  test('pagar se destaca recién cuando está por terminar', () => {
    assert.deepEqual(accionDelPlan(plan(28, 'prueba_gratis'), con(4)), { texto: 'Pagar el primer mes', to: '/adquirir', principal: false })
    assert.equal(accionDelPlan(plan(14), con(4)).principal, true)
    assert.deepEqual(accionDelPlan(vigenciaDelPlan({}, AHORA), con(4)), { texto: 'Cambiar la cantidad', to: '/adquirir?personas=10', principal: false })
  })
})

describe('si el refuerzo llega a salir', () => {
  test('avisa cuando el plan termina antes de las 3 semanas', () => {
    const migracion = readFileSync(new URL('../../../supabase/migrations/20261224120000_phishguard_plan_piloto_y_envios.sql', import.meta.url), 'utf8')
    assert.match(migracion, new RegExp(`now\\(\\) \\+ interval '${DIAS_DEL_REFUERZO} days'`))
    const base = 'A quien caiga le sale solo un refuerzo a las 3 semanas.'
    assert.equal(notaDelRefuerzo(plan(31)), base)
    assert.equal(notaDelRefuerzo(vigenciaDelPlan({ plan_hasta: null }, AHORA)), base)
    assert.equal(notaDelRefuerzo(null), base)
    assert.equal(
      notaDelRefuerzo(plan(30, 'prueba_gratis')),
      `${base} Tu piloto termina antes, el 30 de enero de 2027: para que salga, vas a tener que pagar un mes.`,
    )
  })

  test('por WhatsApp y SMS el refuerzo le llega a quien administra, listo para mandar', () => {
    const base = 'A las 3 semanas te mandamos los mensajes del refuerzo para quienes hayan caído.'
    assert.equal(notaDelRefuerzo(plan(31), 'whatsapp'), base)
    assert.equal(notaDelRefuerzo(null, 'sms'), base)
    assert.match(notaDelRefuerzo(plan(30), 'whatsapp'), /te mandamos.*Tu plan termina antes/)
  })
})

describe('para cuántas personas se puede pagar', () => {
  test('la cantidad mínima es la primera que cubre a todas las personas activas', () => {
    for (let activas = 0; activas <= 700; activas += 1) {
      const minimo = personasMinimas(activas)
      assert.ok(limitePersonas(minimo) >= activas, `${activas} no entran en ${minimo}`)
      if (minimo > 1) assert.ok(limitePersonas(minimo - 1) < activas, `${activas} ya entraban en ${minimo - 1}`)
    }
  })

  test('avisa cuando el plan no alcanza para quienes ya están', () => {
    assert.equal(faltanLugares(50, 55), null)
    assert.equal(faltanLugares(null, 55), null)
    const falta = faltanLugares(50, 56)
    assert.equal(falta.sugerido, 56)
    assert.equal(
      falta.texto,
      'Tenés 56 personas activas y un plan de 50 cubre hasta 55. Elegí 51 o más, o sacá del equipo a quienes ya no están.',
    )
  })

  test('propone renovar lo mismo, y para un piloto la gente que de verdad hay', () => {
    assert.equal(personasSugeridas({ contratadas: 50, activas: 40 }), 50)
    assert.equal(personasSugeridas({ contratadas: 50, activas: 55 }), 50)
    assert.equal(personasSugeridas({ contratadas: 50, activas: 56 }), 56)
    assert.equal(personasSugeridas({ contratadas: 50, activas: 32, piloto: true }), 32)
    assert.equal(personasSugeridas({ contratadas: 50, activas: 0, piloto: true }), 50)
    assert.equal(personasSugeridas(), 25)
  })

  test('nunca propone menos personas de las que entran en el pago mínimo', () => {
    assert.equal(PERSONAS_DEL_MINIMO, 24)
    assert.equal(precioPhishguard(PERSONAS_DEL_MINIMO).totalPesos, precioPhishguard(1).totalPesos)
    assert.ok(precioPhishguard(PERSONAS_DEL_MINIMO + 1).totalPesos > precioPhishguard(1).totalPesos)
    assert.equal(personasSugeridas({ contratadas: 50, activas: 3, piloto: true }), PERSONAS_DEL_MINIMO)
    assert.equal(personasSugeridas({ contratadas: 10, activas: 4 }), PERSONAS_DEL_MINIMO)
  })

  test('cuenta el plan que hay hoy', () => {
    assert.equal(
      resumenDelPlan(plan(28, 'prueba_gratis'), { contratadas: 50, activas: 12 }),
      'Tu piloto gratis es para 50 personas, hasta el 28 de enero de 2027. Hoy tenés 12 activas.',
    )
    assert.equal(
      resumenDelPlan(plan(5), { contratadas: 1, activas: 1 }),
      'Tu plan era para 1 persona y terminó el 5 de enero de 2027. Hoy tenés 1 activa.',
    )
    assert.equal(
      resumenDelPlan(vigenciaDelPlan({ plan_hasta: null }, AHORA), { contratadas: null, activas: 0 }),
      'Tu plan es para 25 personas. Todavía no cargaste a nadie.',
    )
    assert.equal(resumenDelPlan(null), '')
  })

  test('el servidor rechaza lo mismo que avisa la pantalla', () => {
    const cobro = readFileSync(new URL('../../../supabase/functions/phishguard-mercadopago/index.ts', import.meta.url), 'utf8')
    assert.match(cobro, /activas > limitePersonas\(personas\)/)
    assert.match(cobro, /personas activas y un plan de \$\{personas\} cubre hasta/)
  })
})

describe('hasta cuándo queda al pagar', () => {
  const conPago = '2027-02-22T02:59:59Z'

  test('con el plan terminado son 30 días desde hoy', () => {
    assert.deepEqual(vigenciaConPago({ hoy: hasta(5), con_pago: '2027-02-10T02:59:59Z' }, {}, AHORA), {
      titulo: 'Queda activo hasta el 9 de febrero de 2027',
      texto: 'Son 30 días desde hoy.',
    })
  })

  test('los días que quedan se suman, y se ajustan solo si el plan nuevo cuesta más', () => {
    const ver = { hoy: hasta(22), con_pago: conPago }
    assert.equal(vigenciaConPago(ver, { contratadas: 50, personas: 50 }, AHORA).texto, 'Son 30 días más los que te quedan.')
    assert.equal(vigenciaConPago(ver, { contratadas: 50, personas: 20 }, AHORA).texto, 'Son 30 días más los que te quedan.')
    assert.equal(vigenciaConPago(ver, { contratadas: 5, personas: 20 }, AHORA).texto, 'Son 30 días más los que te quedan.')
    assert.match(vigenciaConPago(ver, { contratadas: 50, personas: 80 }, AHORA).texto, /se ajustan al precio nuevo/)
  })

  test('sin fecha de fin lo dice, y sin respuesta no muestra nada', () => {
    assert.equal(vigenciaConPago({ hoy: null, con_pago: null }, {}, AHORA).titulo, 'Tu plan no tiene fecha de fin')
    assert.equal(vigenciaConPago(null, {}, AHORA), null)
  })
})
