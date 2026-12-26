const CLAVE = 'circulos'
const HECHO = 'data-sl-circulo'
const ESPERA = 400
const MAX_POR_VEZ = 60

const BUSCADORES = [
  { host: /(^|\.)google\.[a-z.]+$/, titulos: '#search a:has(h3), #rso a:has(h3)', lugar: (a) => a.querySelector('h3') },
  { host: /(^|\.)bing\.com$/, titulos: '#b_results li.b_algo h2 a', lugar: (a) => a },
  {
    host: /(^|\.)duckduckgo\.com$/,
    titulos: 'a[data-testid="result-title-a"], a.result__a',
    lugar: (a) => a.querySelector('span') ?? a,
  },
]

const buscador = BUSCADORES.find((uno) => uno.host.test(location.hostname))
const marcas = new Map()
let activo = false
let observador = null
let tiempo = null
let turno = 0

function hayExtension() {
  try {
    return Boolean(chrome.runtime?.id)
  } catch {
    return false
  }
}

function resultados() {
  const vistos = new Set()
  const lista = []
  for (const a of document.querySelectorAll(buscador.titulos)) {
    const lugar = buscador.lugar(a)
    if (!lugar || vistos.has(lugar)) continue
    vistos.add(lugar)
    lista.push({ a, lugar, href: a.getAttribute('href') ?? '' })
  }
  return lista
}

function circuloDe(lugar) {
  const primero = lugar.firstElementChild
  if (primero?.classList.contains('sl-circulo')) return primero
  const circulo = document.createElement('span')
  circulo.className = 'sl-circulo'
  circulo.setAttribute('role', 'img')
  lugar.prepend(circulo)
  return circulo
}

function pintar({ a, lugar, href }) {
  const marca = marcas.get(href)
  if (!marca) return
  const circulo = circuloDe(lugar)
  circulo.className = `sl-circulo sl-circulo-${marca.nivel}`
  circulo.title = marca.texto
  circulo.setAttribute('aria-label', marca.texto)
  a.setAttribute(HECHO, marca.nivel)
}

function quitarTodo() {
  for (const circulo of document.querySelectorAll('.sl-circulo')) circulo.remove()
  for (const a of document.querySelectorAll(`[${HECHO}]`)) a.removeAttribute(HECHO)
}

function revisar() {
  if (!activo || !hayExtension()) return
  const lista = resultados()
  const faltan = [...new Set(lista.filter(({ href }) => href && !marcas.has(href)).map(({ href }) => href))]
  for (const uno of lista) pintar(uno)
  if (faltan.length === 0) return
  const enlaces = faltan.slice(0, MAX_POR_VEZ)
  try {
    chrome.runtime.sendMessage({ tipo: 'marcar-resultados', enlaces, pagina: location.href }, (respuesta) => {
      if (chrome.runtime.lastError || !respuesta) return
      for (const href of enlaces) marcas.set(href, respuesta.marcas?.[href] ?? null)
      if (!activo) return
      for (const uno of resultados()) pintar(uno)
      if (faltan.length > enlaces.length) agendar(50)
    })
  } catch {
    activo = false
  }
}

function agendar(espera = ESPERA) {
  const cuando = Date.now() + espera
  if (tiempo && turno <= cuando) return
  clearTimeout(tiempo)
  turno = cuando
  tiempo = setTimeout(() => {
    tiempo = null
    revisar()
  }, espera)
}

function prender() {
  activo = true
  observador ??= new MutationObserver(() => agendar())
  observador.observe(document.body ?? document.documentElement, { childList: true, subtree: true })
  agendar(0)
}

function apagar() {
  activo = false
  clearTimeout(tiempo)
  tiempo = null
  observador?.disconnect()
  quitarTodo()
}

if (buscador && hayExtension()) {
  chrome.storage.sync.get(CLAVE).then(({ [CLAVE]: quiere = true }) => (quiere ? prender() : null))
  chrome.storage.onChanged.addListener((cambios, area) => {
    if (area !== 'sync' || !cambios[CLAVE]) return
    if (cambios[CLAVE].newValue === false) apagar()
    else prender()
  })
}
