// Asignación de escuelas a los usuarios (solo administrador). Cada usuario ve únicamente los títulos de sus escuelas.
import { useState } from 'react'
import Modal from '../components/Modal.jsx'
import { IconArrowLeft } from '../components/Icons.jsx'
import { ESCUELAS_ASIGNABLES, USUARIOS, asignacionDe, esAdmin, titulosVisibles } from '../data/usuarios.js'

function AsignarEscuelas({ usuario, asignacion, onClose, onGuardar }) {
  const [todas, setTodas] = useState(asignacion.todas)
  const [escuelas, setEscuelas] = useState(() => new Set(asignacion.escuelas))
  const [busca, setBusca] = useState('')
  const q = busca.trim().toUpperCase()
  const lista = ESCUELAS_ASIGNABLES.filter((e) => !q || e.nombre.includes(q) || e.clave.startsWith(q))

  const toggle = (clave) =>
    setEscuelas((prev) => {
      const next = new Set(prev)
      if (!next.delete(clave)) next.add(clave)
      return next
    })

  return (
    <Modal
      title={`Asignar escuelas · ${usuario.nombre}`}
      onClose={onClose}
      footer={
        <>
          <span className="modal-foot-nota">
            {todas ? 'Verá todas las escuelas' : escuelas.size === 0 ? 'Sin escuelas: no verá ningún título' : `Escuelas seleccionadas: ${escuelas.size}`}
          </span>
          <button type="button" className="btn-pill" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="btn-pill btn-primary" onClick={() => onGuardar({ todas, escuelas: todas ? [] : [...escuelas].sort() })}>
            Guardar
          </button>
        </>
      }
    >
      <label className="asig-item asig-todas">
        <input type="checkbox" checked={todas} onChange={(e) => setTodas(e.target.checked)} />
        <b>Todas las escuelas</b>
      </label>
      <label className="field">
        Buscar escuela (nombre o CUE)
        <input className="campo" value={busca} disabled={todas} onChange={(e) => setBusca(e.target.value)} />
      </label>
      <div className="asig-lista">
        {lista.length === 0 && <p className="muted-note">No hay escuelas que coincidan.</p>}
        {lista.map((e) => (
          <label key={e.clave} className="asig-item">
            <input type="checkbox" disabled={todas} checked={todas || escuelas.has(e.clave)} onChange={() => toggle(e.clave)} />
            <span>{e.nombre}</span>
            <span className="asig-cue">CUE {e.clave}</span>
          </label>
        ))}
      </div>
    </Modal>
  )
}

export default function UsuariosEscuelas({ data, asignaciones, onAsignar }) {
  const [editando, setEditando] = useState(null)
  const nombreDe = (clave) => ESCUELAS_ASIGNABLES.find((e) => e.clave === clave)?.nombre || clave

  return (
    <>
      <section className="card">
        <div className="card-head">
          <div>
            <h2 className="card-title">Usuarios y escuelas</h2>
            <p className="card-sub">Cada usuario ve solo los títulos y las estadísticas de las escuelas que tiene asignadas.</p>
          </div>
          <a className="btn-pill" href="#/">
            <IconArrowLeft /> Volver a Títulos
          </a>
        </div>
      </section>

      <div className="table-wrap">
        <table className="grid">
          <thead>
            <tr>
              <th>Usuario</th>
              <th>Rol</th>
              <th>Escuelas asignadas</th>
              <th className="num">Títulos visibles</th>
              <th style={{ textAlign: 'right' }}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {USUARIOS.map((u) => {
              const a = asignacionDe(asignaciones, u)
              return (
                <tr key={u.cod}>
                  <td className="nowrap">
                    <b>{u.nombre}</b>
                    <div className="muted">{u.cod}</div>
                  </td>
                  <td>
                    <span className="badge badge-gray">{u.rol}</span>
                  </td>
                  <td>
                    <div className="asig-chips">
                      {a.todas && <span className="badge badge-blue">Todas las escuelas</span>}
                      {!a.todas && a.escuelas.length === 0 && <span className="badge badge-amber">Sin escuelas asignadas</span>}
                      {a.escuelas.map((c) => (
                        <span key={c} className="chip" title={`CUE ${c}`}>
                          {nombreDe(c)}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="num">{titulosVisibles(data, a).length}</td>
                  <td style={{ textAlign: 'right' }}>
                    {!esAdmin(u) && (
                      <button type="button" className="btn-pill" onClick={() => setEditando(u)}>
                        Asignar escuelas
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {editando && (
        <AsignarEscuelas
          usuario={editando}
          asignacion={asignacionDe(asignaciones, editando)}
          onClose={() => setEditando(null)}
          onGuardar={(a) => {
            onAsignar(editando.cod, a)
            setEditando(null)
          }}
        />
      )}
    </>
  )
}
