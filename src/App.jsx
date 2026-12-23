import { useEffect, useState } from 'react'
import Layout from './components/Layout.jsx'
import HWWTitulos, { INITIAL_FILTERS } from './pages/HWWTitulos.jsx'
import EstadisticasUsuarios from './pages/EstadisticasUsuarios.jsx'
import EstadisticasEscuelas from './pages/EstadisticasEscuelas.jsx'
import { TITULOS } from './data/mockTitulos.js'

// Ruteo por hash (#/estadisticas, #/estadisticas-escuelas) para que funcione servido desde cualquier subdirectorio.
// Los datos y los filtros viven acá para que no se pierdan al ir y volver entre pantallas,
// y para que las estadísticas reflejen lo que se verifica o rechaza en la grilla.
const RUTAS = {
  titulos: 'Trabajar con Títulos',
  estadisticas: 'Estadísticas por usuario',
  'estadisticas-escuelas': 'Estadísticas por escuela',
}
const leerRuta = () => {
  const r = window.location.hash.replace(/^#\/?/, '')
  return r in RUTAS ? r : 'titulos'
}

export default function App() {
  const [ruta, setRuta] = useState(leerRuta)
  const [data, setData] = useState(TITULOS)
  const [filtros, setFiltros] = useState(INITIAL_FILTERS)

  useEffect(() => {
    const onHash = () => {
      setRuta(leerRuta())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    document.title = `${RUTAS[ruta]} · SIUnEd`
  }, [ruta])

  const user = 'USUARIO (DEMO) PROTOTIPO'
  return (
    <Layout title={RUTAS[ruta]} user={user}>
      {ruta === 'estadisticas' && <EstadisticasUsuarios data={data} />}
      {ruta === 'estadisticas-escuelas' && <EstadisticasEscuelas data={data} />}
      {ruta === 'titulos' && <HWWTitulos data={data} setData={setData} f={filtros} setF={setFiltros} />}
    </Layout>
  )
}
