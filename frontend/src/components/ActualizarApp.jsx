import { useState } from 'react'
import { hayQueDesinstalar, nombreDescarga } from '../lib/actualizarApp.js'
import { versionApp } from '../lib/esAppNativa.js'
import AvisoALaVista from './AvisoALaVista.jsx'
import './ActualizarApp.css'

export function BotonActualizar({ ultima, className = '', nueva = false }) {
  const [bajando, setBajando] = useState(false)
  const desinstalar = hayQueDesinstalar(versionApp(), ultima)

  return (
    <span className={`actualizar ${className}`.trim()}>
      <a
        className="actualizar-boton"
        href={ultima.archivo}
        download={nombreDescarga(ultima)}
        onClick={() => setBajando(true)}
      >
        {bajando ? 'Bajando…' : nueva ? 'Bajar la app de Android' : 'Actualizar'}
      </a>
      {bajando ? (
        <AvisoALaVista como="span" className="actualizar-nota">
          {nueva
            ? 'Cuando termine, tocá la notificación de la descarga y elegí Instalar. Después podés usar la app nueva y borrar el acceso directo viejo.'
            : desinstalar
            ? 'Cuando termine: primero desinstalá SafeGuard (mantené apretado el ícono › Desinstalar) y después tocá la notificación de Android y elegí Instalar.'
            : 'Cuando termine, tocá la notificación de Android y elegí Instalar.'}
        </AvisoALaVista>
      ) : !nueva && desinstalar ? (
        <span className="actualizar-nota">
          Esta vez cambia la firma de la app: hay que desinstalar la versión que tenés antes de instalar la nueva, y
          después volver a ingresar.
        </span>
      ) : null}
    </span>
  )
}
