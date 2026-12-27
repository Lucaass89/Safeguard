import { textoCompartido } from './compartido.js'

let saluda = null

export function noSaludar() {
  saluda = false
}

export function hayQueSaludar({ pathname = '/', search = '', hash = '' } = {}) {
  saluda ??= pathname === '/' && !textoCompartido({ search, hash })
  return saluda
}
