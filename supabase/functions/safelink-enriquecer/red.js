export function sinCorchetes(host) {
  return String(host ?? '').replace(/^\[|\]$/g, '').toLowerCase()
}

export function esIpv4(texto) {
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(texto)
}

function ipv4Interna(ip) {
  const [a, b, c] = ip.split('.').map(Number)
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0 && (c === 0 || c === 2)) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113) ||
    a >= 224
  )
}

function gruposIpv6(ip) {
  let texto = ip.split('%')[0]
  const v4 = texto.match(/(\d{1,3}(?:\.\d{1,3}){3})$/)
  if (v4) {
    const [a, b, c, d] = v4[1].split('.').map(Number)
    texto = `${texto.slice(0, -v4[1].length)}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`
  }
  const [cabeza, cola, ...resto] = texto.split('::')
  if (resto.length) return null
  const izquierda = cabeza ? cabeza.split(':') : []
  const derecha = cola ? cola.split(':') : []
  const faltan = 8 - izquierda.length - derecha.length
  if (cola === undefined ? faltan !== 0 : faltan < 1) return null
  const grupos = [...izquierda, ...Array(cola === undefined ? 0 : faltan).fill('0'), ...derecha]
  const numeros = grupos.map((grupo) => (/^[0-9a-f]{1,4}$/i.test(grupo) ? parseInt(grupo, 16) : NaN))
  return numeros.some(Number.isNaN) ? null : numeros
}

function ipv6Interna(ip) {
  const g = gruposIpv6(ip)
  if (!g) return true
  const ceros = (desde, hasta) => g.slice(desde, hasta).every((grupo) => grupo === 0)
  const v4 = (alto, bajo) => `${alto >> 8}.${alto & 255}.${bajo >> 8}.${bajo & 255}`
  if (ceros(0, 7) && (g[7] === 0 || g[7] === 1)) return true
  if (ceros(0, 5) && g[5] === 0xffff) return ipv4Interna(v4(g[6], g[7]))
  if (g[0] === 0x64 && g[1] === 0xff9b && ceros(2, 6)) return ipv4Interna(v4(g[6], g[7]))
  if (g[0] === 0x2002) return ipv4Interna(v4(g[1], g[2]))
  return (
    (g[0] & 0xfe00) === 0xfc00 ||
    (g[0] & 0xffc0) === 0xfe80 ||
    (g[0] & 0xffc0) === 0xfec0 ||
    (g[0] & 0xff00) === 0xff00 ||
    (g[0] === 0x2001 && g[1] === 0x0db8) ||
    ceros(0, 6)
  )
}

export function ipInterna(ip) {
  return ip.includes(':') ? ipv6Interna(ip) : ipv4Interna(ip)
}

export function nombreInterno(host) {
  return (
    !host.includes('.') ||
    host === 'localhost' ||
    /\.(localhost|local|internal|intranet|lan|home|corp|arpa)$/.test(host) ||
    host === 'metadata.google.internal'
  )
}
