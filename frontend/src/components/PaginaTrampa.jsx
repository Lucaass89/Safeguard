import { useState } from 'react'
import { MARCA_TIENDA } from '../lib/paginaTrampa.js'

const PRODUCTO = 'Auriculares inalámbricos SoundPro'
const PRECIO = '$ 45.999'
const BILLETERA = 'Billetera Vitrina'

export function FormularioTrampa({ pagina, onEscribir, onEnviar, onCancelar }) {
  const [valores, setValores] = useState({})

  function cambiar(id, valor) {
    setValores((previos) => ({ ...previos, [id]: valor }))
    onEscribir()
  }

  function enviar(evento) {
    evento.preventDefault()
    const escrito = pagina.campos.map((campo) => valores[campo.id] ?? '').join('\n')
    setValores({})
    onEnviar(escrito)
  }

  return (
    <div className={`trampa trampa-${pagina.id}`}>
      <header className="trampa-barra">
        <span className="trampa-inicial" aria-hidden="true">
          {pagina.marca.charAt(0)}
        </span>
        <p className="trampa-marca">{pagina.marca}</p>
        {pagina.seccion !== pagina.marca && <p className="trampa-seccion">{pagina.seccion}</p>}
      </header>
      <main className="trampa-cuerpo">
        <form className="trampa-caja" autoComplete="off" onSubmit={enviar}>
          <h1>{pagina.titulo}</h1>
          <p>{pagina.texto}</p>
          {pagina.campos.map((campo) => (
            <label key={campo.id}>
              {campo.etiqueta}
              <input
                required
                type={campo.tipo}
                inputMode={campo.teclado}
                autoComplete={campo.tipo === 'password' ? 'new-password' : 'off'}
                autoCapitalize="none"
                spellCheck={false}
                value={valores[campo.id] ?? ''}
                onChange={(evento) => cambiar(campo.id, evento.target.value)}
              />
            </label>
          ))}
          <button type="submit" className="trampa-boton">
            {pagina.boton}
          </button>
          <button type="button" className="trampa-cancelar" onClick={onCancelar}>
            Cancelar
          </button>
        </form>
      </main>
      <footer className="trampa-pie">© {pagina.marca}</footer>
    </div>
  )
}

export function TiendaTrampa({ onPagar, onCancelar }) {
  const [pagando, setPagando] = useState(false)

  if (pagando) {
    return (
      <div className="pago">
        <header className="pago-barra">
          <p className="pago-marca">{BILLETERA}</p>
        </header>
        <main className="pago-cuerpo">
          <section className="pago-caja">
            <h1>Medio de pago</h1>
            <p>
              {PRODUCTO} · {PRECIO}
            </p>
            <label className="pago-opcion">
              <input type="radio" name="medio" checked onChange={() => {}} />
              <span>{BILLETERA}</span>
            </label>
            <button type="button" className="pago-boton" onClick={onPagar}>
              Continuar
            </button>
            <button type="button" className="trampa-cancelar" onClick={onCancelar}>
              Cancelar la compra
            </button>
          </section>
        </main>
      </div>
    )
  }

  return (
    <div className="tienda">
      <header className="tienda-barra">
        <p className="tienda-marca">{MARCA_TIENDA.toLowerCase()}</p>
        <p className="tienda-buscar" aria-hidden="true">
          Buscar productos, marcas y más…
        </p>
      </header>
      <main className="tienda-cuerpo">
        <article className="tienda-producto">
          <div className="tienda-foto" aria-hidden="true">
            <span />
            <span />
          </div>
          <div>
            <p className="tienda-estado">Nuevo · 3 disponibles</p>
            <h1>{PRODUCTO}</h1>
            <p className="tienda-precio">{PRECIO}</p>
            <p className="tienda-envio">Llega mañana a tu domicilio</p>
            <div className="tienda-acciones">
              <button type="button" className="tienda-boton" onClick={() => setPagando(true)}>
                Comprar ahora
              </button>
              <button type="button" className="pago-boton" onClick={onPagar}>
                Pagar con {BILLETERA}
              </button>
              <button type="button" className="trampa-cancelar" onClick={onCancelar}>
                Cancelar la compra
              </button>
            </div>
          </div>
        </article>
      </main>
    </div>
  )
}
