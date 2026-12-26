export const SIN_CONEXION = 'Fijate si tenés conexión y probá de nuevo.'

export function esMensajePropio(error) {
  return /^(P0001|SG\d{3})$/.test(error?.code ?? '') && Boolean(error?.message?.trim())
}

export function mensajeDeError(error, porDefecto) {
  return esMensajePropio(error) ? error.message.trim() : porDefecto
}

async function cuerpoDelError(error) {
  try {
    return (await error?.context?.json?.()) ?? null
  } catch {
    return null
  }
}

export async function mensajeDeFuncion({ data, error } = {}, porDefecto) {
  const cuerpo = data?.error ? data : await cuerpoDelError(error)
  const texto = typeof cuerpo?.error === 'string' ? cuerpo.error.trim() : ''
  return texto || porDefecto
}
