import { useMemo } from 'react'
import { useProductoAtributosAdmin } from './useProductoAtributosAdmin'
import { usePresentacionesAdmin } from './usePresentacionesAdmin'
import { useListasPrecioAdmin, usePreciosPresentacionAdmin } from './useListasPrecioAdmin'
import { useVariantesAdmin } from './useVariantes'
import type { ProductoAdminDetalle } from '../../services/admin/producto.api'
import type { ProductoAtributoAdmin } from '../../services/admin/productoAtributo.api'
import type {
  MarketplaceMode,
  MarketplaceProductoPayload,
  MarketplaceSourcePriceList,
} from '../../services/admin/marketplaceAgent.api'

interface UseMarketplaceProductoParams {
  producto: ProductoAdminDetalle
  modo: MarketplaceMode
  idVariante: number | null
}

type Activable = { estado: string }

const soloActivos = <T extends Activable>(items: T[] | undefined): T[] =>
  (items ?? []).filter((item) => item.estado === 'Activo')

const valorAtributo = (attribute: ProductoAtributoAdmin): string => {
  if (attribute.valorTexto?.trim()) return attribute.valorTexto.trim()
  if (attribute.valorNumero) {
    const unidad = attribute.atributo.unidad?.trim()
    return unidad ? `${attribute.valorNumero} ${unidad}` : attribute.valorNumero
  }
  if (attribute.valorBooleano !== null) {
    return attribute.valorBooleano ? 'Sí' : 'No'
  }
  return ''
}

export const useMarketplaceProducto = ({
  producto,
  modo,
  idVariante,
}: UseMarketplaceProductoParams) => {
  const idProducto = producto.idProducto
  const variantesQuery = useVariantesAdmin(idProducto)
  const listasQuery = useListasPrecioAdmin(idProducto)
  const presentacionesQuery = usePresentacionesAdmin(idProducto)
  const atributosQuery = useProductoAtributosAdmin(idProducto)

  const variantesActivas = useMemo(
    () => soloActivos(variantesQuery.data),
    [variantesQuery.data],
  )
  const listasActivas = useMemo(
    () => soloActivos(listasQuery.data),
    [listasQuery.data],
  )
  const presentacionesActivas = useMemo(
    () => soloActivos(presentacionesQuery.data),
    [presentacionesQuery.data],
  )
  const atributosActivos = useMemo(
    () => soloActivos(atributosQuery.data),
    [atributosQuery.data],
  )

  const listaPrincipal = listasActivas.find((lista) => lista.esPrincipal)
  const idVarianteSeleccionada =
    modo === 'variante'
      ? idVariante !== null &&
        variantesActivas.some((variante) => variante.idVariante === idVariante)
        ? idVariante
        : (variantesActivas[0]?.idVariante ?? null)
      : null
  const varianteSeleccionada =
    idVarianteSeleccionada !== null
      ? variantesActivas.find((variante) => variante.idVariante === idVarianteSeleccionada)
      : undefined
  const idListaRequerida =
    modo === 'variante'
      ? varianteSeleccionada?.idListaPrecio
      : listaPrincipal?.idListaPrecio
  const listaRequerida =
    idListaRequerida === undefined
      ? undefined
      : listasActivas.find((lista) => lista.idListaPrecio === idListaRequerida)
  const usaListaPrincipal =
    idListaRequerida !== undefined && idListaRequerida === listaPrincipal?.idListaPrecio

  const preciosPrincipalQuery = usePreciosPresentacionAdmin(
    idProducto,
    listaPrincipal?.idListaPrecio ?? 0,
  )
  const preciosRequeridosQuery = usePreciosPresentacionAdmin(
    idProducto,
    idListaRequerida !== undefined && !usaListaPrincipal ? idListaRequerida : 0,
  )

  const preciosPrincipal = useMemo(
    () =>
      soloActivos(preciosPrincipalQuery.data).map((precio) => ({
        idPresentacion: precio.idPresentacion,
        precioComercial: precio.precioComercial,
        precioUnitario: precio.precioUnitario,
      })),
    [preciosPrincipalQuery.data],
  )
  const preciosRequeridos = useMemo(
    () =>
      usaListaPrincipal
        ? preciosPrincipal
        : soloActivos(preciosRequeridosQuery.data).map((precio) => ({
            idPresentacion: precio.idPresentacion,
            precioComercial: precio.precioComercial,
            precioUnitario: precio.precioUnitario,
          })),
    [usaListaPrincipal, preciosPrincipal, preciosRequeridosQuery.data],
  )

  const presentacionMinima = [...presentacionesActivas].sort(
    (a, b) =>
      a.minimo - b.minimo ||
      a.unidadesReferencia - b.unidadesReferencia ||
      a.orden - b.orden ||
      Number(b.principal) - Number(a.principal) ||
      a.idPresentacion - b.idPresentacion,
  )[0]
  const precioRequerido = presentacionMinima
    ? preciosRequeridos.find(
        (precio) => precio.idPresentacion === presentacionMinima.idPresentacion,
      )
    : undefined
  const precioComercialRequerido =
    precioRequerido?.precioComercial ?? precioRequerido?.precioUnitario
  const precioValido =
    precioRequerido !== undefined &&
    Number.isFinite(Number(precioComercialRequerido)) &&
    Number(precioComercialRequerido) > 0

  const isLoading =
    variantesQuery.isLoading ||
    listasQuery.isLoading ||
    presentacionesQuery.isLoading ||
    atributosQuery.isLoading ||
    preciosPrincipalQuery.isLoading ||
    (idListaRequerida !== undefined &&
      !usaListaPrincipal &&
      preciosRequeridosQuery.isLoading)
  const isError =
    variantesQuery.isError ||
    listasQuery.isError ||
    presentacionesQuery.isError ||
    atributosQuery.isError ||
    preciosPrincipalQuery.isError ||
    preciosRequeridosQuery.isError
  const error =
    variantesQuery.error ??
    listasQuery.error ??
    presentacionesQuery.error ??
    atributosQuery.error ??
    preciosPrincipalQuery.error ??
    preciosRequeridosQuery.error

  const datosListos = !isLoading && !isError
  const sinVariantesActivas = datosListos && variantesActivas.length === 0
  const sinVarianteSeleccionada =
    datosListos &&
    !sinVariantesActivas &&
    modo === 'variante' &&
    idVarianteSeleccionada === null
  const sinLista =
    datosListos &&
    !sinVariantesActivas &&
    !sinVarianteSeleccionada &&
    listaRequerida === undefined
  const sinPresentacion =
    datosListos && !sinVariantesActivas && !sinLista && presentacionMinima === undefined
  const sinPrecio =
    datosListos &&
    !sinVariantesActivas &&
    !sinLista &&
    !sinPresentacion &&
    !precioValido

  const listasPrecio = useMemo<MarketplaceSourcePriceList[]>(() => {
    const listas: MarketplaceSourcePriceList[] = []
    if (listaPrincipal) {
      listas.push({
        idListaPrecio: listaPrincipal.idListaPrecio,
        esPrincipal: true,
        precios: preciosPrincipal,
      })
    }
    if (listaRequerida && listaRequerida.idListaPrecio !== listaPrincipal?.idListaPrecio) {
      listas.push({
        idListaPrecio: listaRequerida.idListaPrecio,
        esPrincipal: false,
        precios: preciosRequeridos,
      })
    }
    return listas
  }, [listaPrincipal, listaRequerida, preciosPrincipal, preciosRequeridos])

  const payload = useMemo<MarketplaceProductoPayload | null>(() => {
    if (isLoading || isError) return null
    if (
      variantesQuery.data === undefined ||
      listasQuery.data === undefined ||
      presentacionesQuery.data === undefined ||
      atributosQuery.data === undefined
    ) {
      return null
    }

    return {
      modo,
      ...(modo === 'variante' && idVarianteSeleccionada !== null
        ? { idVariante: idVarianteSeleccionada }
        : {}),
      idProducto: producto.idProducto,
      nombre: producto.nombre,
      descripcionCorta: producto.descripcionCorta,
      descripcion: producto.descripcion,
      estado: producto.estado,
      categoria: { nombre: producto.categoria.nombre },
      atributoPrincipal: producto.atributoPrincipal
        ? { nombre: producto.atributoPrincipal.nombre }
        : null,
      imagenes: producto.imagenes.map((imagen) => ({
        idImagen: imagen.idImagen,
        url: imagen.url,
        principal: imagen.principal,
        ordenImagen: imagen.ordenImagen,
      })),
      variantes: variantesActivas.map((variante) => ({
        idVariante: variante.idVariante,
        sku: variante.sku,
        idListaPrecio: variante.idListaPrecio,
        estado: variante.estado,
        valor: variante.valor,
        imagenes: variante.imagenes.map((imagen) => ({
          idImagen: imagen.idImagen,
          url: imagen.url,
          principal: imagen.principal,
          ordenImagen: imagen.ordenImagen,
        })),
      })),
      presentaciones: presentacionesActivas.map((presentacion) => ({
        idPresentacion: presentacion.idPresentacion,
        nombre: presentacion.nombre,
        unidadesReferencia: presentacion.unidadesReferencia,
        minimo: presentacion.minimo,
        salto: presentacion.salto,
        principal: presentacion.principal,
        orden: presentacion.orden,
      })),
      listasPrecio,
      atributos: atributosActivos
        .map((attribute) => ({
          nombre: attribute.atributo.nombre,
          valor: valorAtributo(attribute),
        }))
        .filter((attribute) => attribute.valor.length > 0),
    }
  }, [
    isLoading,
    isError,
    modo,
    idVarianteSeleccionada,
    producto,
    variantesQuery.data,
    listasQuery.data,
    presentacionesQuery.data,
    atributosQuery.data,
    variantesActivas,
    presentacionesActivas,
    atributosActivos,
    listasPrecio,
  ])

  return {
    payload,
    variantesActivas,
    varianteSeleccionada,
    idVarianteSeleccionada,
    presentacionMinima,
    precioRequerido,
    listaRequerida,
    tienePreciosAlternativos: Boolean(
      listaPrincipal &&
        variantesActivas.some(
          (variante) => variante.idListaPrecio !== listaPrincipal.idListaPrecio,
        ),
    ),
    isLoading,
    isError,
    error,
    sinVariantesActivas,
    sinVarianteSeleccionada,
    sinLista,
    sinPresentacion,
    sinPrecio,
  }
}
