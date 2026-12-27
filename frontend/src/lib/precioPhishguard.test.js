import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  estadoPlan,
  etiquetaTramo,
  limitePersonas,
  puedeActivar,
  formatoPesos,
  formatoTarifa,
  formatoUsd,
  MINIMO_CENTAVOS,
  MINIMO_USD,
  MAX_PERSONAS,
  netoDespuesDeComision,
  PESOS_POR_DOLAR,
  PERSONAS_POR_DEFECTO,
  TRAMOS,
  leerPersonas,
  precioPhishguard,
  tramoDe,
} from './precioPhishguard.js'

test('cada cantidad cae en el tramo publicado', () => {
  assert.equal(tramoDe(1).centavos, 118)
  assert.equal(tramoDe(100).centavos, 118)
  assert.equal(tramoDe(101).centavos, 100)
  assert.equal(tramoDe(300).centavos, 100)
  assert.equal(tramoDe(301).centavos, 83)
  assert.equal(tramoDe(600).centavos, 83)
  assert.equal(tramoDe(601).centavos, 65)
  assert.equal(tramoDe(5000).centavos, 65)
})

test('con pocas personas se cobra el mínimo de USD 29,42', () => {
  const precio = precioPhishguard(10)
  assert.equal(precio.subtotalUsd, 11.8)
  assert.equal(precio.totalUsd, 29.42)
  assert.equal(precio.aplicaMinimo, true)
  assert.equal(precio.totalPesos, 49720)
  assert.equal(precioPhishguard(24).aplicaMinimo, true)
})

test('con 25 personas el total ya pasa el mínimo', () => {
  const precio = precioPhishguard(25)
  assert.equal(precio.totalUsd, 29.5)
  assert.equal(precio.aplicaMinimo, false)
  assert.equal(precio.totalPesos, 49855)
})

test('toda la organización paga la tarifa del tramo en el que cae', () => {
  assert.equal(precioPhishguard(100).totalUsd, 118)
  assert.equal(precioPhishguard(101).totalUsd, 101)
  assert.equal(precioPhishguard(150).totalUsd, 150)
  assert.equal(precioPhishguard(400).totalUsd, 332)
  assert.equal(precioPhishguard(1000).totalUsd, 650)
})

test('pasa a pesos con USD 1 igual a ARS 1.690 redondeado a pesos enteros', () => {
  assert.equal(precioPhishguard(150).totalPesos, 253500)
  assert.equal(precioPhishguard(101).totalPesos, 170690)
  assert.equal(precioPhishguard(333).totalPesos, 467099)
})

test('después de restar el 15 % queda al menos lo que se cobraba antes', () => {
  const anteriores = [100, 85, 70, 55]
  TRAMOS.forEach((tramo, i) => assert.ok(netoDespuesDeComision(tramo.centavos) >= anteriores[i]))
  assert.ok(netoDespuesDeComision(MINIMO_CENTAVOS) >= 2500)
  assert.equal(MINIMO_USD, 29.42)
})

test('muestra cada tarifa con coma y dos decimales', () => {
  assert.equal(formatoTarifa(118), '1,18')
  assert.equal(formatoTarifa(100), '1,00')
  assert.equal(formatoTarifa(65), '0,65')
})

test('rechaza cantidades que no son un número entero de personas', () => {
  assert.equal(leerPersonas(''), null)
  assert.equal(leerPersonas('0'), null)
  assert.equal(leerPersonas('-5'), null)
  assert.equal(leerPersonas('2.5'), null)
  assert.equal(leerPersonas('abc'), null)
  assert.equal(leerPersonas('10001'), null)
  assert.equal(leerPersonas('10.001'), null)
  assert.equal(leerPersonas('1.00'), null)
  assert.equal(leerPersonas(' 42 '), 42)
  assert.equal(leerPersonas(42), 42)
  assert.equal(precioPhishguard('cero'), null)
})

test('entiende una cantidad escrita con el punto de los miles', () => {
  assert.equal(leerPersonas('1.000'), 1000)
  assert.equal(leerPersonas('10.000'), 10000)
  assert.deepEqual(precioPhishguard('1.200'), precioPhishguard(1200))
})

test('muestra los montos y los tramos en formato argentino', () => {
  assert.equal(formatoUsd(127.5), 'USD 127,50')
  assert.equal(formatoPesos(191250), '$ 191.250')
  assert.equal(etiquetaTramo(tramoDe(150)), '101 a 300 personas')
  assert.equal(etiquetaTramo(tramoDe(700)), 'Más de 600 personas')
})

test('el límite deja un 10 % por encima de lo contratado, redondeado hacia arriba', () => {
  assert.equal(limitePersonas(1), 2)
  assert.equal(limitePersonas(10), 11)
  assert.equal(limitePersonas(25), 28)
  assert.equal(limitePersonas(100), 110)
  assert.equal(limitePersonas(150), 165)
  assert.equal(limitePersonas(333), 367)
  assert.equal(limitePersonas(null), 28)
})

test('el plan cuenta solo a las personas activas contra lo contratado y el límite', () => {
  const equipo = [
    { estado: 'activo' },
    { estado: 'activo' },
    { estado: 'activo' },
    { estado: 'inactivo' },
    { estado: 'pendiente_aprobacion' },
  ]
  const holgado = estadoPlan(5, equipo)
  assert.equal(holgado.activos, 3)
  assert.equal(holgado.limite, 6)
  assert.equal(holgado.lugares, 3)
  assert.equal(holgado.excede, false)
  assert.equal(holgado.lleno, false)
  assert.equal(holgado.precio.totalUsd, 29.42)

  const enMargen = estadoPlan(2, equipo)
  assert.equal(enMargen.limite, 3)
  assert.equal(enMargen.excede, true)
  assert.equal(enMargen.lleno, true)
  assert.equal(enMargen.lugares, 0)
  assert.equal(enMargen.sugerido, 3)
})

test('sin cantidad guardada el plan cuenta como 25 personas', () => {
  const plan = estadoPlan(null, [{ estado: 'activo' }, { estado: 'activo' }])
  assert.equal(plan.contratados, 25)
  assert.equal(plan.porDefecto, true)
  assert.equal(plan.limite, 28)
  assert.equal(plan.lugares, 26)
  assert.equal(plan.sugerido, 25)
})

test('solo deja activar a tantas personas como lugares queden', () => {
  const plan = estadoPlan(10, Array.from({ length: 9 }, () => ({ estado: 'activo' })))
  assert.equal(plan.lugares, 2)
  assert.equal(puedeActivar(plan, 2), true)
  assert.equal(puedeActivar(plan, 3), false)
})

const leer = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8')

test('la función de cobro usa los mismos tramos, mínimo, cambio y límite', () => {
  const funcion = leer('../../../supabase/functions/phishguard-mercadopago/precio.ts')
  const [, lista] = funcion.match(/const TRAMOS: Tramo\[\] = \[([\s\S]*?)\n\]/)
  const tramos = [...lista.matchAll(/hasta: (\w+), centavos: (\d+)/g)].map(([, hasta, centavos]) => [Number(hasta), Number(centavos)])
  assert.deepEqual(tramos, TRAMOS.map((tramo) => [tramo.hasta, tramo.centavos]))
  const numero = (nombre) => Number(funcion.match(new RegExp(`const ${nombre} = (\\d+)`))[1])
  assert.equal(numero('MINIMO_CENTAVOS'), MINIMO_CENTAVOS)
  assert.equal(numero('PESOS_POR_DOLAR'), PESOS_POR_DOLAR)
  assert.equal(numero('MAX_PERSONAS'), MAX_PERSONAS)
  assert.ok(funcion.includes('Math.floor((contratadas * 11 + 9) / 10)'))
})

test('la base usa los mismos tramos, mínimo y límite', () => {
  const migracion = leer('../../../supabase/migrations/20261224120000_phishguard_plan_piloto_y_envios.sql')
  const [, precio] = migracion.match(/function public\.phishguard_precio_centavos\(p_personas integer\)[\s\S]*?\$\$([\s\S]*?)\$\$/)
  const tramos = [...precio.matchAll(/when p_personas <= (\d+) then (\d+)/g)].map(([, hasta, centavos]) => [Number(hasta), Number(centavos)])
  tramos.push([Infinity, Number(precio.match(/else (\d+)/)[1])])
  assert.deepEqual(tramos, TRAMOS.map((tramo) => [tramo.hasta, tramo.centavos]))
  assert.equal(Number(precio.match(/end,\s*(\d+)/)[1]), MINIMO_CENTAVOS)
  const limite = leer('../../../supabase/migrations/20261113180000_limite_personas_phishguard.sql')
  assert.ok(limite.includes(`(coalesce(o.usuarios_contratados, ${PERSONAS_POR_DEFECTO}) * 11 + 9) / 10`))
  for (let personas = 1; personas <= 2000; personas += 1) {
    assert.equal(limitePersonas(personas), Math.floor((personas * 11 + 9) / 10))
  }
})
