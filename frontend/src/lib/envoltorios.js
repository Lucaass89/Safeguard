const PARAMETRO = [
  [/(?:^|\.)safelinks\.protection\.outlook\.(?:com|cn|us)$/, ['url']],
  [/^(?:www\.)?google\.(?:com|[a-z]{2}|com?\.[a-z]{2})$/, ['q', 'url'], /^\/url$/],
  [/^l[m]?\.(?:facebook|instagram|messenger)\.com$/, ['u'], /^\/(?:l\.php)?$/],
  [/^(?:www\.)?youtube\.com$/, ['q'], /^\/redirect$/],
  [/^(?:www\.)?linkedin\.com$/, ['url'], /^\/(?:redir\/redirect|safety\/go)$/],
  [/(?:^|\.)linkprotect\.cudasvc\.com$/, ['a'], /^\/url$/],
  [/(?:^|\.)fireeye\.com$/, ['u']],
  [/(?:^|\.)emailprotection\.link$/, ['u', 'url']],
  [/^(?:www\.)?bing\.com$/, ['r', 'url'], /^\/(?:ck|aclick|newtabredir)/],
]

function direccionWeb(texto) {
  if (!texto) return null
  try {
    const url = new URL(texto)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}

function deProofpoint(url) {
  if (!/(?:^|\.)urldefense\.(?:proofpoint\.com|com|us)$/.test(url.hostname)) return null
  const tercera = url.href.match(/\/v3\/__(.+?)__;/)?.[1]
  if (tercera) return direccionWeb(tercera.replace(/^(https?:\/)(?=[^/])/i, '$1/'))
  const escondida = url.searchParams.get('u')
  if (!escondida) return null
  if (/\/v2\//.test(url.pathname)) {
    try {
      return direccionWeb(decodeURIComponent(escondida.replace(/-/g, '%').replace(/_/g, '/')))
    } catch {
      return null
    }
  }
  return direccionWeb(escondida)
}

function sacarUno(url) {
  const proofpoint = deProofpoint(url)
  if (proofpoint) return proofpoint
  if (/^secure-web\.cisco\.com$/.test(url.hostname)) {
    const final = url.pathname.split('/').at(-1)
    try {
      return direccionWeb(decodeURIComponent(final))
    } catch {
      return null
    }
  }
  for (const [sitio, parametros, camino] of PARAMETRO) {
    if (!sitio.test(url.hostname) || (camino && !camino.test(url.pathname))) continue
    for (const nombre of parametros) {
      const destino = direccionWeb(url.searchParams.get(nombre))
      if (destino) return destino
    }
  }
  return null
}

export function sacarEnvoltorio(direccion) {
  let actual = String(direccion ?? '').trim()
  for (let i = 0; i < 4; i += 1) {
    let url
    try {
      url = new URL(/^https?:/i.test(actual) ? actual : `https://${actual}`)
    } catch {
      return actual
    }
    const destino = sacarUno(url)
    if (!destino) return actual
    actual = destino
  }
  return actual
}
