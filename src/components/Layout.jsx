// Header con el estilo de "Auditoría de Preinscripciones" (preinscripcion-auditoria.neuquen.edu.ar):
// barra institucional con logos + barra verde con el título de la pantalla y el usuario. Sin footer.
import { IconLogout } from './Icons.jsx'

export default function Layout({ title, user, onSalir, children }) {
  return (
    <>
      <header className="app-header">
        <div className="bar-primary">
          <div className="container bar-primary-inner">
            <img src={`${import.meta.env.BASE_URL}brand/siuned.svg`} alt="SIUnEd — Sistema Integral de Unidades Educativas" className="logo-siuned" />
            <div className="logos-right">
              <img src={`${import.meta.env.BASE_URL}brand/provincia-neuquen.svg`} alt="Provincia del Neuquén" className="logo" />
              <img src={`${import.meta.env.BASE_URL}brand/gobierno-neuquen.svg`} alt="Gobierno de la Provincia del Neuquén" className="logo" />
            </div>
          </div>
        </div>
        <div className="bar-secondary">
          <div className="container bar-secondary-inner">
            <h1>
              {title}
              <span className="proto-banner">Prototipo · datos de ejemplo</span>
            </h1>
            {user && <div className="user-box">
              <span className="user-name">
                {user.nombre} · {user.rol}
              </span>
              <button type="button" className="btn-logout" onClick={onSalir}>
                <IconLogout />
                Salir
              </button>
            </div>}
          </div>
        </div>
      </header>
      <main className="container main">{children}</main>
    </>
  )
}
