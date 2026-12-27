export const SEPARACION = 6

export function achicarEtiquetas(etiquetas, ancho, separacion = SEPARACION) {
  if (!(ancho > 0) || etiquetas.some((etiqueta) => !(etiqueta.ancho > 0))) return 1

  const topes = etiquetas.flatMap((etiqueta, indice) => {
    const siguiente = etiquetas[indice + 1]
    const hastaElBorde = Math.min(etiqueta.centro, ancho - etiqueta.centro) / (etiqueta.ancho / 2)
    if (!siguiente) return [hastaElBorde]
    return [hastaElBorde, (siguiente.centro - etiqueta.centro - separacion) / ((etiqueta.ancho + siguiente.ancho) / 2)]
  })

  return Math.max(0.3, Math.min(1, ...topes))
}
