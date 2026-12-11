import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { nombreEmpresa } from '../lib/formato.js'
import { supabase } from '../lib/supabase.js'
import { useMembresia } from '../lib/useMembresia.js'
import { useAvisoIngreso } from '../lib/useAvisoIngreso.js'
import Avatar from './Avatar.jsx'

function etiquetaRol(rol) {
  if (rol === 'Admin_Principal') return 'Administrador principal'
  if (rol === 'Tecnico') return 'Técnico'
  if (typeof rol === 'string' && rol.trim()) return rol.trim()
  return ''
}

function nombreVisible(usuario) {
  const meta = usuario.user_metadata ?? {}
  const nombre = (meta.full_name || meta.name || '').trim()
  if (!nombre || nombre === usuario.email) return ''
  return nombre
}

export function MenuCuenta({ sesion }) {
  const { pathname } = useLocation()
  const [abiertoEn, setAbiertoEn] = useState(null)
  const abierto = abiertoEn === pathname
  const setAbierto = (valor) => setAbiertoEn(valor ? pathname : null)
  const [empresaDe, setEmpresaDe] = useState({ id: null, nombre: null })
  const caja = useRef(null)
  const boton = useRef(null)
  const usuario = sesion.user
  const { pertenece, rol, organizacionId, cargando: cargandoMembresia } = useMembresia()
  useAvisoIngreso(sesion, rol)
  const nombre = nombreVisible(usuario)
  const correo = usuario.email ?? ''
  const empresa = empresaDe.id === organizacionId ? empresaDe.nombre : null
  const empresaLista = !organizacionId || empresa !== null
  const lineaEmpresa = pertenece && !cargandoMembresia && empresaLista
    ? [empresa, etiquetaRol(rol)].filter(Boolean).join(' · ')
    : ''

  useEffect(() => {
    if (!organizacionId) return undefined

    let activo = true
    supabase
      .from('organizaciones')
      .select('nombre_empresa')
      .eq('id', organizacionId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!activo) return
        if (error) {
          setEmpresaDe({ id: organizacionId, nombre: '' })
          return
        }
        setEmpresaDe({ id: organizacionId, nombre: nombreEmpresa(data?.nombre_empresa) })
      })

    return () => {
      activo = false
    }
  }, [organizacionId])

  useEffect(() => {
    if (!abierto) return undefined

    function alClick(evento) {
      if (!caja.current?.contains(evento.target)) setAbiertoEn(null)
    }

    function alTecla(evento) {
      if (evento.key !== 'Escape') return
      setAbiertoEn(null)
      boton.current?.focus()
    }

    document.addEventListener('mousedown', alClick)
    document.addEventListener('keydown', alTecla)
    return () => {
      document.removeEventListener('mousedown', alClick)
      document.removeEventListener('keydown', alTecla)
    }
  }, [abierto])

  function moverFoco(evento) {
    if (evento.key !== 'ArrowDown' && evento.key !== 'ArrowUp') return
    const items = [...caja.current.querySelectorAll('[role="menuitem"]')]
    if (!items.length) return
    evento.preventDefault()
    const actual = items.indexOf(document.activeElement)
    const delta = evento.key === 'ArrowDown' ? 1 : -1
    const siguiente = actual === -1
      ? (evento.key === 'ArrowDown' ? 0 : items.length - 1)
      : (actual + delta + items.length) % items.length
    items[siguiente].focus()
  }

  function salir() {
    setAbierto(false)
    sessionStorage.removeItem('sg-recibido')
    sessionStorage.removeItem(`sg-acceso:${usuario.id}`)
    supabase.auth.signOut()
  }

  return (
    <div className="nav-cuenta-menu" ref={caja} onKeyDown={moverFoco}>
      <button
        ref={boton}
        className="nav-cuenta-boton"
        type="button"
        aria-haspopup="menu"
        aria-expanded={abierto}
        aria-controls="menu-cuenta"
        aria-label="Abrir menú de cuenta"
        onClick={() => setAbierto(!abierto)}
      >
        <Avatar user={usuario} size={40} />
      </button>
      {abierto && (
        <div className="nav-menu" id="menu-cuenta" role="menu" aria-label="Cuenta">
          <div className="nav-menu-quien">
            {nombre && <strong>{nombre}</strong>}
            {correo && <span>{correo}</span>}
            {lineaEmpresa && <span className="nav-menu-empresa">{lineaEmpresa}</span>}
          </div>
          <hr className="nav-menu-linea" />
          <Link role="menuitem" tabIndex={-1} to="/panel" onClick={() => setAbierto(false)}>
            Inicio del panel
          </Link>
          <Link role="menuitem" tabIndex={-1} to="/panel/historial" onClick={() => setAbierto(false)}>
            Historial de SafeLink
          </Link>
          <Link role="menuitem" tabIndex={-1} to="/panel/perfil" onClick={() => setAbierto(false)}>
            Perfil
          </Link>
          <button className="nav-menu-salir" type="button" role="menuitem" tabIndex={-1} onClick={salir}>
            Cerrar sesión
          </button>
        </div>
      )}
    </div>
  )
}

export default MenuCuenta
