export const POPULARES = {
  id: 'V354N',
  fecha: '2026-11-01',
  cantidad: 50000,
  url: 'https://tranco-list.eu/list/V354N/1000000',
}

export function listaDesdeTranco(texto, cantidad = POPULARES.cantidad) {
  const vistos = new Set()
  const dominios = []
  for (const fila of String(texto).split('\n')) {
    const dominio = fila.trim().split(',')[1]?.trim().toLowerCase()
    if (!dominio || vistos.has(dominio)) continue
    vistos.add(dominio)
    dominios.push(dominio)
    if (dominios.length >= cantidad) break
  }
  return dominios
}

export function puestoValido(valor) {
  return Number.isInteger(valor) && valor >= 1 && valor <= POPULARES.cantidad ? valor : null
}

export function esElSitioMismo(host, dominio) {
  const limpio = String(host ?? '').toLowerCase()
  return Boolean(dominio) && (limpio === dominio || limpio === `www.${dominio}`)
}

const conPuntos = (numero) => String(numero).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

export function frasePopular(dominio, puesto) {
  return `${dominio} está entre los sitios más visitados de internet (puesto ${conPuntos(puesto)} de la lista Tranco): por eso no contamos las señales chicas.`
}
