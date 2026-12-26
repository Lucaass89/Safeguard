import { useEffect, useState } from 'react'
import { diferenciaDominio, dominioBase } from './analisis.js'
import { leerFragmento } from './fragmentos.js'
import { leerTodo } from './leerTodo.js'
import { conteoSemaforo, inicioDeSemana, resumenSemana } from './resumenSemana.js'
import { partesDeFila } from './revisados.js'
import { supabase } from './supabase.js'
import { useSesion } from './useSesion.js'

const COLUMNAS = 'id, url_analizada, dominio, nivel_riesgo, explicacion, puntuacion_riesgo, entrada, fecha_analisis'

const ENTRADAS = {
  web: { tipo: 'Enlace', to: '/safelink/enlaces' },
  qr: { tipo: 'QR', to: '/safelink/qr' },
  whatsapp: { tipo: 'Mensaje', to: '/safelink/whatsapp' },
  pdf: { tipo: 'PDF', to: '/safelink/pdf' },
  archivo: { tipo: 'Archivo', to: '/safelink' },
  correo: { tipo: 'Correo', to: '/safelink/correo' },
}

const NIVELES = {
  verde: 'seguro',
  amarillo: 'sospechoso',
  rojo: 'peligroso',
  gris: 'sin_verificar',
}

export function haceCuanto(fecha) {
  const minutos = Math.floor((Date.now() - new Date(fecha).getTime()) / 60000)
  if (minutos < 1) return 'Recién'
  if (minutos < 60) return `Hace ${minutos} min`
  const horas = Math.floor(minutos / 60)
  if (horas < 24) return `Hace ${horas} h`
  const dias = Math.floor(horas / 24)
  if (dias === 1) return 'Ayer'
  if (dias < 7) return `Hace ${dias} días`
  return new Date(fecha).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })
}

function diferenciaDe(fila, host) {
  if (!fila.explicacion) return null
  const mismoSitio = host && fila.dominio && dominioBase(host) === fila.dominio
  const diferencia = diferenciaDominio(mismoSitio ? host : fila.dominio || host)
  return diferencia && fila.explicacion.includes(diferencia.frase) ? diferencia : null
}

function partesDeMensaje(fila) {
  const fragmento = leerFragmento(fila.id)
  if (fragmento) return { titulo: fragmento, ruta: '', host: '' }
  const enlace = partesDeFila(fila)
  return enlace.host ? enlace : { titulo: 'Mensaje de WhatsApp', ruta: '', host: '' }
}

function armarItem(fila) {
  const entrada = ENTRADAS[fila.entrada] ?? ENTRADAS.web
  const { titulo, ruta, host } = fila.entrada === 'whatsapp' ? partesDeMensaje(fila) : partesDeFila(fila)
  return {
    id: fila.id,
    entrada: ENTRADAS[fila.entrada] ? fila.entrada : 'web',
    fecha: fila.fecha_analisis,
    titulo,
    ruta,
    host,
    diferencia: fila.entrada === 'whatsapp' && !host ? null : diferenciaDe(fila, host),
    texto: `${titulo}${ruta}`,
    tipo: entrada.tipo,
    to: entrada.to,
    nivel: NIVELES[fila.nivel_riesgo] ?? 'sin_verificar',
    nivelRiesgo: NIVELES[fila.nivel_riesgo] ? fila.nivel_riesgo : 'gris',
    url: fila.url_analizada,
    dominio: fila.dominio,
    cuando: haceCuanto(fila.fecha_analisis),
    motivos: fila.explicacion ? [fila.explicacion] : [],
  }
}

const SIN_LEER = { usuarioId: null, limite: 0, items: [], hayMas: false, error: false }

export function useAnalisisPropios({ limite = 5 } = {}) {
  const { sesion, cargando: cargandoSesion } = useSesion()
  const usuarioId = sesion?.user?.id ?? null
  const [leido, setLeido] = useState(SIN_LEER)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!usuarioId) return undefined
    let activo = true

    leerTodo(
      (desde, hasta) =>
        supabase
          .from('safelink_analisis')
          .select(COLUMNAS)
          .eq('usuario_id', usuarioId)
          .order('fecha_analisis', { ascending: false })
          .range(desde, Math.min(hasta, limite)),
      { maximo: limite + 1 },
    ).then(({ data, error }) => {
      if (!activo) return
      setLeido((previo) => {
        const mismo = previo.usuarioId === usuarioId ? previo : SIN_LEER
        if (error) return { ...mismo, usuarioId, limite, error: true }
        return { usuarioId, limite, items: data.slice(0, limite).map(armarItem), hayMas: data.length > limite, error: false }
      })
    })

    return () => {
      activo = false
    }
  }, [usuarioId, limite, version])

  const recargar = () => setVersion((actual) => actual + 1)

  if (!usuarioId) return { cargando: cargandoSesion, cargandoMas: false, items: [], hayMas: false, error: false, recargar }
  if (leido.usuarioId !== usuarioId) return { cargando: true, cargandoMas: false, items: [], hayMas: false, error: false, recargar }
  return { cargando: false, cargandoMas: leido.limite !== limite, items: leido.items, hayMas: leido.hayMas, error: leido.error, recargar }
}

export function useResumenSemana() {
  const { sesion } = useSesion()
  const usuarioId = sesion?.user?.id ?? null
  const [leido, setLeido] = useState({ usuarioId: null, texto: null, conteo: null })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!usuarioId) return undefined
    let activo = true

    supabase
      .from('safelink_analisis')
      .select('entrada, nivel_riesgo')
      .eq('usuario_id', usuarioId)
      .gte('fecha_analisis', inicioDeSemana().toISOString())
      .limit(5000)
      .then(({ data, error }) => {
        if (!activo) return
        setLeido({
          usuarioId,
          texto: error ? null : resumenSemana(data ?? []),
          conteo: error ? null : conteoSemaforo(data ?? []),
        })
      })

    return () => {
      activo = false
    }
  }, [usuarioId, version])

  const recargar = () => setVersion((actual) => actual + 1)
  const vigente = usuarioId && leido.usuarioId === usuarioId
  return { texto: vigente ? leido.texto : null, conteo: vigente ? leido.conteo : null, recargar }
}

export function useTotalesPropios() {
  const { sesion } = useSesion()
  const usuarioId = sesion?.user?.id ?? null
  const [leido, setLeido] = useState({ usuarioId: null, total: 0, peligrosos: 0, seguros: 0, dudosos: 0, error: false })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!usuarioId) return undefined
    let activo = true
    const contar = (consulta) => consulta.then(({ count, error }) => (error ? null : count ?? 0))
    const base = () =>
      supabase.from('safelink_analisis').select('id', { count: 'exact', head: true }).eq('usuario_id', usuarioId)

    Promise.all([
      contar(base()),
      contar(base().eq('nivel_riesgo', 'rojo')),
      contar(base().eq('nivel_riesgo', 'verde')),
      contar(base().eq('nivel_riesgo', 'amarillo')),
    ]).then(([total, peligrosos, seguros, dudosos]) => {
      if (!activo) return
      if ([total, peligrosos, seguros, dudosos].includes(null)) {
        setLeido((previo) =>
          previo.usuarioId === usuarioId && !previo.error
            ? previo
            : { usuarioId, total: 0, peligrosos: 0, seguros: 0, dudosos: 0, error: true },
        )
        return
      }
      setLeido({ usuarioId, total, peligrosos, seguros, dudosos, error: false })
    })

    return () => {
      activo = false
    }
  }, [usuarioId, version])

  const recargar = () => setVersion((actual) => actual + 1)
  const vigente = usuarioId && leido.usuarioId === usuarioId
  return {
    total: vigente ? leido.total : 0,
    peligrosos: vigente ? leido.peligrosos : 0,
    seguros: vigente ? leido.seguros : 0,
    dudosos: vigente ? leido.dudosos : 0,
    cargando: Boolean(usuarioId) && !vigente,
    error: Boolean(vigente && leido.error),
    recargar,
  }
}

export async function borrarAnalisis(ids) {
  const { error } = await supabase.from('safelink_analisis').delete().in('id', ids)
  return !error
}
