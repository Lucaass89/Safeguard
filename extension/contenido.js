const CLAVE_MARCAR = 'marcar'
const ATRIBUTO = 'data-sl-marca'
const MOTIVO = 'data-sl-motivo'
const MAX_POR_VEZ = 300
const ESPERA = 500

const cache = new Map()
let activo = true
let observador = null
let tiempo = null
let turno = 0
let globo = null

function hayExtension() {
  try {
    return Boolean(chrome.runtime && chrome.runtime.id)
  } catch {
    return false
  }
}

function esHttp(href) {
  return typeof href === 'string' && /^https?:\/\//i.test(href)
}

function nombreNivel(nivel) {
  return nivel === 'rojo' ? 'Rojo' : 'Amarillo'
}

function limpiar(a) {
  a.classList.remove('sl-link', 'sl-link-rojo', 'sl-link-amarillo')
  a.removeAttribute(ATRIBUTO)
  a.removeAttribute(MOTIVO)
}

function aplicar(a, estado) {
  if (!estado || estado === 'ok') {
    if (a.hasAttribute(ATRIBUTO)) limpiar(a)
    return
  }
  const nivel = estado.nivel
  const clase = nivel === 'rojo' ? 'sl-link-rojo' : 'sl-link-amarillo'
  const otra = nivel === 'rojo' ? 'sl-link-amarillo' : 'sl-link-rojo'
  if (a.getAttribute(ATRIBUTO) !== nivel || !a.classList.contains('sl-link')) {
    a.classList.add('sl-link', clase)
    a.classList.remove(otra)
    a.setAttribute(ATRIBUTO, nivel)
  }
  const motivo = estado.motivo || (nivel === 'rojo' ? 'No lo abras.' : 'Revisá antes de abrir.')
  a.setAttribute(MOTIVO, `SafeLink · ${nombreNivel(nivel)}: ${motivo}`)
}

function aplicarTodo() {
  for (const a of document.links) {
    if (!esHttp(a.href)) continue
    aplicar(a, cache.get(a.href))
  }
}

function quitarTodo() {
  for (const a of document.links) {
    if (a.hasAttribute(ATRIBUTO)) limpiar(a)
  }
  esconderGlobo()
}

function escanear() {
  if (!activo || !hayExtension()) return
  const desconocidos = new Set()
  for (const a of document.links) {
    if (!esHttp(a.href)) continue
    if (!cache.has(a.href)) desconocidos.add(a.href)
  }
  aplicarTodo()
  if (desconocidos.size === 0) return
  const urls = [...desconocidos].slice(0, MAX_POR_VEZ)
  const quedan = desconocidos.size > urls.length
  try {
    chrome.runtime.sendMessage({ tipo: 'marcar-enlaces', urls }, (resp) => {
      if (chrome.runtime.lastError || !resp) return
      const marcas = resp.marcas || {}
      for (const href of urls) cache.set(href, marcas[href] || 'ok')
      aplicarTodo()
      if (quedan) agendar(50)
    })
  } catch {
    /* la extensión se recargó */
  }
}

function agendar(espera = ESPERA) {
  const cuando = Date.now() + espera
  if (tiempo && turno <= cuando) return
  clearTimeout(tiempo)
  turno = cuando
  tiempo = setTimeout(() => {
    tiempo = null
    escanear()
  }, espera)
}

function globoTip() {
  if (globo && globo.isConnected) return globo
  globo = document.createElement('div')
  globo.className = 'sl-tip'
  globo.setAttribute('hidden', '')
  const raiz = document.documentElement
  raiz.appendChild(globo)
  return globo
}

function esconderGlobo() {
  if (globo) globo.setAttribute('hidden', '')
}

function mostrarGlobo(a, x, y) {
  const texto = a.getAttribute(MOTIVO)
  if (!texto) return
  const tip = globoTip()
  tip.textContent = texto
  tip.removeAttribute('hidden')
  const ancho = tip.offsetWidth
  const alto = tip.offsetHeight
  const izq = Math.min(Math.max(8, x + 12), window.innerWidth - ancho - 8)
  const arr = y + alto + 24 > window.innerHeight ? y - alto - 12 : y + 18
  tip.style.left = `${izq}px`
  tip.style.top = `${Math.max(8, arr)}px`
}

function alPasar(evento) {
  if (!activo) return
  const a = evento.target.closest && evento.target.closest(`a[${ATRIBUTO}]`)
  if (a) mostrarGlobo(a, evento.clientX, evento.clientY)
  else esconderGlobo()
}

function prender() {
  activo = true
  if (!observador) {
    observador = new MutationObserver(() => agendar())
    observador.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] })
    document.addEventListener('mouseover', alPasar, true)
    document.addEventListener('mouseout', esconderGlobo, true)
    window.addEventListener('scroll', esconderGlobo, true)
  }
  agendar(0)
}

function apagar() {
  activo = false
  clearTimeout(tiempo)
  tiempo = null
  quitarTodo()
}

function iniciar() {
  if (!hayExtension()) return
  chrome.storage.sync.get(CLAVE_MARCAR).then(({ [CLAVE_MARCAR]: quiere = true }) => {
    if (quiere) prender()
  })
  chrome.storage.onChanged.addListener((cambios, area) => {
    if (area !== 'sync' || !cambios[CLAVE_MARCAR]) return
    if (cambios[CLAVE_MARCAR].newValue === false) apagar()
    else prender()
  })
}

iniciar()
