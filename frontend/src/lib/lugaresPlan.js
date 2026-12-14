const PASOS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000]

export function personasPorPunto(limite, maximo = 120) {
  return PASOS.find((paso) => Math.ceil(limite / paso) <= maximo) ?? PASOS[PASOS.length - 1]
}

export function lugaresDelPlan(plan, maximo = 120) {
  if (!plan) return null
  const porPunto = personasPorPunto(plan.limite, maximo)
  const total = Math.ceil(plan.limite / porPunto)
  const contratados = Math.ceil(plan.contratados / porPunto)
  const ocupados = Math.min(total, Math.ceil(plan.activos / porPunto))
  return {
    porPunto,
    puntos: Array.from({ length: total }, (_, indice) => ({
      ocupado: indice < ocupados,
      margen: indice >= contratados,
    })),
    ocupados: plan.activos,
    libres: Math.max(plan.contratados - plan.activos, 0),
    margen: plan.limite - plan.contratados,
    margenUsado: Math.min(Math.max(plan.activos - plan.contratados, 0), plan.limite - plan.contratados),
  }
}

export function titularDelPlan(plan) {
  if (!plan) return null
  if (plan.activos <= plan.contratados) return { numero: plan.activos, texto: `de ${plan.contratados} lugares ocupados` }
  const enMargen = plan.activos - plan.contratados
  return {
    numero: plan.activos,
    texto: `de ${plan.contratados} lugares: ${enMargen === 1 ? '1 persona está' : `${enMargen} personas están`} en el margen`,
  }
}
