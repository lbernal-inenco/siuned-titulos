// Historial de firmas del título (mock de HWWTitulosHistorial) como línea de tiempo vertical:
// nodo sobre la línea, paso en mayúsculas, fecha y hora en una etiqueta, firmante en cursiva y detalle.
import { historialDe } from '../data/mockTitulos.js'

const TONO = { CREADO: 'gray', FIRMADO: 'amber', VERIFICADO: 'green', LISTO_ENVIAR: 'cyan', APROBADO: 'blue', RECHAZADO: 'red', ANULADO: 'gray' }
const ROTULO = { CREADO: 'Creado', FIRMADO: 'Firmado', VERIFICADO: 'Verificado', LISTO_ENVIAR: 'Listo para enviar', APROBADO: 'Legalizado', RECHAZADO: 'Rechazado', ANULADO: 'Anulado' }

const fmt = (d) =>
  `${d.toLocaleDateString('es-AR', { day: '2-digit', month: 'long', year: 'numeric' })} · ${d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })} h`

export default function HistorialTitulo({ row }) {
  // Más reciente arriba, como el orden de la línea de tiempo de referencia
  const pasos = [...historialDe(row)].reverse()
  return (
    <>
      <p className="hist-resumen">
        <b>{row.tituloAluApeNom}</b> · DNI {row.tituloAluDoc} · {row.escuelaNombreCorto} (CUE {row.escuelaCue}-{row.escuelaAnexo})
      </p>
      <ol className="hist">
        {pasos.map((h, i) => (
          <li key={i} className={`hist-item hist-${TONO[h.paso]} ${i === 0 ? 'hist-actual' : ''}`}>
            <span className="hist-nodo" aria-hidden="true" />
            <h3 className="hist-paso">
              {ROTULO[h.paso]}
              {i === 0 && <span className="hist-tag">Estado actual</span>}
            </h3>
            <span className="hist-fecha">{fmt(h.fecha)}</span>
            <p className="hist-quien">
              {h.operador} — {h.cargo}
              {h.incompleto && <span className="badge badge-amber hist-aviso">Firmante incompleto</span>}
            </p>
            <p className="hist-detalle">{h.detalle}</p>
          </li>
        ))}
      </ol>
    </>
  )
}
