import { useParams } from 'react-router-dom'
import { HiInformationCircle, HiPhotograph, HiCube, HiTag, HiShoppingBag, HiCurrencyDollar, HiCollection, HiStatusOnline } from 'react-icons/hi'
import { useProductoAdmin } from '../../hooks/admin/useProductosAdmin'
import ImagenEditor from '../../components/admin/ImagenEditor'
import VarianteEditor from '../../components/admin/VarianteEditor'
import AtributosProductoTab from '../../components/admin/AtributosProductoTab'
import EstadoProductoTab from '../../components/admin/EstadoProductoTab'
import MarketplaceProductoTab from '../../components/admin/MarketplaceProductoTab'
import ListaPrecioEditor from '../../components/admin/ListaPrecioEditor'
import PresentacionEditor from '../../components/admin/PresentacionEditor'
import ProductoFormPage from './ProductoFormPage'
import Tabs, { TabItem } from '../../components/ui/Tabs/Tabs'
import Loader from '../../components/ui/Loader/Loader'

export default function ProductoDetallePage() {
  const { id } = useParams<{ id: string }>()
  const { data: producto, isLoading } = useProductoAdmin(Number(id))

  if (isLoading) return (
    <div className="flex justify-center items-center h-64">
      <Loader size="xl" showText={false} />
    </div>
  )

  if (!producto) return <p className="text-red-500">Producto no encontrado</p>

  return (
    <div>
      <h1 className="text-xl sm:text-2xl font-bold text-gray-100 mb-1">{producto.nombre}</h1>
      <p className="text-xs sm:text-sm text-gray-400 mb-4 sm:mb-6">ID: {producto.idProducto} · {producto.slug}</p>

      <Tabs>
        <TabItem title="Información" icon={HiInformationCircle}>
          <ProductoFormPage />
        </TabItem>

        <TabItem title="Imágenes" icon={HiPhotograph}>
          <div className="mt-4">
            <ImagenEditor
              idProducto={producto.idProducto}
              imagenes={producto.imagenes}
            />
          </div>
        </TabItem>

        <TabItem title="Variantes" icon={HiCube}>
          <div className="mt-4">
            <VarianteEditor
              idProducto={producto.idProducto}
              idAtributoPrincipal={producto.idAtributoPrincipal}
              tipoVisualizacion={producto.atributoPrincipal?.tipoVisualizacion ?? null}
            />
          </div>
        </TabItem>

        <TabItem title="Listas de precios" icon={HiCurrencyDollar}>
          <ListaPrecioEditor idProducto={producto.idProducto} />
        </TabItem>

        <TabItem title="Presentaciones" icon={HiCollection}>
          <PresentacionEditor idProducto={producto.idProducto} />
        </TabItem>

        <TabItem title="Atributos" icon={HiTag}>
          <AtributosProductoTab producto={producto} />
        </TabItem>

        <TabItem title="Estado" icon={HiStatusOnline}>
          <div className="mt-4">
            <EstadoProductoTab producto={producto} />
          </div>
        </TabItem>

        <TabItem title="Marketplace" icon={HiShoppingBag}>
          <MarketplaceProductoTab key={producto.idProducto} producto={producto} />
        </TabItem>
      </Tabs>
    </div>
  )
}
