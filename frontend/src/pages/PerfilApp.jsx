import { BellRinging } from '@phosphor-icons/react/dist/csr/BellRinging'
import { Buildings } from '@phosphor-icons/react/dist/csr/Buildings'
import { CaretLeft } from '@phosphor-icons/react/dist/csr/CaretLeft'
import { CaretRight } from '@phosphor-icons/react/dist/csr/CaretRight'
import { Database } from '@phosphor-icons/react/dist/csr/Database'
import { DeviceMobile } from '@phosphor-icons/react/dist/csr/DeviceMobile'
import { Flag } from '@phosphor-icons/react/dist/csr/Flag'
import { PaintBrush } from '@phosphor-icons/react/dist/csr/PaintBrush'
import { Question } from '@phosphor-icons/react/dist/csr/Question'
import { ShareNetwork } from '@phosphor-icons/react/dist/csr/ShareNetwork'
import { ShieldCheck } from '@phosphor-icons/react/dist/csr/ShieldCheck'
import { SignOut } from '@phosphor-icons/react/dist/csr/SignOut'
import { User } from '@phosphor-icons/react/dist/csr/User'
import { UsersThree } from '@phosphor-icons/react/dist/csr/UsersThree'
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import IconoDuo from '../components/IconoDuo.jsx'
import { DibujoFamilia, EscudoNivel } from '../components/Ilustraciones.jsx'
import { etiquetaRol, fotoDe, metodosDe } from '../lib/cuentaUsuario.js'
import { codigoValido, formatoCodigo, minutosRestantes, normalizarCodigo, textoVinculo } from '../lib/familia.js'
import { nombreEmpresa } from '../lib/formato.js'
import { leerVistas } from '../lib/lecciones.js'
import { alternarEnLista } from '../lib/guardadoLocal.js'
import { estadoLista, guardarHechas, leerHechas } from '../lib/listaSeguridad.js'
import { calcularLogros } from '../lib/logros.js'
import { usePortapapeles } from '../lib/portapapeles.js'
import { nivelProteccion, tonoProteccion } from '../lib/proteccion.js'
import { leerRacha, textoRacha } from '../lib/racha.js'
import { textoInvitacion } from '../lib/reportesPropios.js'
import { supabase } from '../lib/supabase.js'
import { textoEstado } from '../lib/avisos.js'
import { useTotalesPropios } from '../lib/useAnalisisPropios.js'
import { useActualizacion } from '../lib/useActualizacion.js'
import { appParaAvisos, useAvisos } from '../lib/useAvisos.js'
import { esAdministrador, useMembresia } from '../lib/useMembresia.js'
import { useSesion } from '../lib/useSesion.js'
import PanelPerfil from './PanelPerfil.jsx'
import { CuidadosCuenta, Logros } from '../components/MiProgreso.jsx'
import MisReportes from '../components/MisReportes.jsx'
import './PerfilApp.css'

function iniciales(nombre, correo) {
  const partes = (nombre || '').trim().split(/\s+/).filter(Boolean)
  const base = partes.length >= 2 ? `${partes[0][0]}${partes.at(-1)[0]}` : partes[0] || correo.split('@')[0] || '·'
  return base.slice(0, 2).toUpperCase()
}

function useEmpresa(organizacionId) {
  const [nombre, setNombre] = useState(undefined)
  useEffect(() => {
    if (!organizacionId) return undefined
    let activo = true
    supabase
      .from('organizaciones')
      .select('nombre_empresa')
      .eq('id', organizacionId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (activo) setNombre(error ? undefined : nombreEmpresa(data?.nombre_empresa) || null)
      })
    return () => {
      activo = false
    }
  }, [organizacionId])
  return organizacionId ? nombre : undefined
}

function useResumenCuenta(usuarioId) {
  const [resumen, setResumen] = useState({ reportes: null, familia: null })
  useEffect(() => {
    let activo = true
    Promise.all([
      supabase
        .from('safelink_reportes')
        .select('id', { count: 'exact', head: true })
        .eq('usuario_id', usuarioId)
        .then(({ count, error }) => (error ? null : count ?? 0)),
      supabase.rpc('familia_mis_vinculos').then(({ data, error }) => (error ? null : data ?? [])),
    ]).then(([reportes, familia]) => {
      if (activo) setResumen({ reportes, familia })
    })
    return () => {
      activo = false
    }
  }, [usuarioId])
  return resumen
}

function TarjetaCuenta({ usuario, membresia, empresa }) {
  const meta = usuario.user_metadata ?? {}
  const nombre = (meta.full_name || meta.name || '').trim()
  const foto = fotoDe(usuario)
  const [fotoRota, setFotoRota] = useState(false)
  const metodos = metodosDe(usuario)
  const rol = membresia.pertenece ? etiquetaRol(membresia.rol) : null

  return (
    <section className="pa-cuenta" aria-labelledby="pa-nombre">
      {foto && !fotoRota ? (
        <img className="pa-foto" src={foto} alt="" referrerPolicy="no-referrer" onError={() => setFotoRota(true)} />
      ) : (
        <span className="pa-foto pa-iniciales" aria-hidden="true">
          {iniciales(nombre, usuario.email ?? '')}
        </span>
      )}
      <div className="pa-cuenta-texto">
        <h1 id="pa-nombre">{nombre || 'Tu perfil'}</h1>
        <p>{usuario.email}</p>
        <ul className="pa-chips">
          {rol ? <li>{empresa ? `${rol} · ${empresa}` : rol}</li> : null}
          {metodos?.google ? <li>Entrás con Google</li> : metodos?.clave ? <li>Entrás con contraseña</li> : null}
        </ul>
      </div>
    </section>
  )
}

function abrirLista() {
  const lista = document.getElementById('prog-lista')
  if (!lista) return
  lista.open = true
  lista.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function Proteccion({ nivel }) {
  return (
    <section className="pa-proteccion" aria-labelledby="pa-proteccion-titulo">
      <EscudoNivel porcentaje={nivel.porcentaje} tono={tonoProteccion(nivel.porcentaje)} className="pa-escudo" />
      <div>
        <h2 id="pa-proteccion-titulo">{nivel.frase}</h2>
        <p className="visualmente-oculto">Nivel de protección: {nivel.porcentaje} por ciento.</p>
        {nivel.proximo ? (
          <>
            <p>Lo que más suma ahora: {nivel.proximo.consejo}</p>
            {nivel.proximo.id === 'lista' ? (
              <button type="button" className="pa-boton" onClick={abrirLista}>
                {nivel.proximo.accion}
              </button>
            ) : (
              <Link className="pa-boton" to={nivel.proximo.to}>
                {nivel.proximo.accion}
              </Link>
            )}
          </>
        ) : (
          <p>Tenés todo lo importante activado.</p>
        )}
      </div>
    </section>
  )
}

function Actividad({ totales, racha }) {
  return (
    <section className="pa-actividad" aria-labelledby="pa-actividad-titulo">
      <div className="pa-fila-titulo">
        <h2 id="pa-actividad-titulo">Lo que revisaste</h2>
        <Link to="/safelink">Ver historial</Link>
      </div>
      <ul className="pa-semaforo">
        {[
          ['verde', totales.seguros, 'Seguros'],
          ['amarillo', totales.dudosos, 'Precaución'],
          ['rojo', totales.peligrosos, 'Peligrosos'],
        ].map(([color, cantidad, etiqueta]) => (
          <li key={color} className={cantidad > 0 ? `pa-foco pa-foco-${color}` : `pa-foco pa-foco-${color} pa-foco-apagado`}>
            <strong>{cantidad}</strong>
            <span>{etiqueta}</span>
          </li>
        ))}
      </ul>
      <p className="pa-actividad-pie">{textoRacha(racha)}</p>
    </section>
  )
}

function FilaMenu({ to, icono, titulo, nota, alerta = false, onClick }) {
  const contenido = (
    <>
      <IconoDuo icono={icono} tono={alerta ? 'rojo' : 'azul'} tamano="chico" />
      <span className="pa-menu-texto">
        <strong>{titulo}</strong>
        {nota ? <span>{nota}</span> : null}
      </span>
      <CaretRight className="pa-menu-ir" weight="bold" aria-hidden="true" />
    </>
  )
  return (
    <li>
      {to ? (
        <Link className="pa-menu-fila" to={to}>
          {contenido}
        </Link>
      ) : (
        <button type="button" className="pa-menu-fila" onClick={onClick}>
          {contenido}
        </button>
      )}
    </li>
  )
}

function PerfilApp() {
  const { sesion } = useSesion()
  const usuario = sesion.user
  const navegar = useNavigate()
  const membresia = useMembresia()
  const empresa = useEmpresa(membresia.pertenece ? membresia.organizacionId : null)
  const admin = membresia.pertenece && esAdministrador(membresia.rol)
  const avisos = useAvisos()
  const app = appParaAvisos()
  const portapapeles = usePortapapeles()
  const actualizacion = useActualizacion()
  const totales = useTotalesPropios()
  const [racha] = useState(() => leerRacha())
  const [hechas, setHechas] = useState(() => leerHechas())
  const [vistas] = useState(() => leerVistas())
  const [invitado, setInvitado] = useState('')
  const [saliendo, setSaliendo] = useState(false)
  const { reportes, familia } = useResumenCuenta(usuario.id)

  const lista = estadoLista(hechas, { portapapeles: portapapeles.preferencia === 'si' })
  const nivel = nivelProteccion({
    avisos: app === 'lista' ? avisos.activos && avisos.permiso === 'si' : app === 'vieja' ? false : null,
    portapapeles: portapapeles.disponible ? portapapeles.preferencia === 'si' : null,
    app: actualizacion.enApp && actualizacion.instalada > 0 && actualizacion.ultima ? !actualizacion.hayNueva : null,
    listaListas: lista.listas,
    listaTotal: lista.total,
  })
  const logros = calcularLogros({
    peligrosos: totales.peligrosos,
    total: totales.total,
    mejorRacha: racha.mejor,
    listaCompleta: lista.completa,
    lecciones: vistas.length,
  })

  function alternarTarea(id) {
    const nuevas = alternarEnLista(hechas, id)
    setHechas(nuevas)
    guardarHechas(nuevas)
  }

  async function invitar() {
    const texto = textoInvitacion(usuario.user_metadata?.full_name)
    if (navigator.share) {
      try {
        await navigator.share({ title: 'SafeGuard', text: texto })
        return
      } catch (error) {
        if (error?.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(texto)
      setInvitado('Copiamos el mensaje: pegalo en WhatsApp.')
    } catch {
      setInvitado('No se pudo compartir desde acá.')
    }
  }

  async function salir() {
    setSaliendo(true)
    await supabase.auth.signOut()
    navegar('/', { replace: true })
  }

  const vinculos = Array.isArray(familia) ? familia.length : 0

  return (
    <div className="pa">
      <TarjetaCuenta usuario={usuario} membresia={membresia} empresa={empresa} />

      {admin && empresa === null ? (
        <Link className="pa-alerta" to="/phishguard/empresa">
          <IconoDuo icono={Buildings} tono="amarillo" tamano="chico" />
          <span>
            <strong>Completá los datos de tu empresa</strong>
            <span>Tu empresa todavía no tiene nombre cargado.</span>
          </span>
        </Link>
      ) : null}

      <Proteccion nivel={nivel} />
      <CuidadosCuenta estado={lista} onAlternar={alternarTarea} />
      <Actividad totales={totales} racha={racha} />
      <Logros logros={logros} />

      <nav className="pa-grupos" aria-label="Ajustes">
        <section className="pa-grupo" aria-labelledby="pa-grupo-0">
          <h2 id="pa-grupo-0" className="pa-grupo-titulo">Seguridad y avisos</h2>
          <ul className="pa-menu">
            <FilaMenu
              to="/perfil/seguridad"
              icono={ShieldCheck}
              titulo="Seguridad"
              nota="Contraseña y sesiones abiertas"
            />
            <FilaMenu
              to="/perfil/avisos"
              icono={BellRinging}
              titulo="Avisos al celular"
              nota={app === 'lista' ? textoEstado(avisos) : app === 'pwa' ? 'Necesitan la app de Android' : 'Actualizá la app para recibirlos'}
            />
            <FilaMenu
              to="/perfil/familia"
              icono={UsersThree}
              titulo="Cuidar a un familiar"
              nota={vinculos > 0 ? `${vinculos} ${vinculos === 1 ? 'persona vinculada' : 'personas vinculadas'}` : 'Avisale a alguien si revisás algo peligroso'}
            />
          </ul>
        </section>
        <section className="pa-grupo" aria-labelledby="pa-grupo-1">
          <h2 id="pa-grupo-1" className="pa-grupo-titulo">Tu actividad</h2>
          <ul className="pa-menu">
            <FilaMenu
              to="/perfil/reportes"
              icono={Flag}
              titulo="Mis reportes"
              nota={reportes === null ? 'Lo que nos avisaste' : `${reportes} ${reportes === 1 ? 'reporte' : 'reportes'}`}
            />
            <FilaMenu icono={ShareNetwork} titulo="Invitar a alguien" nota={invitado || 'Mandale SafeGuard por WhatsApp'} onClick={invitar} />
          </ul>
        </section>
        <section className="pa-grupo" aria-labelledby="pa-grupo-2">
          <h2 id="pa-grupo-2" className="pa-grupo-titulo">La app</h2>
          <ul className="pa-menu">
            <FilaMenu to="/perfil/apariencia" icono={PaintBrush} titulo="Apariencia" nota="Tema y enlaces copiados" />
            {actualizacion.enApp ? (
              <FilaMenu
                to="/perfil/version"
                icono={DeviceMobile}
                titulo="Versión de la app"
                nota={actualizacion.hayNueva ? `Hay una nueva: ${actualizacion.ultima.nombre}` : actualizacion.esWeb ? 'App web · Bajá la de Android' : 'Estás al día'}
                alerta={actualizacion.hayNueva}
              />
            ) : null}
            <FilaMenu to="/perfil/datos" icono={Database} titulo="Tus datos y privacidad" nota="Exportar, política y términos" />
          </ul>
        </section>
        <section className="pa-grupo" aria-labelledby="pa-grupo-3">
          <h2 id="pa-grupo-3" className="pa-grupo-titulo">Ayuda y cuenta</h2>
          <ul className="pa-menu">
            <FilaMenu to="/perfil/ayuda" icono={Question} titulo="Ayuda" nota="¿Te pasó algo? Contacto" />
            <FilaMenu to="/perfil/cuenta" icono={User} titulo="Cuenta" nota="Nombre y eliminar la cuenta" />
          </ul>
        </section>
      </nav>

      <button type="button" className="pa-salir" onClick={salir} disabled={saliendo} aria-busy={saliendo}>
        <SignOut weight="bold" aria-hidden="true" />
        {saliendo ? 'Cerrando…' : 'Cerrar sesión'}
      </button>
    </div>
  )
}

function Familia() {
  const [vinculos, setVinculos] = useState(null)
  const [codigo, setCodigo] = useState(null)
  const [escrito, setEscrito] = useState('')
  const [aviso, setAviso] = useState('')
  const [version, setVersion] = useState(0)
  const [ahora, setAhora] = useState(() => Date.now())
  const reloj = useRef(null)

  useEffect(() => {
    let activo = true
    supabase.rpc('familia_mis_vinculos').then(({ data, error }) => {
      if (activo) setVinculos(error ? [] : data ?? [])
    })
    return () => {
      activo = false
    }
  }, [version])

  useEffect(() => {
    if (!codigo) return undefined
    reloj.current = window.setInterval(() => setAhora(Date.now()), 30000)
    return () => window.clearInterval(reloj.current)
  }, [codigo])

  async function crearCodigo() {
    setAviso('')
    const { data, error } = await supabase.rpc('familia_crear_codigo')
    if (error) {
      setAviso(error.message || 'No se pudo crear el código.')
      return
    }
    const fila = Array.isArray(data) ? data[0] : data
    setAhora(Date.now())
    setCodigo(fila)
  }

  async function aceptar(evento) {
    evento.preventDefault()
    if (!codigoValido(escrito)) {
      setAviso('El código tiene 6 letras y números, por ejemplo ABC-234.')
      return
    }
    const { data, error } = await supabase.rpc('familia_aceptar', { p_codigo: normalizarCodigo(escrito) })
    if (error) {
      setAviso(error.message || 'No se pudo usar el código.')
      return
    }
    setEscrito('')
    setAviso(`Listo: ahora cuidás a ${data}. Si revisa algo peligroso, te avisamos al celular.`)
    setVersion((valor) => valor + 1)
  }

  async function quitar(vinculo) {
    const { error } = await supabase.rpc('familia_quitar', { p_otro: vinculo.otro_id })
    setAviso(error ? 'No se pudo quitar. Probá de nuevo.' : `Quitaste a ${vinculo.nombre}.`)
    setVersion((valor) => valor + 1)
  }

  const restante = codigo ? minutosRestantes(codigo.vence, new Date(ahora)) : 0

  return (
    <div className="pa-familia">
      <DibujoFamilia className="pa-familia-dibujo" />
      <p className="pa-intro">
        Si alguien de tu familia revisa algo que da <strong>rojo</strong>, quien lo cuida recibe un aviso al celular con
        el sitio, para llamarlo a tiempo. No se comparte nada más: ni el historial ni los mensajes.
      </p>

      <section className="pa-caja" aria-labelledby="pa-familia-cuidar">
        <h2 id="pa-familia-cuidar">Quiero que me cuiden</h2>
        <p>Creá un código y pasáselo a la persona de confianza. Vence a los 30 minutos.</p>
        {codigo && restante > 0 ? (
          <p className="pa-codigo">
            <strong>{formatoCodigo(codigo.codigo)}</strong>
            <span>Vence en {restante} {restante === 1 ? 'minuto' : 'minutos'}</span>
          </p>
        ) : (
          <button type="button" className="pa-boton" onClick={crearCodigo}>
            Crear un código
          </button>
        )}
      </section>

      <section className="pa-caja" aria-labelledby="pa-familia-cuido">
        <h2 id="pa-familia-cuido">Quiero cuidar a alguien</h2>
        <form className="pa-codigo-form" onSubmit={aceptar}>
          <label htmlFor="pa-codigo-campo">Escribí el código que te pasó</label>
          <div>
            <input
              id="pa-codigo-campo"
              value={formatoCodigo(escrito)}
              onChange={(evento) => setEscrito(normalizarCodigo(evento.target.value))}
              placeholder="ABC-234"
              autoComplete="off"
              autoCapitalize="characters"
              inputMode="text"
              maxLength={7}
            />
            <button type="submit" className="pa-boton" disabled={!codigoValido(escrito)}>
              Usar
            </button>
          </div>
        </form>
        <p className="pa-nota">Para recibir los avisos, activá Avisos al celular en la app de Android.</p>
      </section>

      {aviso ? (
        <p className="pa-aviso" role="status">
          {aviso}
        </p>
      ) : null}

      {vinculos && vinculos.length > 0 ? (
        <section className="pa-caja" aria-labelledby="pa-familia-lista">
          <h2 id="pa-familia-lista">Tus vínculos</h2>
          <ul className="pa-vinculos">
            {vinculos.map((vinculo) => (
              <li key={`${vinculo.rol}-${vinculo.otro_id}`}>
                <span>
                  <strong>{vinculo.nombre}</strong>
                  <span>{textoVinculo(vinculo)}</span>
                </span>
                <button type="button" className="pa-quitar" onClick={() => quitar(vinculo)}>
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}

function Ayuda() {
  return (
    <ul className="pa-menu">
      <FilaMenu to="/" icono={Question} titulo="¿Te pasó algo?" nota="En Inicio, qué hacer si tocaste un enlace o pasaste datos" />
      <FilaMenu to="/personas" icono={ShieldCheck} titulo="Cómo funciona SafeLink" nota="Los colores y qué revisa" />
      <FilaMenu to="/contacto" icono={Flag} titulo="Contanos un problema" nota="Si algo de la app no anda" />
      <FilaMenu to="/privacidad" icono={Database} titulo="Privacidad" nota="Qué guardamos y para qué" />
    </ul>
  )
}

const SECCIONES = {
  seguridad: 'Seguridad',
  avisos: 'Avisos al celular',
  familia: 'Cuidar a un familiar',
  reportes: 'Mis reportes',
  apariencia: 'Apariencia',
  datos: 'Tus datos y privacidad',
  version: 'Versión de la app',
  ayuda: 'Ayuda',
  cuenta: 'Cuenta',
}

export function PerfilSeccionApp() {
  const { seccion } = useParams()
  if (!SECCIONES[seccion]) return <Navigate to="/perfil" replace />

  const propia = { reportes: <MisReportes />, familia: <Familia />, ayuda: <Ayuda /> }[seccion]

  return (
    <div className="pa pa-sub">
      <Link className="pa-volver" to="/perfil">
        <CaretLeft weight="bold" aria-hidden="true" />
        Perfil
      </Link>
      {propia ? <h1 className="pa-sub-titulo">{SECCIONES[seccion]}</h1> : null}
      {propia ?? <PanelPerfil variante="app" seccion={seccion} />}
    </div>
  )
}

export default PerfilApp
