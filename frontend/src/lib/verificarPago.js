export async function verificarPagoPhishguard(cliente, usuarioId, personas = null) {
  if (!cliente || !usuarioId) return false
  try {
    const { data, error } = await cliente.functions.invoke('phishguard-mercadopago', {
      body: { accion: 'verificar', personas },
    })
    return !error && data?.estado === 'aprobado'
  } catch {
    return false
  }
}

export function olvidarAcceso(usuarioId, lugar = globalThis.sessionStorage) {
  if (!usuarioId || !lugar) return
  try {
    lugar.removeItem(`sg-acceso:${usuarioId}`)
  } catch {
    void 0
  }
}
