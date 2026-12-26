import { olvidarMembresia } from './membresia.js'

const SIN_PAGO = { aprobado: false, nuevo: false, planHasta: null }

export async function verificarPagoPhishguard(cliente, usuarioId, personas = null) {
  if (!cliente || !usuarioId) return SIN_PAGO
  try {
    const { data, error } = await cliente.functions.invoke('phishguard-mercadopago', {
      body: { accion: 'verificar', personas },
    })
    if (error || data?.estado !== 'aprobado') return SIN_PAGO
    return { aprobado: true, nuevo: data.nuevo === true, planHasta: data.plan_hasta ?? null }
  } catch {
    return SIN_PAGO
  }
}

export function olvidarAcceso(usuarioId, lugar = globalThis.sessionStorage) {
  olvidarMembresia()
  if (!usuarioId || !lugar) return
  try {
    lugar.removeItem(`sg-acceso:${usuarioId}`)
  } catch {
    void 0
  }
}
