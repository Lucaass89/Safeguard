export const tablaDe = (patron, letraDe = (codigo) => String.fromCharCode(codigo)) =>
  Uint8Array.from({ length: 256 }, (_, codigo) => (patron.test(letraDe(codigo)) ? 1 : 0))

export function finDeCorrida(texto, desde, tabla) {
  let hasta = desde
  while (tabla[texto.charCodeAt(hasta)]) hasta += 1
  return hasta
}

export function sinCorridas(texto, tabla, minimo) {
  const partes = []
  let lugar = 0
  for (let desde = 0; desde < texto.length; desde += 1) {
    const hasta = finDeCorrida(texto, desde, tabla)
    if (hasta - desde >= minimo) {
      partes.push(texto.slice(lugar, desde))
      lugar = hasta
    }
    desde = hasta
  }
  return partes.length ? partes.join('') + texto.slice(lugar) : texto
}
