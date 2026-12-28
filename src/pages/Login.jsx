// Ingreso simulado (ver src/data/usuarios.js): define qué escuelas se ven y con qué nombre se registran los pasos.
import { useState } from 'react'
import { CLAVE_DEMO, USUARIOS, autenticar } from '../data/usuarios.js'

export default function Login({ onIngresar }) {
  const [cod, setCod] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState('')

  const ingresar = (e) => {
    e.preventDefault()
    const u = autenticar(cod, clave)
    if (u) onIngresar(u)
    else setError('Usuario o contraseña incorrectos')
  }

  return (
    <div className="login">
      <form className="card login-form" onSubmit={ingresar}>
        <h2 className="card-title">Ingresar</h2>
        <label className="field">
          Usuario
          <input className="campo" autoFocus autoComplete="username" value={cod} onChange={(e) => setCod(e.target.value)} />
        </label>
        <label className="field">
          Contraseña
          <input className="campo" type="password" autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn-pill btn-primary login-btn" disabled={!cod.trim() || !clave}>
          Ingresar
        </button>
      </form>

      <section className="card">
        <h2 className="card-title">Usuarios de demostración</h2>
        <p className="card-sub">
          Ingreso simulado, sin seguridad real. La contraseña de todos es <b>{CLAVE_DEMO}</b>. Elegí uno para completar el formulario.
        </p>
        <ul className="login-usuarios">
          {USUARIOS.map((u) => (
            <li key={u.cod}>
              <button
                type="button"
                onClick={() => {
                  setCod(u.cod)
                  setClave(CLAVE_DEMO)
                  setError('')
                }}
              >
                <b>{u.cod}</b>
                <span>{u.nombre}</span>
                <span className="badge badge-gray">{u.rol}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
