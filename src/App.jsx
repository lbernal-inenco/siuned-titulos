import { useEffect, useState } from 'react'
import Layout from './components/Layout.jsx'
import HWWTitulos, { INITIAL_FILTERS } from './pages/HWWTitulos.jsx'
import EstadisticasUsuarios from './pages/EstadisticasUsuarios.jsx'
import { TITULOS } from './data/mockTitulos.js'

// Ruteo por hash (#/estadisticas) para que funcione servido desde cualquier subdirectorio.
// Los datos y los filtros viven acá para que no se pierdan al ir y volver entre pantallas,
// y para que las estadísticas reflejen lo que se verifica o rechaza en la grilla.
const leerRuta = () => (window.location.hash.replace(/^#\/?/, '') === 'estadisticas' ? 'estadisticas' : 'titulos')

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
    document.title = `${ruta === 'estadisticas' ? 'Estadísticas por usuario' : 'Trabajar con Títulos'} · SIUnEd`
  }, [ruta])

  const user = 'USUARIO (DEMO) PROTOTIPO'
  return ruta === 'estadisticas' ? (
    <Layout title="Estadísticas por usuario" user={user}>
      <EstadisticasUsuarios data={data} />
    </Layout>
  ) : (
    <Layout title="Trabajar con Títulos" user={user}>
      <HWWTitulos data={data} setData={setData} f={filtros} setF={setFiltros} />
    </Layout>
  )
}
