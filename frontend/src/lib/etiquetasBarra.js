export const SEPARACION = 0.5

export function achicarEtiquetas(etiquetas, ancho, letra) {
  if (!(ancho > 0) || !(letra > 0) || etiquetas.some((etiqueta) => !(etiqueta.ancho > 0))) return 1

  const topes = etiquetas.flatMap((etiqueta, indice) => {
    const siguiente = etiquetas[indice + 1]
    const hastaElBorde = Math.min(etiqueta.centro, ancho - etiqueta.centro) / (etiqueta.ancho / 2)
    if (!siguiente) return [hastaElBorde]
    return [hastaElBorde, (siguiente.centro - etiqueta.centro) / ((etiqueta.ancho + siguiente.ancho) / 2 + letra * SEPARACION)]
  })

  return Math.max(0.3, Math.min(1, ...topes))
}
