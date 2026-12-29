// Asistente para revisar uno o varios títulos antes de emitirlos. Cada paso muestra los datos de cada título y exige
// validarlos uno por uno; los que tienen errores se apartan y no frenan al resto. El avance (e) vive en App, así que se
// conserva al ir a otra pantalla y volver, hasta recargar o cambiar de usuario. No existe en SIUnEd: es una propuesta.
import { useEffect, useMemo, useState } from 'react'
import Analitico from '../components/Analitico.jsx'
import AsistentePanel from '../components/AsistentePanel.jsx'
import { IconArrowLeft, IconCheck, IconDownload } from '../components/Icons.jsx'
import { D_TituloStep, esUrgente } from '../data/mockTitulos.js'
import { ESTADO_INICIAL, PASOS, PASO_RESUMEN, PERFIL, cambiosAlConfirmar, controlesDe, idTitulo, problemasDe } from '../data/asistente.js'

const ETIQUETAS = ['Títulos', ...PASOS.map((p) => p.titulo), 'Confirmación']
const ESTADO_TXT = {
  [D_TituloStep.CREADO]: ['Creado', 'gray'],
  [D_TituloStep.FIRMADO]: ['Pendiente', 'amber'],
  [D_TituloStep.VERIFICADO]: ['Verificado', 'green'],
}
const plural = (n) => `${n} ${n === 1 ? 'título' : 'títulos'}`

function descargarObservaciones(filas) {
  const lineas = [['Titulo', 'Alumno', 'DNI', 'CUE', 'Escuela', 'A corregir'], ...filas].map((f) => f.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';'))
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\uFEFF' + lineas.join('\r\n')], { type: 'text/csv;charset=utf-8' }))
  a.download = 'Titulos_a_corregir.csv'
  a.click()
  URL.revokeObjectURL(a.href)
}
const filaObservacion = (r, motivo) => [idTitulo(r), r.tituloAluApeNom, r.tituloAluDoc, `${r.escuelaCue}-${r.escuelaAnexo}`, r.escuelaNombreCorto, motivo]

function Seleccion({ disponibles, elegidos, perfil, onCambiar }) {
  const [busca, setBusca] = useState('')
  const q = busca.trim().toUpperCase()
  const lista = disponibles.filter(
    (r) => !q || r.tituloAluApeNom.includes(q) || String(r.tituloAluDoc).startsWith(q) || idTitulo(r).includes(q) || r.escuelaNombreCorto.includes(q) || r.escuelaCue.startsWith(q),
  )
  const sel = new Set(elegidos)
  const todos = lista.length > 0 && lista.every((r) => sel.has(idTitulo(r)))
  const alternar = (ids, agregar) => {
    const next = new Set(sel)
    ids.forEach((id) => (agregar ? next.add(id) : next.delete(id)))
    onCambiar([...next])
  }

  return (
    <section className="card">
      <h2 className="card-title">¿Qué títulos vas a revisar?</h2>
      <p className="card-sub">{perfil.intro}</p>
      <label className="field asis-buscar">
        Buscar por alumno, DNI, número de título o escuela
        <input className="campo" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </label>
      <div className="table-wrap asis-seleccion">
        <table className="grid grid-compacta">
          <thead>
            <tr>
              <th className="col-sel">
                <input
                  type="checkbox"
                  aria-label="Seleccionar todos los de la lista"
                  disabled={lista.length === 0}
                  checked={todos}
                  onChange={() => alternar(lista.map(idTitulo), !todos)}
                />
              </th>
              <th>N.º</th>
              <th>Estudiante</th>
              <th>Escuela</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {lista.length === 0 && (
              <tr>
                <td colSpan={5} className="empty">
                  {disponibles.length === 0 ? perfil.vacio : 'Ningún título coincide con la búsqueda.'}
                </td>
              </tr>
            )}
            {lista.map((r) => {
              const id = idTitulo(r)
              const [txt, tono] = ESTADO_TXT[r.tituloStep]
              return (
                <tr key={id} className={sel.has(id) ? 'seleccionada' : ''}>
                  <td className="col-sel">
                    <input type="checkbox" aria-label={`Seleccionar el título ${id}`} checked={sel.has(id)} onChange={() => alternar([id], !sel.has(id))} />
                  </td>
                  <td className="nowrap">{id}</td>
                  <td>
                    {r.tituloAluApeNom}
                    <div className="muted">DNI {r.tituloAluDoc}</div>
                  </td>
                  <td>
                    {r.escuelaNombreCorto}
                    <div className="muted">
                      CUE {r.escuelaCue}-{r.escuelaAnexo}
                    </div>
                  </td>
                  <td>
                    <span className={`badge badge-${tono}`}>{txt}</span> {esUrgente(r) && <span className="badge badge-urgente">Urgente</span>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function Resumen({ lote, apartados, perfil, onReincorporar, onVer }) {
  const listos = lote.filter((r) => !apartados[idTitulo(r)]).length
  return (
    <section className="card">
      <h2 className="card-title">{listos ? `${plural(listos)} con todos los pasos validados` : 'No quedó ningún título para confirmar'}</h2>
      <p className="card-sub">
        {listos > 0 && `Al confirmar quedan ${perfil.resultado}. `}
        {lote.length > listos && `${lote.length - listos === 1 ? 'El título apartado conserva' : `Los ${lote.length - listos} apartados conservan`} su estado actual.`}
      </p>
      <div className="table-wrap asis-seleccion">
        <table className="grid grid-compacta">
          <thead>
            <tr>
              <th>N.º</th>
              <th>Estudiante</th>
              <th>Resultado</th>
              <th style={{ textAlign: 'right' }}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {lote.map((r) => {
              const id = idTitulo(r)
              const motivo = apartados[id]
              return (
                <tr key={id}>
                  <td className="nowrap">{id}</td>
                  <td>
                    {r.tituloAluApeNom}
                    <div className="muted">
                      {r.escuelaNombreCorto} · DNI {r.tituloAluDoc}
                    </div>
                  </td>
                  <td>
                    <span className={`badge badge-${motivo ? 'red' : 'green'}`}>{motivo ? 'Apartado' : 'Validado'}</span>
                    {motivo && <div className="muted">{motivo}</div>}
                  </td>
                  <td>
                    <div className="actions asis-botones">
                      {motivo && (
                        <button type="button" className="btn-pill" onClick={() => onReincorporar(id)}>
                          Reincorporar
                        </button>
                      )}
                      <button type="button" className="btn-pill" onClick={() => onVer(r)}>
                        Ver analítico
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

// data: títulos de las escuelas del usuario. todos: los de todas las escuelas, solo para detectar títulos duplicados.
export default function AsistenteTitulos({ data, todos, setData, e, setE, tipo, operador, onVerListos }) {
  const [analitico, setAnalitico] = useState(null)
  const perfil = PERFIL[tipo]
  const cambiar = (c) => setE((prev) => ({ ...prev, ...c }))

  const disponibles = useMemo(
    () => data.filter((r) => perfil.estados.includes(r.tituloStep)).sort((a, b) => esUrgente(b) - esUrgente(a) || b.tituloFechaPrim - a.tituloFechaPrim),
    [data, perfil],
  )
  // Si un título cambió de estado desde la grilla mientras tanto, sale del lote
  const lote = useMemo(() => disponibles.filter((r) => e.seleccion.includes(idTitulo(r))), [disponibles, e.seleccion])
  const controles = useMemo(() => new Map(lote.map((r) => [idTitulo(r), controlesDe(r, todos)])), [lote, todos])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [e.paso, e.activo, e.resultado])

  const vigentes = lote.filter((r) => !e.apartados[idTitulo(r)])
  const validado = (r, key) => !!e.validados[idTitulo(r)]?.[key]
  const completo = (n) => (n === 0 ? lote.length > 0 : n === PASO_RESUMEN ? false : vigentes.every((r) => validado(r, PASOS[n - 1].key)))
  // Se puede ir a un paso si todos los anteriores están completos
  const alcanzable = (n) => Array.from({ length: n }, (_, i) => i).every(completo)
  // Al reincorporar un título o sumar otro, los pasos ya hechos vuelven a quedar incompletos: se retrocede hasta ahí
  let pasoN = e.paso
  while (pasoN > 0 && !alcanzable(pasoN)) pasoN--

  const irA = (n) => cambiar({ paso: n, activo: null })

  if (e.resultado) {
    const { ok, observados } = e.resultado
    return (
      <section className="card asis-fin" role="status">
        <h2 className="card-title">{ok === 1 ? `1 título ${perfil.resultado.replace(/^(enviado|listo)s/, '$1')}` : `${ok} títulos ${perfil.resultado}`}</h2>
        <p className="card-sub">
          {observados.length === 0 ? 'No quedó ningún título apartado.' : `${plural(observados.length)} para corregir. Descargá el listado: al empezar otra revisión se pierde.`}
        </p>
        {observados.length > 0 && (
          <ul className="val-lista asis-observados">
            {observados.map((o) => (
              <li key={o[0]}>
                <b>
                  {o[0]} · {o[1]}
                </b>
                <div>{o[5]}</div>
              </li>
            ))}
          </ul>
        )}
        <div className="asis-botones asis-fin-botones">
          {observados.length > 0 && (
            <button type="button" className="btn-pill" onClick={() => descargarObservaciones(observados)}>
              <IconDownload /> Descargar títulos a corregir
            </button>
          )}
          <button type="button" className="btn-pill" onClick={() => setE(ESTADO_INICIAL)}>
            Revisar otros títulos
          </button>
          {tipo === 'direccion' && (
            <button type="button" className="btn-pill btn-primary" onClick={onVerListos}>
              Ver los listos para enviar
            </button>
          )}
        </div>
      </section>
    )
  }

  const paso = PASOS[pasoN - 1]
  const pendientes = paso ? vigentes.filter((r) => !validado(r, paso.key)) : []
  const activo = paso && (lote.find((r) => idTitulo(r) === e.activo) || pendientes[0] || vigentes[0] || lote[0])

  // Después de resolver un título se pasa al siguiente pendiente del mismo paso
  const siguiente = (id) => {
    const i = lote.findIndex((r) => idTitulo(r) === id)
    const prox = [...lote.slice(i + 1), ...lote.slice(0, i)].find((r) => pendientes.includes(r))
    return prox ? idTitulo(prox) : id
  }
  const validar = (id) => cambiar({ activo: siguiente(id), validados: { ...e.validados, [id]: { ...e.validados[id], [paso.key]: true } } })
  const apartar = (id, motivo) => cambiar({ activo: siguiente(id), apartados: { ...e.apartados, [id]: motivo } })
  const reincorporar = (id) => {
    const apartados = { ...e.apartados }
    delete apartados[id]
    cambiar({ apartados, activo: id })
  }

  const confirmar = () => {
    const ids = new Set(vigentes.map(idTitulo))
    setData((all) => all.map((r) => (ids.has(idTitulo(r)) ? { ...r, ...cambiosAlConfirmar(r, tipo, operador) } : r)))
    const observados = lote.filter((r) => e.apartados[idTitulo(r)]).map((r) => filaObservacion(r, e.apartados[idTitulo(r)]))
    setE({ ...ESTADO_INICIAL, resultado: { ok: ids.size, observados } })
  }

  const puedeSeguir = completo(pasoN)
  const nota =
    pasoN === 0
      ? lote.length ? `${plural(lote.length)} en el lote` : 'Seleccioná al menos un título'
      : pasoN === PASO_RESUMEN
        ? ''
        : pendientes.length ? `Falta validar ${plural(pendientes.length)} en este paso` : 'Paso completo'

  return (
    <>
      <a className="btn-link asis-volver" href="#/">
        <IconArrowLeft /> Volver a Títulos
      </a>

      <ol className="asis-pasos">
        {ETIQUETAS.map((t, n) => {
          const hecho = n < pasoN || (n !== pasoN && alcanzable(n + 1) && completo(n))
          return (
            <li key={t} className={n === pasoN ? 'actual' : hecho ? 'hecho' : ''}>
              <button type="button" disabled={!alcanzable(n)} aria-current={n === pasoN ? 'step' : undefined} onClick={() => irA(n)}>
                <span className="asis-num">{hecho ? <IconCheck /> : n + 1}</span>
                {t}
              </button>
            </li>
          )
        })}
      </ol>

      {pasoN === 0 && <Seleccion disponibles={disponibles} elegidos={lote.map(idTitulo)} perfil={perfil} onCambiar={(seleccion) => cambiar({ seleccion })} />}

      {paso && (
        <div className={`asis-cuerpo ${lote.length === 1 ? 'asis-uno' : ''}`}>
          {lote.length > 1 && (
            <nav className="card asis-lote" aria-label="Títulos del lote">
              {lote.map((r) => {
                const id = idTitulo(r)
                const mal = problemasDe(controles.get(id)[paso.key]).length
                const [txt, tono] = e.apartados[id]
                  ? ['Apartado', 'gray']
                  : validado(r, paso.key)
                    ? ['Validado', 'green']
                    : mal ? ['Con problemas', 'red'] : ['Sin revisar', 'amber']
                return (
                  <button key={id} type="button" className={r === activo ? 'activo' : ''} aria-current={r === activo ? 'true' : undefined} onClick={() => cambiar({ activo: id })}>
                    <b>{r.tituloAluApeNom}</b>
                    <span className="asis-lote-pie">
                      {id} <span className={`badge badge-${tono}`}>{txt}</span>
                    </span>
                  </button>
                )
              })}
            </nav>
          )}
          <AsistentePanel
            key={`${idTitulo(activo)}-${paso.key}`}
            row={activo}
            paso={paso}
            items={controles.get(idTitulo(activo))[paso.key]}
            validado={validado(activo, paso.key)}
            motivo={e.apartados[idTitulo(activo)]}
            onValidar={() => validar(idTitulo(activo))}
            onApartar={(motivo) => apartar(idTitulo(activo), motivo)}
            onReincorporar={() => reincorporar(idTitulo(activo))}
            onVerAnalitico={() => setAnalitico(activo)}
          />
        </div>
      )}

      {pasoN === PASO_RESUMEN && <Resumen lote={lote} apartados={e.apartados} perfil={perfil} onReincorporar={reincorporar} onVer={setAnalitico} />}

      <div className="asis-barra">
        <button type="button" className="btn-pill" disabled={pasoN === 0} onClick={() => irA(pasoN - 1)}>
          Anterior
        </button>
        <span role="status">{nota}</span>
        {pasoN === PASO_RESUMEN ? (
          <button type="button" className="btn-pill btn-primary" onClick={confirmar}>
            <IconCheck /> {vigentes.length ? `${perfil.accion} (${vigentes.length})` : 'Finalizar'}
          </button>
        ) : (
          <button type="button" className="btn-pill btn-primary" disabled={!puedeSeguir} onClick={() => irA(vigentes.length === 0 && pasoN > 0 ? PASO_RESUMEN : pasoN + 1)}>
            Siguiente
          </button>
        )}
      </div>

      {analitico && <Analitico row={analitico} onClose={() => setAnalitico(null)} />}
    </>
  )
}
