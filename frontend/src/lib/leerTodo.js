export const POR_PAGINA = 1000
export const MAX_FILAS = 50_000

export async function leerTodo(pedir, { porPagina = POR_PAGINA, maximo = MAX_FILAS } = {}) {
  const filas = []
  for (let desde = 0; desde < maximo; desde += porPagina) {
    const { data, error } = await pedir(desde, desde + porPagina - 1)
    if (error) return { data: null, error }
    const pagina = data ?? []
    filas.push(...pagina)
    if (pagina.length < porPagina) break
  }
  return { data: filas, error: null }
}

export function enPartes(lista, tamano = 100) {
  const partes = []
  for (let desde = 0; desde < lista.length; desde += tamano) partes.push(lista.slice(desde, desde + tamano))
  return partes
}

export async function completarEventos(campanas, pedir, { porPagina = POR_PAGINA } = {}) {
  const cortadas = (campanas ?? []).filter((campana) => (campana.eventos_simulacion?.length ?? 0) >= porPagina)
  if (cortadas.length === 0) return { campanas: campanas ?? [], error: null }
  const enteras = new Map()
  for (const campana of cortadas) {
    const { data, error } = await leerTodo((desde, hasta) => pedir(campana.id, desde, hasta), { porPagina })
    if (error) return { campanas, error }
    enteras.set(campana.id, data)
  }
  return {
    campanas: campanas.map((campana) =>
      enteras.has(campana.id) ? { ...campana, eventos_simulacion: enteras.get(campana.id) } : campana,
    ),
    error: null,
  }
}
