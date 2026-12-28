// Revisión previa al envío a Nación: muestra el PDF (título y analítico) y, debajo, las acciones Enviar y Rechazar.
// Se abre desde los títulos Verificados y Listos para enviar. Con datos incompletos se puede ver y rechazar, no enviar.
import { useEffect, useState } from 'react'
import { chequearTitulo } from '../data/mockTitulos.js'
import { vistaPreviaPdf } from '../data/documentosPdf.js'
import Modal from './Modal.jsx'
import { IconSend, IconX } from './Icons.jsx'

export default function EnviarNacion({ row, onClose, onEnviar, onRechazar }) {
  const [url, setUrl] = useState('')
  const [error, setError] = useState(false)
  const { problemas } = chequearTitulo(row)

  useEffect(() => {
    let vigente = true
    let creada = ''
    vistaPreviaPdf(row)
      .then((blob) => {
        if (!vigente) return
        creada = URL.createObjectURL(blob)
        setUrl(creada)
      })
      .catch((e) => {
        console.error(e)
        if (vigente) setError(true)
      })
    return () => {
      vigente = false
      if (creada) URL.revokeObjectURL(creada)
    }
  }, [row])

  return (
    <Modal
      title={`Enviar a Nación · Título ${row.tituloSerie}-${row.tituloNumero}`}
      onClose={onClose}
      visor
      footer={
        <>
          <span className="modal-foot-nota">
            {problemas.length > 0 ? 'No se puede enviar hasta corregir los datos indicados.' : 'Al enviar, el título queda legalizado y se descargan el título y el analítico.'}
          </span>
          <button type="button" className="btn-pill btn-primary" disabled={!url || problemas.length > 0} onClick={() => onEnviar(row)}>
            <IconSend /> Enviar
          </button>
          <button type="button" className="btn-pill btn-danger" onClick={() => onRechazar(row)}>
            <IconX /> Rechazar
          </button>
        </>
      }
    >
      <p className="hist-resumen">
        <b>{row.tituloAluApeNom}</b> · DNI {row.tituloAluDoc} · {row.escuelaNombreCorto} (CUE {row.escuelaCue}-{row.escuelaAnexo})
      </p>
      {problemas.length > 0 && (
        <div className="chequeo chequeo-ko visor-problemas" role="status">
          <b>
            {problemas.length} {problemas.length === 1 ? 'dato con problemas' : 'datos con problemas'}
          </b>
          <ul>
            {problemas.map((p) => (
              <li key={p.label}>{p.msg}</li>
            ))}
          </ul>
        </div>
      )}
      {error ? (
        <p className="form-error">No se pudo generar el PDF. Cerrá esta ventana y volvé a intentar.</p>
      ) : url ? (
        <iframe className="visor-pdf" src={`${url}#navpanes=0`} title={`PDF del título ${row.tituloSerie}-${row.tituloNumero}`} />
      ) : (
        <p className="visor-pdf visor-carga">Generando el PDF…</p>
      )}
    </Modal>
  )
}
