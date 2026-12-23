// Gestión de imágenes de una variante. Usa ZonaSubidaImagenes para
// paste, drag&drop, validación y previews. Este componente solo agrega
// la lógica específica de variante: marcar principal y eliminar.

import { useState } from "react"
import {
  useEliminarImagenVariante,
  useMarcarImagenPrincipal,
  useSubirMultiplesImagenesVariante,
} from "../../hooks/admin/useImagenes"
import { useAuthStore } from "../../store/auth.store"
import { mensajeErrorApi } from "../../utils/apiError"
import Alert from "../ui/Alert/Alert"
import ZonaSubidaImagenes from "./ZonaSubidaImagenes"
import type { ImagenVariante } from "../../types/catalogo.types"

interface Props {
  idVariante: number
  idProducto: number
  imagenes: ImagenVariante[]
}

export default function VarianteImagenes({ idVariante, idProducto, imagenes }: Props) {
  const usuario = useAuthStore((state) => state.user)
  const isAdmin = usuario?.rol === 'ADMIN'
  const { mutateAsync: subirMultiples } = useSubirMultiplesImagenesVariante(idProducto)
  const { mutate: eliminar } = useEliminarImagenVariante(idProducto)
  const { mutate: marcarPrincipal } = useMarcarImagenPrincipal(idProducto)
  const [error, setError] = useState<string | null>(null)

  const onError = (err: unknown) => {
    setError(mensajeErrorApi(err, "No se pudo actualizar la imagen de la variante."))
  }

  return (
    <div className="mt-2">
      <p className="mb-2 text-sm font-medium text-gray-300">Imágenes de la variante</p>
      {error && (
        <Alert type="danger" onDismiss={() => setError(null)}>
          {error}
        </Alert>
      )}
      <ZonaSubidaImagenes
        onUpload={async (files) => {
          setError(null)
          const resultado = await subirMultiples({ idVariante, archivos: files })
          return resultado.fallidas
        }}
        existingImages={imagenes.map((img) => ({
          id: img.idImagen,
          url: img.url,
          principal: img.principal,
        }))}
        onRemoveExisting={
          isAdmin
            ? (id) => {
                setError(null)
                eliminar(id, { onError })
              }
            : undefined
        }
        onMarkPrincipal={
          isAdmin
            ? (id) => {
                setError(null)
                marcarPrincipal(id, { onError })
              }
            : undefined
        }
        showPrincipalBadge
        emptyMessage="Sin imágenes"
        uploadLabel="Agregar imagen"
      />
    </div>
  )
}
