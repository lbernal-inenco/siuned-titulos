// Popup "Ver más" de la grilla de HWWTitulos: reúne en un solo lugar los datos del título que antes
// ocupaban las columnas "Último movimiento" y "Título", más la identificación, el estado y los actores.
import Modal from './Modal.jsx'

const fmtFecha = (d) => (d ? d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—')
const fmtFechaHora = (d) =>
  d ? `${fmtFecha(d)} · ${d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })} h` : '—'
const conFecha = (quien, fecha) => (quien ? `${quien}${fecha ? ` (${fmtFechaHora(fecha)})` : ''}` : '—')

// ld: resultado de cargarFila (estado visible, tono y link del analítico); proceso: descripción de PgetProcesoDesc
export default function DetalleTitulo({ row: r, ld, proceso, onClose }) {
  return (
    <Modal title={`Título ${r.tituloSerie}-${r.tituloNumero}`} onClose={onClose} wide>
      <p className="hist-resumen">
        <b>{r.tituloAluApeNom}</b> · DNI {r.tituloAluDoc} · {r.escuelaNombreCorto} (CUE {r.escuelaCue}-{r.escuelaAnexo})
      </p>

      <h3 className="trn-seccion">Identificación</h3>
      <dl className="datos">
        <dt>Serie / N.º</dt>
        <dd>
          {r.tituloSerie} / {r.tituloNumero}
        </dd>
        <dt>ID alumno</dt>
        <dd>{r.tituloAluID}</dd>
        <dt>Plan</dt>
        <dd>{r.planCod || '—'}</dd>
        <dt>Fecha envío</dt>
        <dd>{fmtFecha(r.tituloFechaPrim)}</dd>
        <dt>Director</dt>
        <dd>{r.tituloDirector || '—'}</dd>
        <dt>Adjuntos</dt>
        <dd>{r.tituloDocumento || 'Sin adjuntos'}</dd>
      </dl>

      <h3 className="trn-seccion">Estado</h3>
      <dl className="datos">
        <dt>Estado</dt>
        <dd>
          <span className={`badge badge-${ld.tono}`}>{ld.estado}</span>
        </dd>
        <dt>Proceso</dt>
        <dd>{proceso || '—'}</dd>
        {r.tituloRechazo && (
          <>
            <dt>Motivo rechazo</dt>
            <dd>{r.tituloRechazo}</dd>
          </>
        )}
        <dt>Verificado por</dt>
        <dd>{conFecha(r.verificadoPor, r.verificadoFecha)}</dd>
        {r.listoPor && (
          <>
            <dt>Listo para enviar</dt>
            <dd>{conFecha(r.listoPor, r.listoFecha)}</dd>
          </>
        )}
        <dt>Legalizado por</dt>
        <dd>{conFecha(r.aprobadoPor, r.aprobadoFecha)}</dd>
        {r.rechazadoPor && (
          <>
            <dt>Rechazado por</dt>
            <dd>{conFecha(r.rechazadoPor, r.rechazadoFecha)}</dd>
          </>
        )}
        {r.anuladoPor && (
          <>
            <dt>Anulado por</dt>
            <dd>{conFecha(r.anuladoPor, r.anuladoFecha)}</dd>
            <dt>Motivo anulación</dt>
            <dd>{r.tituloAnulacion || '—'}</dd>
          </>
        )}
      </dl>

      <h3 className="trn-seccion">Último movimiento</h3>
      <dl className="datos">
        <dt>Fecha</dt>
        <dd>{fmtFechaHora(r.tituloFirmaFecha)}</dd>
        <dt>Operador</dt>
        <dd>{r.tituloUltimoApeNom || '—'}</dd>
      </dl>

      <h3 className="trn-seccion">Título (analítico)</h3>
      {r.tituloAnaliticoSerie ? (
        <dl className="datos">
          <dt>Serie analítico</dt>
          <dd>
            {ld.tituloLink ? (
              <a href={ld.tituloLink} target="_analitico" rel="noreferrer" onClick={(e) => e.preventDefault()}>
                {r.tituloAnaliticoSerie}
              </a>
            ) : (
              r.tituloAnaliticoSerie
            )}
          </dd>
          <dt>ID</dt>
          <dd>{r.tituloAnaliticoID}</dd>
          <dt>Estado</dt>
          <dd>
            {r.tituloAnaliticoCod}
            {r.tituloAnaliticoDesc && ` — ${r.tituloAnaliticoDesc}`}
          </dd>
          <dt>JSON</dt>
          <dd>{r.tituloAnaliticoTieneJson ? 'Sí' : 'No'}</dd>
        </dl>
      ) : (
        <p className="muted">El título todavía no tiene analítico asignado.</p>
      )}
    </Modal>
  )
}
