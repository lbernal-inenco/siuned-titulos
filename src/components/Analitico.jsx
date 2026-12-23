// Analítico genérico (mock de HImprimirAnalitico). Reproduce el formato del certificado analítico real:
// encabezado institucional, párrafo de certificación, una tabla por año, promedio, normas, egreso y firma.
// Todos los datos son inventados a partir de la fila del mock y la hoja lleva una marca de "sin validez".
// Modo parcial: la misma hoja sin el renglón de PROMEDIO GENERAL, para imprimir un analítico parcial.
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { analiticoDe, notaEnLetras, promedioEnLetras } from '../data/mockTitulos.js'
import { IconPrinter, IconX } from './Icons.jsx'

// Los datos faltantes se marcan en la hoja, igual que los detecta el chequeo para Nación
const F = ({ v }) => (v === '' || v == null || v === 0 ? <span className="doc-falta">[sin dato]</span> : v)

export default function Analitico({ row, onClose }) {
  const a = analiticoDe(row)
  const [parcial, setParcial] = useState(false)

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.classList.add('con-analitico')
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.classList.remove('con-analitico')
    }
  }, [onClose])

  return createPortal(
    <div className="doc-overlay" onClick={onClose}>
      <div className="doc-toolbar" onClick={(e) => e.stopPropagation()}>
        <span>
          Analítico {parcial ? 'parcial' : ''} · Título {row.tituloSerie}-{row.tituloNumero}
        </span>
        <div className="doc-toolbar-btns">
          <div className="doc-modo" role="group" aria-label="Tipo de analítico">
            <button type="button" className={parcial ? '' : 'activo'} aria-pressed={!parcial} onClick={() => setParcial(false)}>
              Completo
            </button>
            <button type="button" className={parcial ? 'activo' : ''} aria-pressed={parcial} onClick={() => setParcial(true)} title="Sin el promedio general">
              Parcial
            </button>
          </div>
          <button type="button" className="btn-pill" onClick={() => window.print()}>
            <IconPrinter /> Imprimir
          </button>
          <button type="button" className="btn-pill" onClick={onClose}>
            <IconX /> Cerrar
          </button>
        </div>
      </div>

      <article className="doc-hoja" onClick={(e) => e.stopPropagation()}>
        <div className="doc-marca" aria-hidden="true">
          MODELO SIN VALIDEZ · DATOS DE EJEMPLO
        </div>

        <header className="doc-encabezado">
          <p>Ley Orgánica de Educación de la Provincia del Neuquén N°2945</p>
          <p>Consejo Provincial de Educación</p>
          <p>Dirección Provincial de Educación (ejemplo)</p>
        </header>

        <p className="doc-certifica">
          La autoridad del establecimiento educativo {a.escuela} C.U.E. N° {a.cue} ubicado en {a.domicilio} de la localidad <F v={a.localidad} />{' '}
          Provincia del NEUQUÉN certifica que {a.alumno} nacido/a en <F v={[a.lugarNacimiento, a.provinciaNacimiento, a.paisNacimiento !== 'ARGENTINA' ? a.paisNacimiento : ''].filter(Boolean).join(', ')} />{' '}
          {a.nacimiento ? (
            <>
              el día {a.nacimiento.dia} del mes de {a.nacimiento.mes} del año {a.nacimiento.anio}
            </>
          ) : (
            <>
              el día <F v="" />
            </>
          )} Tipo de Documento DNI N° {a.documento} acreditó las asignaturas que con sus respectivas calificaciones a
          continuación se expresan:
        </p>

        {a.anios.map((anio) => (
          <table key={anio.titulo} className="doc-tabla">
            <caption>{anio.titulo}</caption>
            <thead>
              <tr>
                <th className="doc-asig">Asignatura</th>
                <th>Calificación</th>
                <th>Condición</th>
                <th>Mes</th>
                <th>Año</th>
                <th>Establecimiento</th>
              </tr>
            </thead>
            <tbody>
              {anio.materias.map((m) => (
                <tr key={m.nombre}>
                  <td className="doc-asig">{m.nombre}</td>
                  <td>{m.nota == null ? <F v="" /> : notaEnLetras(m.nota)}</td>
                  <td>{m.condicion}</td>
                  <td>{m.mes || <F v="" />}</td>
                  <td>{m.anio}</td>
                  <td>{m.establecimiento}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}

        <div className="doc-pie">
          {!parcial && <p>PROMEDIO GENERAL: {promedioEnLetras(a.promedio)}</p>}
          <p>Observaciones: —</p>
          <p className="doc-gap">
            El/la alumno/a {a.alumno} con tipo de documento DNI N° {a.documento} obtuvo el Título de <F v={a.titulo} />, que se corresponde con Educación
            Secundaria completa.
          </p>
          <p className="doc-gap">
            NORMA JURISDICCIONAL DE APROB. PLAN DE ESTUDIOS: {a.norma}
            <br />
            VALIDEZ NACIONAL otorgada por: {a.validez}.
          </p>
          <p className="doc-gap">
            Fecha de egreso: {a.egreso ? `${a.egreso.dia} de ${a.egreso.mes} de ${a.egreso.anio}` : <F v="" />}.
          </p>
          <p>
            Libro Matriz N°: <F v={a.libro} /> Folio N°: <F v={a.folio} />
          </p>
          <p>
            Otorgado en la localidad {a.localidad} de la Provincia del NEUQUÉN, República Argentina, el día {a.otorgado.dia} del mes de{' '}
            {a.otorgado.mes} del año {a.otorgado.anio}.
          </p>
        </div>

        <footer className="doc-firma">
          <p>{a.director}</p>
          <p>DIRECTOR/A</p>
          <p className="doc-firma-esc">{a.escuela}</p>
        </footer>
      </article>
    </div>,
    document.body,
  )
}
