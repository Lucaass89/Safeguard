import { enlaceAlPanel, ventanaDe } from './detector.js'

const caja = document.querySelector('#resultado')
const sello = document.querySelector('#sello')
const frase = document.querySelector('#frase')
const dominio = document.querySelector('#dominio')
const motivos = document.querySelector('#motivos')
const hacer = document.querySelector('#hacer')
const aviso = document.querySelector('#aviso')
const completo = document.querySelector('#completo')
const avisar = document.querySelector('#avisar')
const marcar = document.querySelector('#marcar')
const circulos = document.querySelector('#circulos')

function mostrar(estado) {
  const ventana = ventanaDe(estado)
  caja.className = ventana.nivel
  sello.hidden = !ventana.sello
  sello.textContent = ventana.sello
  frase.textContent = ventana.frase
  dominio.hidden = !estado?.dominio
  dominio.textContent = estado?.dominio ?? ''
  motivos.replaceChildren()
  const frases = ventana.nivel === 'neutro' ? [] : (estado?.motivos ?? [])
  motivos.hidden = frases.length === 0
  for (const texto of frases) {
    const item = document.createElement('li')
    item.textContent = texto
    motivos.append(item)
  }
  hacer.hidden = !ventana.hacer
  hacer.textContent = ventana.hacer
  aviso.hidden = !estado?.aviso
  aviso.textContent = estado?.aviso ?? ''
  completo.hidden = ventana.nivel === 'neutro' || !estado?.url
  if (!completo.hidden) completo.href = enlaceAlPanel(estado.url)
}

const recientes = new Map()
let clave = null

chrome.storage.onChanged.addListener((cambios, area) => {
  if (area !== 'session') return
  for (const [cual, { newValue }] of Object.entries(cambios)) {
    if (newValue) recientes.set(cual, newValue)
  }
  if (clave && cambios[clave]?.newValue) mostrar(cambios[clave].newValue)
})

chrome.runtime.sendMessage({ tipo: 'actual' }, (estado) => {
  clave = estado?.clave ?? null
  mostrar(recientes.get(clave) ?? estado)
})

chrome.storage.sync.get(['avisar', 'marcar']).then(({ avisar: activo = true, marcar: marcas = true }) => {
  avisar.checked = activo
  marcar.checked = marcas
})

avisar.addEventListener('change', () => {
  chrome.storage.sync.set({ avisar: avisar.checked })
})

marcar.addEventListener('change', () => {
  chrome.storage.sync.set({ marcar: marcar.checked })
})

chrome.storage.sync.get('circulos').then(({ circulos: activo = true }) => {
  circulos.checked = activo
})

circulos.addEventListener('change', () => {
  chrome.storage.sync.set({ circulos: circulos.checked })
})
