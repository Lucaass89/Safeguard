function sinBarraFinal(ruta) {
  return ruta.replace(/\/+$/, '') || '/'
}

function coincide(ruta, prefijo) {
  if (prefijo === '/') return ruta === '/'
  return ruta === prefijo || ruta.startsWith(`${prefijo}/`)
}

export function paginaPara(ruta, tabla) {
  const limpia = sinBarraFinal(ruta ?? '/')
  const candidatas = tabla.filter(([prefijo]) => coincide(limpia, prefijo))
  candidatas.sort((a, b) => b[0].length - a[0].length)
  return candidatas[0]?.[1] ?? null
}
