import { dominioRegistrable } from './enlace.js'
import { marcaEnTexto, marcaOficialDe, plataformaDe } from './marcas.js'

const DIAS_DE_NUEVO = 120

const MARCAS_DE_PASO = new Set([
  'google',
  'facebook',
  'instagram',
  'whatsapp',
  'tiktok',
  'apple',
  'microsoft',
  'linkedin',
  'telegram',
  'discord',
  'paypal',
  'mercadopago',
  'mercadolibre',
  'modo',
  'naranjax',
  'correoargentino',
  'andreani',
  'pedidosya',
  'rappi',
])

const NOMBRADA_DE_PASO = /\b(?:con|por|v[ií]a|mediante|acept\w+|segu[ií]nos|with|by|via)\s/i

const marcaDelHost = (host) => (host && !plataformaDe(host) ? marcaOficialDe(dominioRegistrable(host)) : null)

export function marcaDeLaPagina({ titulo, encabezado, logo } = {}) {
  const delTitulo = titulo ? marcaEnTexto(titulo) : null
  if (delTitulo) return { nombre: delTitulo.nombre, donde: 'titulo' }
  for (const parte of String(encabezado ?? '').split(' · ')) {
    const marca = marcaEnTexto(parte)
    if (marca && !(MARCAS_DE_PASO.has(marca.marca) && NOMBRADA_DE_PASO.test(parte))) return { nombre: marca.nombre, donde: 'encabezado' }
  }
  const delLogo = logo ? marcaEnTexto(logo) : null
  return delLogo && !MARCAS_DE_PASO.has(delLogo.marca) ? { nombre: delLogo.nombre, donde: 'logo' } : null
}

export function loQuePideLaPagina(extra) {
  const partes = [extra?.formulario_clave && 'una clave', extra?.formulario_tarjeta && 'los datos de una tarjeta'].filter(Boolean)
  return partes.join(' y ')
}

function pedidoDeLaPagina(extra, que, deTerceros) {
  const cosa = extra.formulario_clave ? 'clave' : 'tarjeta'
  const marca = marcaDeLaPagina(extra)
  if (marca) {
    const enTitulo = marca.donde === 'titulo'
    return {
      id: `pide_${cosa}_con_marca`,
      peso: enTitulo ? 50 : 40,
      fuerza: enTitulo ? 'fuerte' : 'media',
      grupo: 'pagina_clave',
      texto: `Pide ${que} y ${enTitulo ? `el título menciona ${marca.nombre}` : `se presenta como ${marca.nombre}`}, pero el sitio no es el oficial.`,
    }
  }
  if (typeof extra.edad_dias === 'number' && extra.edad_dias < DIAS_DE_NUEVO) {
    return { id: `pide_${cosa}_dominio_nuevo`, peso: 35, fuerza: 'media', grupo: 'pagina_clave', texto: `Pide ${que} en un dominio de menos de cuatro meses.` }
  }
  if (deTerceros) {
    return {
      id: 'pide_en_pagina_gratis',
      peso: 30,
      fuerza: 'media',
      grupo: 'pagina_clave',
      texto: `Pide ${que} en una página armada con ${deTerceros}, un servicio donde cualquiera publica un sitio en minutos.`,
    }
  }
  return { id: `pide_${cosa}`, peso: 18, fuerza: 'debil', grupo: 'debiles', texto: `La página pide ${que}.` }
}

function copiaDeOtroSitio(extra, pide) {
  if (marcaDelHost(extra.copiada_de)) {
    return {
      id: 'copia_del_oficial',
      peso: pide ? 50 : 30,
      fuerza: pide ? 'fuerte' : 'media',
      grupo: 'pagina_copia',
      texto: `La página es una copia guardada de ${extra.copiada_de}, pero no está en ese sitio.`,
    }
  }
  const ajeno = pide
    ? (extra.recursos_de ?? []).find((host) => {
        const marca = marcaDelHost(host)
        return marca && !MARCAS_DE_PASO.has(marca.id)
      })
    : null
  return ajeno
    ? { id: 'imagenes_del_oficial', peso: 30, fuerza: 'media', grupo: 'pagina_copia', texto: `Muestra imágenes sacadas de ${ajeno}, pero no es ese sitio.` }
    : null
}

export function senalesDeLaPagina(extra, { deTerceros = null } = {}) {
  const que = loQuePideLaPagina(extra)
  const senales = []
  if (extra.pega_orden) {
    senales.push({
      id: 'pega_una_orden',
      peso: 70,
      fuerza: 'fuerte',
      grupo: 'pagina_orden',
      texto: 'Te hace pegar una orden en tu computadora: así se instala un virus sin que te des cuenta.',
    })
  }
  if (extra.manda_a_bot) {
    senales.push({
      id: 'manda_a_un_chat',
      peso: que ? 60 : 30,
      fuerza: que ? 'fuerte' : 'media',
      grupo: 'pagina',
      texto: que
        ? `Pide ${que} y manda lo que escribís a un chat de Telegram o Discord, como hacen las páginas que roban cuentas.`
        : 'La página manda datos a un chat de Telegram o Discord, algo raro en un sitio serio.',
    })
  }
  if (que) senales.push(pedidoDeLaPagina(extra, que, deTerceros))
  else if (extra.pide_datos) {
    senales.push({ id: 'pide_datos', peso: 14, fuerza: 'debil', grupo: 'debiles', texto: 'El texto de la página pide una clave, un CBU o datos de una tarjeta.' })
  }
  const copia = copiaDeOtroSitio(extra, Boolean(que))
  if (copia) senales.push(copia)
  if (extra.escondida) {
    senales.push({ id: 'esconde_su_codigo', peso: 18, fuerza: 'debil', grupo: 'debiles', texto: 'La página esconde su código para que no se vea qué hace.' })
  }
  return senales
}
