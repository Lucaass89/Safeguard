export function textoCompartido({ search = '', hash = '' } = {}) {
  for (const parte of [hash.replace(/^#/, ''), search]) {
    const texto = new URLSearchParams(parte).get('compartido')?.trim()
    if (texto) return texto
  }
  return ''
}
