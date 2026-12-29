// Panel de un título en un paso del asistente: controles automáticos, datos para comparar y la decisión de quien revisa
// (los datos coinciden / hay un dato incorrecto). Con un control en falla el paso no se puede validar.
import { useState } from 'react'
import { analiticoDe, cursadoDe } from '../data/mockTitulos.js'
import { problemasDe } from '../data/asistente.js'
import { IconCheck, IconFile, IconX } from './Icons.jsx'

function TablaCursado({ row }) {
  return (
    <div className="table-wrap asis-tabla">
      <table className="grid grid-compacta">
        <thead>
          <tr>
            <th>Ciclo</th>
            <th>Año</th>
            <th>Curso</th>
            <th>Escuela</th>
          </tr>
        </thead>
        <tbody>
          {cursadoDe(row).map((c) => (
            <tr key={c.ciclo}>
              <td>{c.ciclo}</td>
              <td>{c.anio}</td>
              <td>{c.curso}</td>
              <td>{c.escuela}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function TablaNotas({ row }) {
  return (
    <div className="asis-notas">
      {analiticoDe(row).anios.map((an) => (
        <table key={an.titulo} className="asis-notas-anio">
          <caption>{an.titulo}</caption>
          <thead>
            <tr>
              <th>Asignatura</th>
              <th>Nota</th>
              <th>Condición</th>
              <th>Fecha</th>
            </tr>
          </thead>
          <tbody>
            {an.materias.map((m) => (
              <tr key={m.nombre} className={m.nota == null ? 'ko' : ''}>
                <td>{m.nombre}</td>
                <td>{m.nota ?? <span className="falta">Falta</span>}</td>
                <td>{m.condicion || '—'}</td>
                <td>{m.mes ? `${m.mes} ${m.anio}` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </div>
  )
}

function ListaAdjuntos({ row }) {
  if (row.documentos.length === 0) return null
  return (
    <ul className="asis-adjuntos">
      {row.documentos.map((d) => (
        <li key={d.nro}>
          <IconFile /> <b>{d.desc}</b> <span className="asig-cue">{d.archivo}</span>
        </li>
      ))}
    </ul>
  )
}

const DATOS = { cursado: TablaCursado, calificaciones: TablaNotas, documentacion: ListaAdjuntos }

export default function AsistentePanel({ row, paso, items, validado, motivo, onValidar, onApartar, onReincorporar, onVerAnalitico }) {
  const problemas = problemasDe(items)
  const [obs, setObs] = useState(null) // null: sin abrir
  const Datos = DATOS[paso.key]

  return (
    <section className="card asis-panel" aria-label={`Título ${row.tituloSerie}-${row.tituloNumero}`}>
      <div className="card-head">
        <div>
          <h2 className="card-title">{row.tituloAluApeNom}</h2>
          <p className="card-sub">
            Título {row.tituloSerie}-{row.tituloNumero} · DNI {row.tituloAluDoc} · {row.escuelaNombreCorto} (CUE {row.escuelaCue}-{row.escuelaAnexo})
          </p>
        </div>
        <button type="button" className="btn-pill nowrap" onClick={onVerAnalitico}>
          <IconFile /> Ver analítico
        </button>
      </div>

      <p className="asis-comparar">
        Compará estos datos con <b>{paso.comparar}</b>.
      </p>

      <ul className="chq-items asis-items">
        {items.map((it) => (
          <li key={it.label} className={!it.ok ? 'ko' : it.aviso ? 'av' : 'ok'}>
            <span className="chq-icono" role="img" aria-label={!it.ok ? 'Con problemas' : it.aviso ? 'Atención' : 'Correcto'}>
              {!it.ok ? <IconX /> : it.aviso ? '!' : <IconCheck />}
            </span>
            <span className="chq-label">{it.label}</span>
            <span className="chq-valor">{it.valor || <span className="falta">Sin informar</span>}</span>
            {it.msg && <span className="chq-msg">{it.msg}</span>}
          </li>
        ))}
      </ul>

      {Datos && <Datos row={row} />}

      {motivo ? (
        <div className="asis-decision asis-apartado">
          <span>
            <b>Apartado:</b> {motivo}
          </span>
          <button type="button" className="btn-pill" onClick={onReincorporar}>
            Reincorporar
          </button>
        </div>
      ) : obs !== null ? (
        <form
          className="asis-obs"
          onSubmit={(e) => {
            e.preventDefault()
            if (obs.trim()) onApartar(obs.trim())
          }}
        >
          <label className="field">
            Qué hay que corregir
            <textarea className="campo asis-texto" autoFocus maxLength={300} value={obs} onChange={(e) => setObs(e.target.value)} />
          </label>
          <div className="asis-botones">
            <button type="button" className="btn-pill" onClick={() => setObs(null)}>
              Cancelar
            </button>
            <button type="submit" className="btn-pill btn-danger" disabled={!obs.trim()}>
              Apartar título
            </button>
          </div>
        </form>
      ) : (
        <div className="asis-decision">
          <span className={problemas.length ? 'falta' : ''}>
            {problemas.length
              ? 'Este título no puede avanzar hasta corregir los datos marcados. Apartalo para seguir con el resto.'
              : validado
                ? 'Paso validado.'
                : ''}
          </span>
          <div className="asis-botones">
            <button type="button" className="btn-pill" onClick={() => setObs(problemas.map((p) => p.msg).join('. '))}>
              <IconX /> {problemas.length ? 'Apartar título' : 'Hay un dato incorrecto'}
            </button>
            {!validado && (
              <button type="button" className="btn-pill btn-primary" disabled={problemas.length > 0} onClick={onValidar}>
                <IconCheck /> Los datos coinciden
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
