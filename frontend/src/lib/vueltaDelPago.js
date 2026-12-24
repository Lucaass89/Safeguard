import { fechaDelPlan } from './planPhishguard.js'

function planDespues(valor, ahora) {
  const hasta = fechaDelPlan(valor)
  if (!hasta) return ''
  return new Date(valor).getTime() > ahora
    ? `Tu plan está activo hasta el ${hasta}.`
    : `Tu plan terminó el ${hasta}.`
}

export function vueltaDelPago(respuesta, { conPago = false, ahora = Date.now() } = {}) {
  const { estado, nuevo = false, plan_hasta: planHasta = null, error } = respuesta ?? {}

  if (estado === 'aprobado' && (nuevo || conPago)) {
    const hasta = fechaDelPlan(planHasta)
    return {
      tono: 'bien',
      titulo: 'El pago quedó aprobado',
      texto: hasta ? `PhishGuard queda activo hasta el ${hasta}. No se renueva solo.` : 'PhishGuard está activo.',
      acciones: ['entrar'],
    }
  }
  if (estado === 'aprobado') {
    return {
      tono: 'espera',
      titulo: 'No vemos un pago nuevo',
      texto: [planDespues(planHasta, ahora), 'Si acabás de pagar, puede tardar unos minutos: esperá y probá de nuevo, sin volver a pagar.']
        .filter(Boolean)
        .join(' '),
      acciones: ['probar', 'entrar'],
    }
  }
  if (estado === 'pendiente') {
    return {
      tono: 'espera',
      titulo: 'El pago está en proceso',
      texto:
        'Mercado Pago todavía no lo aprobó. No hace falta que pagues otra vez: cuando se apruebe, el mes se suma la próxima vez que entres a PhishGuard.',
      acciones: ['probar', 'entrar'],
    }
  }
  if (estado === 'rechazado') {
    return {
      tono: 'mal',
      titulo: 'El pago no se acreditó',
      texto:
        'Mercado Pago no lo aprobó o lo hizo otra cuenta de SafeGuard. Tu plan no cambió. Si ves el cobro en tu tarjeta, escribinos y lo revisamos.',
      acciones: ['pagar', 'escribir'],
    }
  }
  if (estado === 'sin_pago') {
    return {
      tono: 'mal',
      titulo: 'No encontramos un pago',
      texto:
        'No hay un pago aprobado para esta cuenta. Si acabás de pagar, esperá unos minutos y probá de nuevo. Si lo hiciste con otra cuenta de SafeGuard, entrá con esa.',
      acciones: ['probar', 'pagar'],
    }
  }
  return {
    tono: 'mal',
    titulo: 'No pudimos confirmar el pago',
    texto: `${error || 'Mercado Pago no respondió.'} No vuelvas a pagar: probá de nuevo en un rato.`,
    acciones: ['probar', 'escribir'],
  }
}
