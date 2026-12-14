import './Celular.css'

function Celular({ className = '', hora = '9:41', chico = false, children }) {
  const clases = ['cel', chico ? 'cel-chico' : '', className].filter(Boolean).join(' ')
  return (
    <div className={clases} aria-hidden="true">
      <div className="cel-pantalla">
        <div className="cel-estado">
          <span>{hora}</span>
          <span className="cel-isla" />
          <span className="cel-iconos">
            <span className="cel-senal">
              <i />
              <i />
              <i />
              <i />
            </span>
            <span className="cel-bateria" />
          </span>
        </div>
        {children}
      </div>
    </div>
  )
}

export default Celular
