// Mock de HTTitulo (TrnMode.Update), que embebe la Transaction TTitulo. Replica su form web y sus reglas:
//   - noaccept: TituloSerie, TituloNumero, EscuelaCue, EscuelaAnexo, TituloAluID (solo lectura)
//   - EscuelaNombreCorto se infiere de la escuela (solo lectura)
//   - Editables: TituloAluApeNom, TituloAluDoc y la grilla de Documentación (Nro, Descripción, Archivo, quitar)
//   - PlanCod y el botón 'Actualiza Plan' están ocultos en el Event Start (Visible = 0): no se muestran
//   - TituloRechazo: ReadOnly
//   - error('Debe informar Descripcion') if null(TituloDocDesc)
//   - Líneas marcadas para eliminar: fondo rojo, cursiva y tachado (reglas TituloDocNro/TituloDocDesc If Delete)
//   - Event Start: PIsAuthorizedC(&Pgmname, &Mode) → HNotAuthorized si no está autorizado (el prototipo asume que sí)
//   - Al confirmar: PsincronizarTitulo (on aftercomplete), Plogger y PmantenerAdjuntoTitulos (After Trn), simulados
import { useState } from 'react'
import Modal from './Modal.jsx'
import { IconFile } from './Icons.jsx'

function Campo({ label, children, span = 1 }) {
  return (
    <label className={`field ${span > 1 ? `span-${span}` : ''}`}>
      {label}
      {children}
    </label>
  )
}

const SoloLectura = ({ value }) => <div className="campo campo-ro">{value === '' || value == null ? '—' : value}</div>

export default function EditarTitulo({ row, onClose, onGuardar }) {
  const [apeNom, setApeNom] = useState(row.tituloAluApeNom)
  const [doc, setDoc] = useState(String(row.tituloAluDoc))
  const [docs, setDocs] = useState(() => (row.documentos || []).map((d) => ({ ...d, quitar: false, nuevo: false })))
  const [errores, setErrores] = useState([])

  const setDocCampo = (idx, k, v) => setDocs((ds) => ds.map((d, i) => (i === idx ? { ...d, [k]: v } : d)))
  const agregar = () =>
    setDocs((ds) => [...ds, { nro: Math.max(0, ...ds.map((d) => Number(d.nro) || 0)) + 1, desc: '', archivo: '', quitar: false, nuevo: true }])

  const confirmar = () => {
    const errs = []
    const vigentes = docs.filter((d) => !d.quitar)
    vigentes.forEach((d) => {
      if (!d.desc.trim()) errs.push(`Documento ${d.nro || '(sin número)'}: Debe informar Descripcion`)
    })
    const nros = vigentes.map((d) => Number(d.nro))
    // Clave primaria del segundo nivel (TituloSerie, TituloNumero, TituloDocNro): GeneXus rechaza duplicados
    if (new Set(nros).size !== nros.length) errs.push('Hay números de documento repetidos')
    setErrores(errs)
    if (errs.length) return
    onGuardar({
      tituloAluApeNom: apeNom.trim().toUpperCase(),
      tituloAluDoc: Number(doc),
      documentos: vigentes.map(({ nro, desc, archivo }) => ({ nro: Number(nro), desc: desc.trim(), archivo })),
      tituloDocumento: vigentes.length,
    })
  }

  const cambios =
    apeNom !== row.tituloAluApeNom || doc !== String(row.tituloAluDoc) || docs.some((d) => d.quitar || d.nuevo) ||
    docs.some((d, i) => !d.nuevo && (row.documentos[i]?.desc !== d.desc || row.documentos[i]?.nro !== Number(d.nro)))

  return (
    <Modal
      title="Modificar Título"
      onClose={onClose}
      wide
      footer={
        <>
          <span className="modal-foot-nota">Acceso validado con PIsAuthorizedC (simulado: autorizado)</span>
          <button type="button" className="btn-pill" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="btn-pill btn-primary" onClick={confirmar} disabled={!cambios}>
            Confirmar
          </button>
        </>
      }
    >
      {/* WCViewTabs: HViewEscuelaTabs(&EscuelaCue, &EscuelaAnexo) */}
      <div className="trn-escuela">
        <b>{row.escuelaNombreCorto}</b> · CUE {row.escuelaCue} · Anexo {row.escuelaAnexo}
      </div>

      {errores.length > 0 && (
        <ul className="trn-errores" role="alert">
          {errores.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      <h3 className="trn-seccion">Información del título</h3>
      <div className="filters trn-grid">
        <Campo label="Serie">
          <SoloLectura value={row.tituloSerie} />
        </Campo>
        <Campo label="Número de título">
          <SoloLectura value={row.tituloNumero} />
        </Campo>
        <Campo label="CUE">
          <SoloLectura value={row.escuelaCue} />
        </Campo>
        <Campo label="Anexo">
          <SoloLectura value={row.escuelaAnexo} />
        </Campo>
        <Campo label="Escuela" span={4}>
          <SoloLectura value={row.escuelaNombreCorto} />
        </Campo>
        <Campo label="ID alumno">
          <SoloLectura value={row.tituloAluID} />
        </Campo>
        <Campo label="Apellido y nombre del alumno" span={5}>
          <input className="campo" maxLength={60} value={apeNom} onChange={(e) => setApeNom(e.target.value.toUpperCase())} />
        </Campo>
        <Campo label="Documento" span={2}>
          <input className="campo" inputMode="numeric" maxLength={8} value={doc} onChange={(e) => setDoc(e.target.value.replace(/\D/g, ''))} />
        </Campo>
        <Campo label="Motivo de rechazo" span={8}>
          <SoloLectura value={row.tituloRechazo} />
        </Campo>
      </div>

      <h3 className="trn-seccion">Documentación</h3>
      <div className="table-wrap">
        <table className="grid grid-compacta">
          <thead>
            <tr>
              <th title="Quitar la línea al confirmar">Quitar</th>
              <th className="num">N.º</th>
              <th>Descripción</th>
              <th>Archivo</th>
            </tr>
          </thead>
          <tbody>
            {docs.length === 0 && (
              <tr>
                <td colSpan={4} className="empty">
                  Sin documentación adjunta.
                </td>
              </tr>
            )}
            {docs.map((d, i) => (
              <tr key={i} className={d.quitar ? 'fila-quitar' : ''}>
                <td>
                  <input type="checkbox" checked={d.quitar} onChange={(e) => setDocCampo(i, 'quitar', e.target.checked)} aria-label={`Quitar documento ${d.nro}`} />
                </td>
                <td className="num" style={{ width: 80 }}>
                  <input className="campo campo-sm num" inputMode="numeric" value={d.nro} disabled={d.quitar} onChange={(e) => setDocCampo(i, 'nro', e.target.value.replace(/\D/g, ''))} />
                </td>
                <td>
                  <input className="campo campo-sm" maxLength={60} value={d.desc} disabled={d.quitar} onChange={(e) => setDocCampo(i, 'desc', e.target.value)} />
                </td>
                <td>
                  {d.archivo && !d.nuevo ? (
                    <a href="#" onClick={(e) => e.preventDefault()} className="doc-link">
                      <IconFile /> {d.archivo}
                    </a>
                  ) : (
                    <input type="file" className="campo-file" disabled={d.quitar} onChange={(e) => setDocCampo(i, 'archivo', e.target.files?.[0]?.name || '')} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="filters-foot" style={{ justifyContent: 'flex-start' }}>
        <button type="button" className="btn-pill" onClick={agregar}>
          + Agregar documento
        </button>
      </div>
    </Modal>
  )
}
