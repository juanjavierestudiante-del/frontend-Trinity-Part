import { useState } from 'react';
import type { ImagenProducto, ImagenVariante } from '../../../types/catalogo.types';
import {
  useEliminarImagenProducto,
  useEliminarImagenVariante,
  useMarcarImagenPrincipal,
  useMarcarImagenPrincipalProducto,
  useSubirMultiplesImagenesProducto,
  useSubirMultiplesImagenesVariante,
} from '../../../hooks/admin/useImagenes';
import { mensajeErrorApi } from '../../../utils/apiError';
import Alert from '../../ui/Alert/Alert';
import Button from '../../ui/Button/Button';
import Modal from '../../ui/Modal/Modal';
import ZonaSubidaImagenes from '../ZonaSubidaImagenes';
import { ordenarImagenes, type ObjetivoImagenGaleria } from './galeriaImagenes.utils';

type ImagenGaleria = ImagenProducto | ImagenVariante;

interface Props {
  objetivo: ObjetivoImagenGaleria;
  onClose: () => void;
}

export default function ModalImagenesObjetivo({ objetivo, onClose }: Props) {
  const idProducto = objetivo.idProducto;
  const subirProducto = useSubirMultiplesImagenesProducto(idProducto);
  const subirVariante = useSubirMultiplesImagenesVariante(idProducto);
  const eliminarProducto = useEliminarImagenProducto(idProducto);
  const eliminarVariante = useEliminarImagenVariante(idProducto);
  const marcarProducto = useMarcarImagenPrincipalProducto(idProducto);
  const marcarVariante = useMarcarImagenPrincipal(idProducto);

  const [imagenes, setImagenes] = useState<ImagenGaleria[]>(objetivo.imagenes);
  const [error, setError] = useState<string | null>(null);

  const subirImagenes = async (archivos: File[]) => {
    setError(null);
    if (objetivo.tipo === 'producto') {
      const resultado = await subirProducto.mutateAsync({ archivos });
      setImagenes((prev) => ordenarImagenes([...prev, ...resultado.imagenes]));
      return resultado.fallidas;
    }
    const resultado = await subirVariante.mutateAsync({
      idVariante: objetivo.idVariante,
      archivos,
    });
    setImagenes((prev) => ordenarImagenes([...prev, ...resultado.imagenes]));
    return resultado.fallidas;
  };

  const eliminarImagen = (idImagen: number) => {
    setError(null);
    const opciones = {
      onSuccess: () => setImagenes((prev) => prev.filter((imagen) => imagen.idImagen !== idImagen)),
      onError: (err: unknown) => setError(mensajeErrorApi(err, 'No se pudo eliminar la imagen.')),
    };
    if (objetivo.tipo === 'producto') {
      eliminarProducto.mutate(idImagen, opciones);
    } else {
      eliminarVariante.mutate(idImagen, opciones);
    }
  };

  const marcarPrincipal = (idImagen: number) => {
    setError(null);
    const onSuccess = () =>
      setImagenes((prev) =>
        prev.map((imagen) => ({ ...imagen, principal: imagen.idImagen === idImagen })),
      );
    const onError = (err: unknown) =>
      setError(mensajeErrorApi(err, 'No se pudo marcar la imagen como principal.'));
    if (objetivo.tipo === 'producto') {
      marcarProducto.mutate(idImagen, { onSuccess, onError });
    } else {
      marcarVariante.mutate(idImagen, { onSuccess, onError });
    }
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={objetivo.titulo}
      surface="dark"
      footer={
        <div className="flex justify-end">
          <Button variant="gray" onClick={onClose}>
            Cerrar
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <p className="text-sm text-gray-400">
          {objetivo.tipo === 'producto'
            ? 'La imagen principal se muestra en el catálogo y se usa como respaldo en las variantes sin imagen propia.'
            : 'Estas imágenes reemplazan a las del producto cuando la variante está seleccionada en la tienda.'}
        </p>
        {error ? (
          <Alert type="danger" onDismiss={() => setError(null)}>
            {error}
          </Alert>
        ) : null}
        <ZonaSubidaImagenes
          onUpload={subirImagenes}
          existingImages={imagenes.map((imagen) => ({
            id: imagen.idImagen,
            url: imagen.url,
            principal: imagen.principal,
          }))}
          onRemoveExisting={eliminarImagen}
          onMarkPrincipal={marcarPrincipal}
          showPrincipalBadge
          emptyMessage="Sin imágenes todavía"
          uploadLabel="Subir imagen"
        />
      </div>
    </Modal>
  );
}
