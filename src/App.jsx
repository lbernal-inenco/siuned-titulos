import { useEffect, useMemo, useState } from 'react'
import Layout from './components/Layout.jsx'
import HWWTitulos, { filtrosIniciales } from './pages/HWWTitulos.jsx'
import Login from './pages/Login.jsx'
import UsuariosEscuelas from './pages/UsuariosEscuelas.jsx'
import EstadisticasUsuarios from './pages/EstadisticasUsuarios.jsx'
import EstadisticasEscuelas from './pages/EstadisticasEscuelas.jsx'
import AsistenteTitulos from './pages/AsistenteTitulos.jsx'
import { TITULOS, enEscuela } from './data/mockTitulos.js'
import { ESTADO_INICIAL } from './data/asistente.js'
import {
  asignacionDe,
  esAdmin,
  guardarAsignaciones,
  guardarSesion,
  leerAsignaciones,
  leerSesion,
  perfilAsistente,
  puedeOperar,
  titulosVisibles,
} from './data/usuarios.js'

// Ruteo por hash (#/estadisticas, #/estadisticas-escuelas) para que funcione servido desde cualquier subdirectorio.
// Los datos y los filtros viven acá para que no se pierdan al ir y volver entre pantallas,
// y para que las estadísticas reflejen lo que se verifica o rechaza en la grilla.
const RUTAS = {
  titulos: 'Trabajar con Títulos',
  estadisticas: 'Estadísticas por usuario',
  'estadisticas-escuelas': 'Estadísticas por escuela',
  asistente: 'Asistente de títulos', // Dirección de Títulos y títulos de escuela
  usuarios: 'Usuarios y escuelas', // solo administrador
}
const leerRuta = () => {
  const r = window.location.hash.replace(/^#\/?/, '')
  return r in RUTAS ? r : 'titulos'
}

export default function App() {
  const [rutaPedida, setRuta] = useState(leerRuta)
  const [usuario, setUsuario] = useState(leerSesion)
  const [asignaciones, setAsignaciones] = useState(leerAsignaciones)
  const [data, setData] = useState(TITULOS)
  const asignacion = useMemo(() => usuario && asignacionDe(asignaciones, usuario), [asignaciones, usuario])
  const [filtros, setFiltros] = useState(() => filtrosIniciales(asignacion))
  // Único punto donde se aplica la restricción: todas las pantallas reciben solo los títulos de las escuelas asignadas
  const visibles = useMemo(() => (asignacion ? titulosVisibles(data, asignacion) : []), [data, asignacion])
  // La grilla y las estadísticas arrancan en FIRMADO: lo que sigue en la escuela solo lo ve el asistente
  const emitidos = useMemo(() => visibles.filter((r) => !enEscuela(r)), [visibles])
  const [asistente, setAsistente] = useState(ESTADO_INICIAL)
  const perfil = usuario && perfilAsistente(usuario)
  const permitida = { usuarios: usuario && esAdmin(usuario), asistente: perfil }
  const ruta = rutaPedida in permitida && !permitida[rutaPedida] ? 'titulos' : rutaPedida

  useEffect(() => {
    const onHash = () => {
      setRuta(leerRuta())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    document.title = `${usuario ? RUTAS[ruta] : 'Ingresar'} · SIUnEd`
  }, [ruta, usuario])

  const cambiarUsuario = (u) => {
    guardarSesion(u)
    setUsuario(u)
    setFiltros(filtrosIniciales(u && asignacionDe(asignaciones, u)))
    setAsistente(ESTADO_INICIAL)
    window.location.hash = '#/'
  }

  const revisarConAsistente = (seleccion) => {
    setAsistente({ ...ESTADO_INICIAL, seleccion, paso: 1 })
    window.location.hash = '#/asistente'
  }

  const onAsignar = (cod, a) => {
    const nuevas = { ...asignaciones, [cod]: a }
    setAsignaciones(nuevas)
    guardarAsignaciones(nuevas)
  }

  if (!usuario) {
    return (
      <Layout title="Títulos">
        <Login onIngresar={cambiarUsuario} />
      </Layout>
    )
  }

  return (
    <Layout title={RUTAS[ruta]} user={usuario} onSalir={() => cambiarUsuario(null)}>
      {ruta === 'estadisticas' && <EstadisticasUsuarios data={emitidos} />}
      {ruta === 'estadisticas-escuelas' && <EstadisticasEscuelas data={emitidos} />}
      {ruta === 'usuarios' && <UsuariosEscuelas data={data.filter((r) => !enEscuela(r))} asignaciones={asignaciones} onAsignar={onAsignar} />}
      {ruta === 'asistente' && (
        <AsistenteTitulos
          data={visibles}
          todos={data}
          setData={setData}
          e={asistente}
          setE={setAsistente}
          tipo={perfil}
          operador={usuario.nombre}
          onVerListos={() => {
            setFiltros({ ...filtrosIniciales(asignacion), etapaBuscar: 6 })
            window.location.hash = '#/'
          }}
        />
      )}
      {ruta === 'titulos' && (
        <HWWTitulos
          data={emitidos}
          onAsistente={perfil && revisarConAsistente}
          setData={setData}
          f={filtros}
          setF={setFiltros}
          operador={usuario.nombre}
          operable={puedeOperar(usuario)}
          admin={esAdmin(usuario)}
          sinEscuelas={!asignacion.todas && asignacion.escuelas.length === 0}
        />
      )}
    </Layout>
  )
}
