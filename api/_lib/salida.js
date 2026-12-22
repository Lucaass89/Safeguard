import { lookup } from 'node:dns/promises'
import http from 'node:http'
import net from 'node:net'
import { ipInterna, nombreInterno, sinCorchetes } from './red.js'

const ESPERA_CONEXION = 6000
const PESO_MAXIMO = 30_000_000
const CONEXIONES_MAXIMAS = 250

export class SalidaBloqueada extends Error {
  constructor(motivo) {
    super(motivo)
    this.name = 'SalidaBloqueada'
    this.motivo = motivo
  }
}

export function puertoPermitido(puerto) {
  return puerto === 80 || puerto === 443 || (Number.isInteger(puerto) && puerto >= 1024 && puerto <= 65535)
}

export async function direccionPublica(host, resolver = lookup) {
  const limpio = sinCorchetes(host).replace(/\.$/, '')
  const familia = net.isIP(limpio)
  if (familia) {
    if (ipInterna(limpio)) throw new SalidaBloqueada('bloqueado')
    return { address: limpio, family: familia }
  }
  if (nombreInterno(limpio)) throw new SalidaBloqueada('bloqueado')
  let direcciones
  try {
    direcciones = await resolver(limpio, { all: true })
  } catch (error) {
    throw new SalidaBloqueada(error?.code === 'ENOTFOUND' ? 'no_resuelve' : 'dns')
  }
  if (!direcciones.length) throw new SalidaBloqueada('no_resuelve')
  if (direcciones.some(({ address }) => ipInterna(address))) throw new SalidaBloqueada('bloqueado')
  return direcciones.find(({ family }) => family === 4) ?? direcciones[0]
}

function partirDestino(texto) {
  const hallado = String(texto).match(/^(\[[^\]]+\]|[^:]+):(\d{1,5})$/)
  return hallado ? { host: hallado[1], puerto: Number(hallado[2]) } : null
}

const SACAR = new Set(['proxy-connection', 'proxy-authorization', 'connection', 'keep-alive', 'te', 'trailer', 'upgrade'])

function cabecerasLimpias(cabeceras) {
  return Object.fromEntries(Object.entries(cabeceras).filter(([nombre]) => !SACAR.has(nombre.toLowerCase())))
}

export function abrirSalida({ resolver = lookup, permitir = null } = {}) {
  const vivos = new Set()
  const bloqueados = []
  let peso = 0
  let conexiones = 0

  async function elegir(host, puerto) {
    conexiones += 1
    if (conexiones > CONEXIONES_MAXIMAS || peso > PESO_MAXIMO) throw new SalidaBloqueada('limite')
    if (permitir?.(host, puerto)) return { address: sinCorchetes(host), family: 4 }
    if (!puertoPermitido(puerto)) throw new SalidaBloqueada('puerto')
    return direccionPublica(host, resolver)
  }

  function contar(socket) {
    vivos.add(socket)
    socket.on('data', (parte) => {
      peso += parte.length
      if (peso > PESO_MAXIMO) socket.destroy()
    })
    socket.on('close', () => vivos.delete(socket))
    socket.on('error', () => socket.destroy())
  }

  const servidor = http.createServer(async (pedido, respuesta) => {
    let destino
    try {
      destino = new URL(pedido.url)
      if (destino.protocol !== 'http:') throw new SalidaBloqueada('protocolo')
      const puerto = Number(destino.port || 80)
      const { address } = await elegir(destino.hostname, puerto)
      const afuera = http.request({
        host: address,
        port: puerto,
        method: pedido.method,
        path: `${destino.pathname}${destino.search}`,
        headers: { ...cabecerasLimpias(pedido.headers), host: destino.host, connection: 'close' },
        setHost: false,
        agent: false,
        timeout: ESPERA_CONEXION,
      })
      afuera.on('socket', contar)
      afuera.on('timeout', () => afuera.destroy(new Error('tiempo')))
      afuera.on('response', (llegada) => {
        try {
          respuesta.writeHead(llegada.statusCode ?? 502, cabecerasLimpias(llegada.headers))
          llegada.pipe(respuesta)
        } catch {
          llegada.destroy()
          respuesta.destroy()
        }
      })
      afuera.on('error', () => (respuesta.headersSent ? respuesta.destroy() : respuesta.writeHead(502).end()))
      respuesta.on('close', () => afuera.destroy())
      pedido.pipe(afuera)
    } catch (error) {
      bloqueados.push({ host: destino?.hostname ?? '', motivo: error?.motivo ?? 'conexion' })
      respuesta.writeHead(403).end()
    }
  })

  servidor.on('connect', async (pedido, cliente, cabeza) => {
    cliente.on('error', () => cliente.destroy())
    vivos.add(cliente)
    cliente.on('close', () => vivos.delete(cliente))
    const destino = partirDestino(pedido.url)
    try {
      if (!destino) throw new SalidaBloqueada('protocolo')
      const { address } = await elegir(destino.host, destino.puerto)
      const afuera = net.connect({ host: address, port: destino.puerto })
      contar(afuera)
      afuera.setTimeout(ESPERA_CONEXION, () => afuera.connecting && afuera.destroy())
      afuera.once('connect', () => {
        cliente.write('HTTP/1.1 200 Connection Established\r\n\r\n')
        if (cabeza.length) afuera.write(cabeza)
        afuera.pipe(cliente)
        cliente.pipe(afuera)
      })
      afuera.on('close', () => cliente.destroy())
      cliente.on('close', () => afuera.destroy())
    } catch (error) {
      bloqueados.push({ host: destino?.host ?? '', motivo: error?.motivo ?? 'conexion' })
      cliente.end('HTTP/1.1 403 Forbidden\r\n\r\n')
    }
  })

  servidor.on('upgrade', (_, cliente) => cliente.destroy())
  servidor.on('clientError', (_, cliente) => cliente.destroy())

  return new Promise((listo, fallo) => {
    servidor.once('error', fallo)
    servidor.listen(0, '127.0.0.1', () => {
      listo({
        puerto: servidor.address().port,
        bloqueados,
        cerrar() {
          for (const vivo of vivos) vivo.destroy()
          servidor.close()
          servidor.closeAllConnections?.()
        },
      })
    })
  })
}
