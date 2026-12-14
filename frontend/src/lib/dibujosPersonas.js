import { analizar, motivosLimpios } from './analisis.js'
import { indiceDeAmenazas, marcaDeResultado } from './extension.js'

export const EJEMPLO_CELULAR = 'https://bna-acceso.com/clave'

export function resultadoDelEjemplo(url = EJEMPLO_CELULAR, maximo = 2) {
  const analisis = analizar(url)
  if (!analisis) return { nivel: 'gris', dominio: '', motivos: [] }
  return {
    nivel: analisis.nivel,
    dominio: analisis.dominio ?? '',
    motivos: motivosLimpios(analisis.motivos ?? []).slice(0, maximo),
  }
}

export const BUSQUEDA_EJEMPLO = 'ofertas mercado libre'

export const RESULTADOS_BUSCADOR = [
  {
    titulo: 'Ofertas del día | Mercado Libre',
    url: 'https://www.mercadolibre.com.ar/ofertas',
    esperado: 'verde',
    resumen: 'Descuentos en tecnología, hogar y más, con envío gratis en miles de productos.',
  },
  {
    titulo: 'Mercado Libre: 80 % de descuento solo por hoy',
    url: 'https://mercadolibre-ofertas.shop/hoy',
    esperado: 'rojo',
    resumen: 'Celulares, televisores y heladeras a precio de liquidación. Últimas unidades.',
  },
  {
    titulo: 'Celulares en 12 cuotas sin interés',
    url: 'https://ofertas-cuotas.top/promo',
    esperado: 'amarillo',
    resumen: 'Aprovechá las cuotas antes de que se termine la promo de esta semana.',
  },
  {
    titulo: 'Comprar seguro por internet | Argentina.gob.ar',
    url: 'https://www.argentina.gob.ar/defensadelconsumidor',
    esperado: 'verde',
    resumen: 'Qué mirar antes de pagar una compra en línea y cómo reclamar si algo sale mal.',
  },
]

export function resultadosConCirculo(resultados = RESULTADOS_BUSCADOR) {
  const indice = indiceDeAmenazas([])
  return resultados.map((resultado) => {
    const marca = marcaDeResultado(resultado.url, indice)
    return { ...resultado, nivel: marca?.nivel ?? 'gris', texto: marca?.texto ?? '' }
  })
}

export function rutaVisible(url) {
  try {
    const direccion = new URL(url)
    const partes = direccion.pathname.split('/').filter(Boolean)
    return [direccion.hostname, ...partes].join(' › ')
  } catch {
    return String(url ?? '')
  }
}

export function avisoFamilia(nombre, dominio) {
  const primero = String(nombre ?? '').trim().split(/\s+/)[0] || 'Tu familiar'
  const entre = dominio ? ` (${dominio})` : ''
  return {
    titulo: `Ojo: ${primero} revisó algo peligroso`,
    texto: `SafeLink lo marcó en rojo${entre}. Puede que le haya llegado un engaño: llamalo para ver si está bien.`,
  }
}
