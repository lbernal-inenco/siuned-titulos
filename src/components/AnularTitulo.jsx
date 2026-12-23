// Mock de HAnularTitulo → PAnularTitulo. Replica su flujo: buscar el título por serie y número, mostrar el alumno
// y la serie del analítico, verificar el DNI del alumno, cargar la observación y anular.
// Diferencia propuesta: el título pasa al estado nuevo ANULADO. Hoy PAnularTitulo lo deja en RECHAZADO con
// TituloAnaliticoCod = '10', y por eso los anulados no se distinguen de los rechazados.
// El envío a Nación (DELETE del analítico) se simula.
import { useState } from 'react'
import { D_TituloStep } from '../data/mockTitulos.js'
import Modal from './Modal.jsx'
import { IconBan } from './Icons.jsx'

function Campo({ label, children, span = 1 }) {
  return (
    <label className={`field ${span > 1 ? `span-${span}` : ''}`}>
      {label}
      {children}
    </label>
  )
}

export default function AnularTitulo({ data, row: inicial, onClose, onAnular }) {
  const [serie, setSerie] = useState(inicial ? String(inicial.tituloSerie) : '')
  const [numero, setNumero] = useState(inicial ? String(inicial.tituloNumero) : '')
  const [row, setRow] = useState(inicial || null)
  const [dni, setDni] = useState('')
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState('')

  const buscar = () => {
    setError('')
    setDni('')
    const t = data.find((x) => x.tituloSerie === Number(serie) && x.tituloNumero === Number(numero))
    setRow(t || null)
    if (!t) setError('No existe el titulo')
  }

  // PAnularTitulo solo procesa títulos en estado APROBADO (legalizados)
  const legalizado = row && row.tituloStep === D_TituloStep.APROBADO
  const dniOk = row && dni !== '' && Number(dni) === row.tituloAluDoc

  const anular = () => {
    if (!legalizado) return setError('Solo se pueden anular títulos legalizados')
    if (!dniOk) return setError('El DNI no coincide con el Titulo')
    if (!motivo.trim()) return setError('Debe informar la observación de la anulación')
    if (!window.confirm('¿Seguro que desea anular el título?')) return
    onAnular(row, motivo.trim())
  }

  return (
    <Modal
      title="Anular título"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn-pill" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="btn-pill btn-danger" disabled={!legalizado || !dniOk || !motivo.trim()} onClick={anular}>
            <IconBan /> Anular
          </button>
        </>
      }
    >
      <div className="filters filters-4">
        <Campo label="Serie">
          <input className="campo" inputMode="numeric" value={serie} readOnly={!!inicial} onChange={(e) => setSerie(e.target.value.replace(/\D/g, ''))} />
        </Campo>
        <Campo label="Número">
          <input className="campo" inputMode="numeric" value={numero} readOnly={!!inicial} onChange={(e) => setNumero(e.target.value.replace(/\D/g, ''))} />
        </Campo>
        {!inicial && (
          <div className="field" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn-pill" style={{ height: 34 }} disabled={!serie || !numero} onClick={buscar}>
              Buscar
            </button>
          </div>
        )}
      </div>

      {row && (
        <>
          <dl className="datos" style={{ marginTop: 16 }}>
            <dt>Alumno</dt>
            <dd>{row.tituloAluApeNom}</dd>
            <dt>Escuela</dt>
            <dd>
              {row.escuelaNombreCorto} (CUE {row.escuelaCue}-{row.escuelaAnexo})
            </dd>
            <dt>N.º serie analítico</dt>
            <dd>{row.tituloAnaliticoSerie || '—'}</dd>
          </dl>
          {!legalizado ? (
            <p className="form-error">Solo se pueden anular títulos legalizados. Este título no está en ese estado.</p>
          ) : (
            <div className="filters filters-4" style={{ marginTop: 12 }}>
              <Campo label="DNI del alumno (verificación)">
                <input className="campo" inputMode="numeric" maxLength={8} value={dni} onChange={(e) => setDni(e.target.value.replace(/\D/g, ''))} />
              </Campo>
              <div className="field" style={{ justifyContent: 'flex-end', paddingBottom: 8 }}>
                {dni.length >= 7 && (dniOk ? <span className="badge badge-green">DNI correcto</span> : <span className="badge badge-red">El DNI no coincide</span>)}
              </div>
              <Campo label="Observación (motivo de la anulación)" span={4}>
                <input className="campo" maxLength={100} value={motivo} onChange={(e) => setMotivo(e.target.value)} />
              </Campo>
            </div>
          )}
        </>
      )}
      {error && <p className="form-error">{error}</p>}
    </Modal>
  )
}
