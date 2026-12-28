import { useEffect, useMemo, useState } from 'react'
import Layout from './components/Layout.jsx'
import HWWTitulos, { filtrosIniciales } from './pages/HWWTitulos.jsx'
import Login from './pages/Login.jsx'
import UsuariosEscuelas from './pages/UsuariosEscuelas.jsx'
import EstadisticasUsuarios from './pages/EstadisticasUsuarios.jsx'
import EstadisticasEscuelas from './pages/EstadisticasEscuelas.jsx'
import { TITULOS } from './data/mockTitulos.js'
import {
  asignacionDe,
  esAdmin,
  guardarAsignaciones,
  guardarSesion,
  leerAsignaciones,
  leerSesion,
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
  const ruta = rutaPedida === 'usuarios' && !(usuario && esAdmin(usuario)) ? 'titulos' : rutaPedida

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
    window.location.hash = '#/'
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
      {ruta === 'estadisticas' && <EstadisticasUsuarios data={visibles} />}
      {ruta === 'estadisticas-escuelas' && <EstadisticasEscuelas data={visibles} />}
      {ruta === 'usuarios' && <UsuariosEscuelas data={data} asignaciones={asignaciones} onAsignar={onAsignar} />}
      {ruta === 'titulos' && (
        <HWWTitulos
          data={visibles}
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
