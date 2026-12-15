export const CANTIDAD_TONOS_AREA = 5

export function areasOrdenadas(personas) {
  return [...new Set((personas ?? []).map((persona) => persona.departamento?.trim() || 'General'))].sort((a, b) =>
    a.localeCompare(b, 'es'),
  )
}

export function tonoDeArea(area, areas) {
  const indice = (areas ?? []).indexOf(String(area ?? '').trim() || 'General')
  return indice === -1 ? 0 : indice % CANTIDAD_TONOS_AREA
}
