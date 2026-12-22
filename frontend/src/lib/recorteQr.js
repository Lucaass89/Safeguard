const entre = (valor, minimo, maximo) => Math.min(maximo, Math.max(minimo, valor))

export function recorteDelCodigo({ x, y, w, h }, ancho, alto, margen = 0.5) {
  const lado = Math.min(ancho, alto, Math.max(w * ancho, h * alto) * (1 + margen))
  return {
    x: Math.round(entre((x + w / 2) * ancho - lado / 2, 0, ancho - lado)),
    y: Math.round(entre((y + h / 2) * alto - lado / 2, 0, alto - lado)),
    lado: Math.round(lado),
  }
}

export function lugarEnElTotal({ x, y, w, h }, recorte, ancho, alto) {
  return {
    x: (recorte.x + x * recorte.ancho) / ancho,
    y: (recorte.y + y * recorte.alto) / alto,
    w: (w * recorte.ancho) / ancho,
    h: (h * recorte.alto) / alto,
  }
}

export function lugarEnPantalla({ x, y, w, h }, imagen, caja, ajuste = 'cubrir') {
  const elegir = ajuste === 'cubrir' ? Math.max : Math.min
  const escala = elegir(caja.ancho / imagen.ancho, caja.alto / imagen.alto)
  const izquierda = (caja.ancho - imagen.ancho * escala) / 2
  const arriba = (caja.alto - imagen.alto * escala) / 2
  return {
    x: (izquierda + x * imagen.ancho * escala) / caja.ancho,
    y: (arriba + y * imagen.alto * escala) / caja.alto,
    w: (w * imagen.ancho * escala) / caja.ancho,
    h: (h * imagen.alto * escala) / caja.alto,
  }
}

export function puntoEnLaImagen({ x, y }, imagen, caja) {
  const escala = Math.max(caja.ancho / imagen.ancho, caja.alto / imagen.alto)
  return {
    x: entre(((imagen.ancho - caja.ancho / escala) / 2 + x / escala) / imagen.ancho, 0, 1),
    y: entre(((imagen.alto - caja.alto / escala) / 2 + y / escala) / imagen.alto, 0, 1),
  }
}

export function marcoAlrededor({ x, y, w, h }, aire = 0.12) {
  const lado = Math.max(w, h) * aire
  const izquierda = entre(x - lado, 0.02, 0.96)
  const arriba = entre(y - lado, 0.02, 0.96)
  return {
    left: `${(izquierda * 100).toFixed(2)}%`,
    top: `${(arriba * 100).toFixed(2)}%`,
    width: `${((entre(x + w + lado, izquierda, 0.98) - izquierda) * 100).toFixed(2)}%`,
    height: `${((entre(y + h + lado, arriba, 0.98) - arriba) * 100).toFixed(2)}%`,
  }
}
