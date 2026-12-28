// Chequeo previo al envío a Nación: los datos que arma PTituloToJson para el JSON, más las validaciones
// explícitas de SIUnEd (PTituloToJson y HAprobarTitulo). Ver chequearTitulo() en mockTitulos.js.
import { useState } from 'react'
import { chequearTitulo, ORIGEN_SIUNED } from '../data/mockTitulos.js'
import Modal from './Modal.jsx'
import { IconCheck, IconX } from './Icons.jsx'

export default function ChequeoTitulo({ row, onClose }) {
  const res = chequearTitulo(row)
  const [soloProblemas, setSoloProblemas] = useState(res.problemas.length > 0)
  const n = res.problemas.length

  return (
    <Modal title={`Chequeo para Nación · Título ${row.tituloSerie}-${row.tituloNumero}`} onClose={onClose} wide>
      <p className="hist-resumen">
        <b>{row.tituloAluApeNom}</b> · DNI {row.tituloAluDoc} · {row.escuelaNombreCorto} (CUE {row.escuelaCue}-{row.escuelaAnexo})
      </p>

      <div className={`chequeo ${n ? 'chequeo-ko' : 'chequeo-ok'}`} role="status">
        {n === 0 ? (
          <b>El título tiene todos los datos que se envían a Nación: cumple las condiciones para “Listo para enviar”.</b>
        ) : (
          <>
            <b>
              {n} {n === 1 ? 'dato con problemas' : 'datos con problemas'}
            </b>
            {res.bloqueantes > 0 && (
              <>
                {' '}
                · {res.bloqueantes} {res.bloqueantes === 1 ? 'impide' : 'impiden'} aprobar el título en SIUnEd
              </>
            )}
            {n - res.bloqueantes > 0 && (
              <>
                {' '}
                · {n - res.bloqueantes} {n - res.bloqueantes === 1 ? 'viaja vacío' : 'viajan vacíos'} en el JSON
              </>
            )}
          </>
        )}
      </div>

      <div className="chq-barra">
        <span className="chq-leyenda">
          <span className="chq-origen chq-origen-siuned">Validación de SIUnEd</span> la controla SIUnEd y bloquea la aprobación ·{' '}
          <span className="chq-origen">Dato del JSON</span> SIUnEd no lo valida; si falta, viaja vacío a Nación
        </span>
        {n > 0 && (
          <label className="chq-filtro">
            <input type="checkbox" checked={soloProblemas} onChange={(e) => setSoloProblemas(e.target.checked)} /> Ver solo los problemas
          </label>
        )}
      </div>

      <div className="chq-secciones">
        {res.secciones.map((sec) => {
          const items = soloProblemas ? sec.items.filter((i) => !i.ok) : sec.items
          const malos = sec.items.filter((i) => !i.ok).length
          if (!items.length) return null
          return (
            <section key={sec.titulo} className="chq-seccion">
              <header className="chq-head">
                <h3>{sec.titulo}</h3>
                <span className="chq-fuente">{sec.fuente}</span>
                <span className={`badge ${malos ? 'badge-red' : 'badge-green'}`}>{malos ? `${malos} con problemas` : 'Completo'}</span>
              </header>
              <ul className="chq-items">
                {items.map((it) => (
                  <li key={it.label} className={it.ok ? 'ok' : 'ko'}>
                    <span className="chq-icono" aria-label={it.ok ? 'Correcto' : 'Con problemas'}>
                      {it.ok ? <IconCheck /> : <IconX />}
                    </span>
                    <span className="chq-label">{it.label}</span>
                    <span className="chq-valor">{it.valor || <span className="falta">Sin informar</span>}</span>
                    {!it.ok && (
                      <span className="chq-msg">
                        {it.msg}
                        <span className={`chq-origen ${it.origen.startsWith(ORIGEN_SIUNED) ? 'chq-origen-siuned' : ''}`}>{it.origen}</span>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </Modal>
  )
}
