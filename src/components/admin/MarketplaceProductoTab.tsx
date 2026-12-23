import { useCallback, useEffect, useRef, useState } from 'react'
import { HiCheckCircle, HiExclamationCircle, HiPhotograph } from 'react-icons/hi'
import type { ProductoAdminDetalle } from '../../services/admin/producto.api'
import {
  getMarketplaceCategories,
  getMarketplaceHealth,
  getMarketplacePreview,
  getMarketplaceStatus,
  prepareMarketplace,
  type MarketplaceAgentStatus,
  type MarketplaceMode,
  type MarketplacePreview,
} from '../../services/admin/marketplaceAgent.api'
import { useMarketplaceProducto } from '../../hooks/admin/useMarketplaceProducto'
import {
  MAX_MARKETPLACE_DESCRIPTION,
  guardarVariantesPreparadas,
  leerVariantesPreparadas,
} from '../../utils/marketplace'
import { mensajeErrorApi } from '../../utils/apiError'
import Alert from '../ui/Alert/Alert'
import Button from '../ui/Button/Button'
import Card from '../ui/Card/Card'
import { cloudinaryUrl } from '../../utils/cloudinary'

interface Props {
  producto: ProductoAdminDetalle
}

const idleStatus: MarketplaceAgentStatus = { status: 'idle' }
const POLL_MAX_MS = 10 * 60_000

const isAbortError = (error: unknown) => error instanceof Error && error.name === 'AbortError'

const messageFor = (error: unknown) =>
  error instanceof Error ? error.message : 'No se pudo comunicar con el agente Marketplace local.'

export default function MarketplaceProductoTab({ producto }: Props) {
  const [connected, setConnected] = useState(false)
  const [categories, setCategories] = useState<string[]>([])
  const [marketplaceCategory, setMarketplaceCategory] = useState('')
  const [modo, setModo] = useState<MarketplaceMode>('producto')
  const [idVariante, setIdVariante] = useState<number | null>(null)
  const [preview, setPreview] = useState<MarketplacePreview | null>(null)
  const [status, setStatus] = useState<MarketplaceAgentStatus>(idleStatus)
  const [error, setError] = useState('')
  const [loadingCategories, setLoadingCategories] = useState(true)
  const [loadingPreview, setLoadingPreview] = useState(false)
  const [preparing, setPreparing] = useState(false)
  const [descripcionManual, setDescripcionManual] = useState<string | null>(null)
  const [avisoDatosCambiaron, setAvisoDatosCambiaron] = useState(false)
  const [preparadas, setPreparadas] = useState<Map<number, string>>(() =>
    leerVariantesPreparadas(producto.idProducto),
  )
  const pollTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const mountedRef = useRef(false)
  const operationRef = useRef(0)
  const pollingRef = useRef(false)
  const pollStartedAtRef = useRef(0)
  const autoDescripcionRef = useRef('')
  const loadControllerRef = useRef<AbortController | null>(null)
  const previewControllerRef = useRef<AbortController | null>(null)
  const pollControllerRef = useRef<AbortController | null>(null)
  const prepareControllerRef = useRef<AbortController | null>(null)

  const {
    payload,
    variantesActivas,
    varianteSeleccionada,
    idVarianteSeleccionada,
    tienePreciosAlternativos,
    isLoading: loadingProducto,
    isError: errorProducto,
    error: errorCargaProducto,
    sinVariantesActivas,
    sinVarianteSeleccionada,
    sinLista,
    sinPresentacion,
    sinPrecio,
  } = useMarketplaceProducto({ producto, modo, idVariante })

  const variantesPreparadas = variantesActivas.filter((variante) =>
    preparadas.has(variante.idVariante),
  )
  const varianteYaPreparada =
    idVarianteSeleccionada !== null && preparadas.has(idVarianteSeleccionada)
  const agentBusy = preparing || status.status === 'preparing' || status.status === 'ready'
  const bloqueoProducto =
    sinVariantesActivas || sinVarianteSeleccionada || sinLista || sinPresentacion || sinPrecio
  const textoDescripcion = descripcionManual ?? preview?.description ?? ''
  const descripcionValida =
    textoDescripcion.trim().length > 0 &&
    textoDescripcion.length <= MAX_MARKETPLACE_DESCRIPTION
  const puedePreparar =
    connected &&
    Boolean(marketplaceCategory) &&
    Boolean(preview) &&
    !agentBusy &&
    !loadingPreview &&
    !bloqueoProducto &&
    descripcionValida

  useEffect(() => {
    guardarVariantesPreparadas(producto.idProducto, preparadas)
  }, [producto.idProducto, preparadas])

  const marcarPreparada = useCallback((id: number) => {
    const marcaTiempo = new Date().toISOString()
    setPreparadas((prev) => {
      const next = new Map(prev)
      next.set(id, marcaTiempo)
      return next
    })
  }, [])

  const desmarcarPreparada = useCallback((id: number) => {
    setPreparadas((prev) => {
      if (!prev.has(id)) return prev
      const next = new Map(prev)
      next.delete(id)
      return next
    })
  }, [])

  const limpiarPreparadas = useCallback(() => {
    setPreparadas(new Map())
  }, [])

  const clearPolling = useCallback(() => {
    pollingRef.current = false
    if (pollTimer.current) clearTimeout(pollTimer.current)
    pollTimer.current = null
    pollControllerRef.current?.abort()
    pollControllerRef.current = null
  }, [])

  const pollStatusRef = useRef<() => Promise<void>>(async () => undefined)

  const schedulePoll = useCallback((delay = 1_000) => {
    if (!mountedRef.current || !pollingRef.current) return
    if (pollTimer.current) clearTimeout(pollTimer.current)
    pollTimer.current = setTimeout(() => {
      pollTimer.current = null
      void pollStatusRef.current()
    }, delay)
  }, [])

  const pollStatus = useCallback(async (): Promise<void> => {
    if (!mountedRef.current || !pollingRef.current) return
    if (Date.now() - pollStartedAtRef.current > POLL_MAX_MS) {
      pollingRef.current = false
      setPreparing(false)
      setError(
        'La preparación sigue abierta en Brave después de 10 minutos. Revisa Brave y recarga la pestaña si es necesario.',
      )
      return
    }

    pollControllerRef.current?.abort()
    const controller = new AbortController()
    pollControllerRef.current = controller
    try {
      const nextStatus = await getMarketplaceStatus(controller.signal)
      if (
        !mountedRef.current ||
        !pollingRef.current ||
        controller.signal.aborted ||
        pollControllerRef.current !== controller
      ) {
        return
      }
      setStatus(nextStatus)
      if (nextStatus.status === 'error' && nextStatus.idVariante !== undefined) {
        desmarcarPreparada(nextStatus.idVariante)
      }
      if (nextStatus.status === 'preparing') {
        setPreparing(true)
        schedulePoll(1_000)
        return
      }
      if (nextStatus.status === 'ready') {
        setPreparing(false)
        schedulePoll(2_500)
        return
      }
      pollingRef.current = false
      setPreparing(false)
      if (nextStatus.status === 'error') {
        setError(nextStatus.message ?? 'No se pudo preparar Facebook.')
      }
    } catch (requestError) {
      if (!mountedRef.current || controller.signal.aborted || isAbortError(requestError)) return
      pollingRef.current = false
      setPreparing(false)
      setConnected(false)
      setError(messageFor(requestError))
    } finally {
      if (pollControllerRef.current === controller) pollControllerRef.current = null
    }
  }, [desmarcarPreparada, schedulePoll])

  useEffect(() => {
    pollStatusRef.current = pollStatus
  }, [pollStatus])

  const iniciarPolling = useCallback(() => {
    if (!mountedRef.current) return
    pollingRef.current = true
    pollStartedAtRef.current = Date.now()
    schedulePoll(1_000)
  }, [schedulePoll])

  function restablecerDescripcion() {
    setDescripcionManual(null)
    setAvisoDatosCambiaron(false)
    autoDescripcionRef.current = preview?.description ?? ''
  }

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      operationRef.current += 1
      clearPolling()
      loadControllerRef.current?.abort()
      previewControllerRef.current?.abort()
      prepareControllerRef.current?.abort()
    }
  }, [clearPolling])

  useEffect(() => {
    let cancelled = false
    const controller = new AbortController()
    const operation = ++operationRef.current
    loadControllerRef.current?.abort()
    loadControllerRef.current = controller

    const load = async () => {
      setLoadingCategories(true)
      try {
        await getMarketplaceHealth(controller.signal)
        const [categoryResponse, nextStatus] = await Promise.all([
          getMarketplaceCategories(controller.signal),
          getMarketplaceStatus(controller.signal),
        ])
        if (
          cancelled ||
          !mountedRef.current ||
          controller.signal.aborted ||
          operation !== operationRef.current
        ) {
          return
        }
        setConnected(true)
        setCategories(categoryResponse.categories)
        setStatus(nextStatus)
        if (nextStatus.status === 'preparing' || nextStatus.status === 'ready') {
          setPreparing(nextStatus.status === 'preparing')
          if (nextStatus.idVariante !== undefined) marcarPreparada(nextStatus.idVariante)
          iniciarPolling()
        } else if (nextStatus.status === 'error') {
          setPreparing(false)
          setError(nextStatus.message ?? 'No se pudo preparar Facebook.')
          if (nextStatus.idVariante !== undefined) desmarcarPreparada(nextStatus.idVariante)
        }
      } catch (requestError) {
        if (
          cancelled ||
          !mountedRef.current ||
          controller.signal.aborted ||
          operation !== operationRef.current
        ) {
          return
        }
        setConnected(false)
        setCategories([])
        setStatus(idleStatus)
        setError(messageFor(requestError))
      } finally {
        if (!cancelled && mountedRef.current && !controller.signal.aborted) {
          setLoadingCategories(false)
        }
      }
    }

    void load()

    return () => {
      cancelled = true
      if (loadControllerRef.current === controller) loadControllerRef.current = null
      controller.abort()
      prepareControllerRef.current?.abort()
      prepareControllerRef.current = null
      if (mountedRef.current) setPreparing(false)
      clearPolling()
    }
  }, [
    producto.idProducto,
    marcarPreparada,
    desmarcarPreparada,
    iniciarPolling,
    clearPolling,
  ])

  useEffect(() => {
    let cancelled = false
    previewControllerRef.current?.abort()
    if (!connected || !marketplaceCategory || !payload || bloqueoProducto) {
      if (mountedRef.current) {
        setPreview(null)
        setLoadingPreview(false)
      }
      return () => {
        cancelled = true
      }
    }

    const controller = new AbortController()
    previewControllerRef.current = controller
    const loadPreview = async () => {
      setLoadingPreview(true)
      setError('')
      if (mountedRef.current) setPreview(null)
      try {
        const nextPreview = await getMarketplacePreview(
          payload,
          marketplaceCategory,
          controller.signal,
        )
        if (!cancelled && mountedRef.current && !controller.signal.aborted) {
          setPreview(nextPreview)
        }
      } catch (requestError) {
        if (
          cancelled ||
          isAbortError(requestError) ||
          !mountedRef.current ||
          controller.signal.aborted
        ) {
          return
        }
        setPreview(null)
        setError(messageFor(requestError))
      } finally {
        if (
          !cancelled &&
          mountedRef.current &&
          previewControllerRef.current === controller
        ) {
          setLoadingPreview(false)
        }
      }
    }

    void loadPreview()

    return () => {
      cancelled = true
      if (previewControllerRef.current === controller) previewControllerRef.current = null
      controller.abort()
    }
  }, [connected, marketplaceCategory, payload, bloqueoProducto])

  useEffect(() => {
    const auto = preview?.description ?? ''
    if (!auto) return
    if (
      descripcionManual !== null &&
      autoDescripcionRef.current &&
      autoDescripcionRef.current !== auto
    ) {
      setAvisoDatosCambiaron(true)
    }
    autoDescripcionRef.current = auto
  }, [preview?.description, descripcionManual])

  const prepare = async () => {
    if (!marketplaceCategory || !payload || !mountedRef.current || !descripcionValida) return
    clearPolling()
    setError('')
    setPreparing(true)
    const controller = new AbortController()
    const operation = operationRef.current
    prepareControllerRef.current?.abort()
    prepareControllerRef.current = controller
    try {
      const nextStatus = await prepareMarketplace(
        payload,
        marketplaceCategory,
        textoDescripcion.trim(),
        controller.signal,
      )
      if (
        !mountedRef.current ||
        controller.signal.aborted ||
        operation !== operationRef.current ||
        prepareControllerRef.current !== controller
      ) {
        return
      }
      setStatus(nextStatus)
      const idPreparada =
        nextStatus.idVariante ?? (payload.modo === 'variante' ? payload.idVariante : undefined)
      if (idPreparada !== undefined) marcarPreparada(idPreparada)
      iniciarPolling()
    } catch (requestError) {
      if (!mountedRef.current || controller.signal.aborted || isAbortError(requestError)) return
      setPreparing(false)
      setError(messageFor(requestError))
    } finally {
      if (prepareControllerRef.current === controller) prepareControllerRef.current = null
    }
  }

  const cambiarModo = (value: string) => {
    setModo(value === 'variante' ? 'variante' : 'producto')
  }

  const cambiarVariante = (value: string) => {
    const id = Number(value)
    setIdVariante(Number.isInteger(id) && id > 0 ? id : null)
  }

  return (
    <section className="mx-auto max-w-6xl space-y-6 py-1" aria-labelledby="marketplace-producto-titulo">
      <div className="flex flex-col gap-3 border-b border-gray-700 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">Canal local</p>
          <h2 id="marketplace-producto-titulo" className="mt-1 text-xl font-semibold text-gray-100">Marketplace</h2>
          <p className="mt-1 text-sm text-gray-400">Prepara este producto en Brave y detente antes de publicar.</p>
        </div>
        <AgentBadge connected={connected} />
      </div>

      {!connected && (
        <Alert type="warning" icon={<HiExclamationCircle />}>
          <p className="font-semibold">Agente Marketplace no disponible.</p>
          <p className="mt-1 font-mono text-xs">cd marketplace-automation && npm run server</p>
        </Alert>
      )}

      {error && <Alert type="danger" icon={<HiExclamationCircle />}>{error}</Alert>}

      {errorProducto && (
        <Alert type="danger" icon={<HiExclamationCircle />}>
          {mensajeErrorApi(errorCargaProducto, 'No se pudieron cargar las variantes, precios y atributos del producto.')}
        </Alert>
      )}

      {loadingProducto && !errorProducto && (
        <p className="text-sm text-gray-400">Cargando variantes, precios y atributos del producto...</p>
      )}

      {sinVariantesActivas && (
        <Alert type="warning" icon={<HiExclamationCircle />}>
          El producto no tiene variantes activas. Activa al menos una variante para preparar Marketplace.
        </Alert>
      )}

      {sinVarianteSeleccionada && (
        <Alert type="warning" icon={<HiExclamationCircle />}>
          Selecciona una variante activa para continuar.
        </Alert>
      )}

      {sinLista && (
        <Alert type="warning" icon={<HiExclamationCircle />}>
          {modo === 'variante'
            ? 'La lista de precios de la variante no está disponible o activa.'
            : 'La lista de precios principal no está disponible o activa.'}
        </Alert>
      )}

      {sinPresentacion && (
        <Alert type="warning" icon={<HiExclamationCircle />}>
          El producto no tiene presentaciones activas para Marketplace.
        </Alert>
      )}

      {sinPrecio && (
        <Alert type="warning" icon={<HiExclamationCircle />}>
          {modo === 'variante'
            ? 'La presentación mínima no tiene precio en la lista de precios de la variante. No se usará el precio de la lista principal.'
            : 'La presentación mínima no tiene precio en la lista de precios principal.'}
        </Alert>
      )}

      {status.status === 'preparing' && (
        <Alert type="info" icon={<HiExclamationCircle />}>
          Preparando el formulario en Brave. La publicación seguirá siendo manual.
        </Alert>
      )}

      {status.status === 'ready' && (
        <Alert type="success" icon={<HiCheckCircle />}>
          <p className="font-semibold">Facebook está listo.</p>
          <p className="mt-1">Revisa Brave y pulsa Publicar manualmente. Esta pantalla nunca pulsa Publicar.</p>
        </Alert>
      )}

      <Card variant="admin" padding="md" className="max-w-2xl space-y-4">
        <div>
          <label htmlFor="marketplace-category" className="text-sm font-semibold text-gray-100">Categoría Facebook</label>
          {loadingCategories ? (
            <p className="mt-2 text-sm text-gray-400">Cargando categorías...</p>
          ) : (
            <>
              <select
                id="marketplace-category"
                value={marketplaceCategory}
                onChange={(event) => setMarketplaceCategory(event.target.value)}
                disabled={!connected || agentBusy}
                className="mt-2 block w-full rounded-lg border border-gray-600 bg-gray-900 px-3 py-2.5 text-sm text-gray-100 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">Selecciona una categoría</option>
                {categories.map((category) => <option key={category} value={category}>{category}</option>)}
              </select>
              {!marketplaceCategory && connected && <p className="mt-2 text-xs text-gray-400">Selecciona una categoría de Facebook.</p>}
            </>
          )}
        </div>

        <div>
          <label htmlFor="marketplace-modo" className="text-sm font-semibold text-gray-100">Modo de publicación</label>
          <select
            id="marketplace-modo"
            value={modo}
            onChange={(event) => cambiarModo(event.target.value)}
            disabled={!connected || agentBusy || loadingProducto || sinVariantesActivas}
            className="mt-2 block w-full rounded-lg border border-gray-600 bg-gray-900 px-3 py-2.5 text-sm text-gray-100 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <option value="producto">Producto completo</option>
            <option value="variante">Variante específica</option>
          </select>
        </div>

        {modo === 'variante' && (
          <div>
            <label htmlFor="marketplace-variante" className="text-sm font-semibold text-gray-100">Variante</label>
            <select
              id="marketplace-variante"
              value={idVarianteSeleccionada ?? ''}
              onChange={(event) => cambiarVariante(event.target.value)}
              disabled={!connected || agentBusy || loadingProducto || variantesActivas.length === 0}
              className="mt-2 block w-full rounded-lg border border-gray-600 bg-gray-900 px-3 py-2.5 text-sm text-gray-100 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="">Selecciona una variante</option>
              {variantesActivas.map((variante) => (
                <option key={variante.idVariante} value={variante.idVariante}>
                  {variante.sku} — {variante.valor ?? 'Presentación única'}
                  {preparadas.has(variante.idVariante) ? ' (preparada)' : ''}
                </option>
              ))}
            </select>
            {varianteYaPreparada && varianteSeleccionada && (
              <div data-testid="marketplace-prepared-warning" className="mt-3">
                <Alert type="warning" icon={<HiExclamationCircle />}>
                  <p className="font-semibold">Esta variante ya fue preparada en esta sesión.</p>
                  <p className="mt-1">Verifica Facebook antes de volver a prepararla para evitar duplicados.</p>
                </Alert>
              </div>
            )}
            {variantesPreparadas.length > 0 && (
              <div data-testid="marketplace-prepared-list" className="mt-3 rounded-lg border border-gray-700 bg-gray-900/40 p-3 text-xs text-gray-300">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-gray-100">Preparadas en esta sesión</p>
                  <button
                    type="button"
                    onClick={limpiarPreparadas}
                    className="text-primary-light underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    Limpiar marcas
                  </button>
                </div>
                <ul className="mt-2 space-y-1">
                  {variantesPreparadas.map((variante) => {
                    const marcaTiempo = preparadas.get(variante.idVariante)
                    return (
                      <li key={variante.idVariante} className="flex flex-wrap items-center gap-2">
                        <HiCheckCircle className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                        <span>{variante.sku} — {variante.valor ?? 'Presentación única'}</span>
                        {marcaTiempo && <span className="text-gray-500">{new Date(marcaTiempo).toLocaleTimeString()}</span>}
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </div>
        )}
      </Card>

      {loadingPreview && <Card variant="admin" padding="lg"><p className="text-sm text-gray-400">Actualizando vista previa...</p></Card>}

      {!loadingPreview && preview ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,0.65fr)]">
          <Card variant="admin" padding="lg" className="space-y-6">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Título Marketplace</p>
              <h3 data-testid="marketplace-preview-title" className="mt-1 font-display text-2xl font-semibold text-white">{preview.title}</h3>
              <p className="mt-3 text-xs font-medium uppercase tracking-wide text-gray-500">Precio Marketplace</p>
              <p data-testid="marketplace-preview-price" className="mt-1 text-xl font-bold text-primary-light">Bs. {preview.price.toFixed(2)}</p>
              {tienePreciosAlternativos && modo === 'producto' && <p className="mt-2 text-xs text-amber-200">Algunas variantes tienen precios diferentes.</p>}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <PreviewField label="Categoría Web7" value={producto.categoria.nombre} />
              <PreviewField label="Categoría Facebook" value={preview.category} />
              <PreviewField label="Condición" value={preview.condition} />
              <PreviewField label="SKU" value={preview.sku} testId="marketplace-preview-sku" />
              <PreviewField
                label="Presentación"
                value={`${preview.presentationName} · mínimo ${preview.minimumPurchaseUnits ?? preview.unitsPerPresentation} ${(preview.minimumPurchaseUnits ?? preview.unitsPerPresentation) === 1 ? 'unidad' : 'unidades'}`}
                testId="marketplace-preview-presentation"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <PreviewList label="Colores" values={preview.colors} />
              <PreviewList label="Tamaños" values={preview.sizes} />
              <PreviewList label="Materiales" values={preview.materials} />
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="marketplace-descripcion" className="text-xs font-medium uppercase tracking-wide text-gray-500">Descripción final</label>
                <span data-testid="marketplace-description-counter" className="text-xs text-gray-500">{textoDescripcion.length} / {MAX_MARKETPLACE_DESCRIPTION}</span>
              </div>
              <textarea
                id="marketplace-descripcion"
                data-testid="marketplace-description"
                value={textoDescripcion}
                onChange={(event) => setDescripcionManual(event.target.value)}
                maxLength={MAX_MARKETPLACE_DESCRIPTION}
                rows={12}
                disabled={agentBusy}
                className="mt-2 block w-full rounded-lg border border-gray-700 bg-gray-900/60 px-3 py-2.5 text-sm leading-6 text-gray-200 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-70"
              />
              {avisoDatosCambiaron && (
                <Alert type="warning" icon={<HiExclamationCircle />} className="mt-3">
                  <p>Los datos cambiaron y la descripción automática es distinta.</p>
                  <button
                    type="button"
                    onClick={restablecerDescripcion}
                    disabled={agentBusy}
                    className="mt-2 font-semibold text-primary-light underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Regenerar descripción
                  </button>
                </Alert>
              )}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-gray-500">Se enviará este texto tal cual al agente.</p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={restablecerDescripcion}
                  disabled={descripcionManual === null || agentBusy}
                  data-testid="marketplace-description-reset"
                >
                  Restablecer a automática
                </Button>
              </div>
              {!textoDescripcion.trim() && <p className="mt-2 text-xs text-red-400">La descripción no puede estar vacía.</p>}
            </div>
          </Card>

          <div className="space-y-6">
            <Card variant="admin" padding="md">
              <div className="flex items-center gap-2 text-gray-100"><HiPhotograph className="h-5 w-5 text-primary-light" /><h3 className="font-semibold">Imágenes a enviar</h3></div>
              <div data-testid="marketplace-images" className="mt-4 grid grid-cols-2 gap-3">
                {preview.images.map((image, index) => (
                  <img
                    key={image}
                    src={image.startsWith("blob:") || image.startsWith("data:") ? image : cloudinaryUrl(image, "w_320,q_auto,f_auto")}
                    alt={`${preview.title} ${index + 1}`}
                    loading="lazy"
                    decoding="async"
                    className="aspect-square w-full rounded-lg border border-gray-700 object-cover"
                  />
                ))}
              </div>
              {!preview.images.length && <p className="mt-3 text-sm text-gray-400">Este producto no tiene imágenes para enviar.</p>}
            </Card>

            <Card variant="admin" padding="md">
              <h3 className="font-semibold text-gray-100">Etiquetas Facebook</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {preview.tags.map((tag) => <span key={tag} className="rounded-full bg-primary/15 px-3 py-1 text-xs font-medium text-primary-light">{tag}</span>)}
              </div>
            </Card>
          </div>
        </div>
      ) : !loadingPreview && !loadingProducto && !errorProducto && connected && marketplaceCategory && payload && !bloqueoProducto ? (
        <Card variant="admin" padding="lg"><p className="text-sm text-gray-400">No se pudo generar la vista previa con esa categoría.</p></Card>
      ) : null}

      {preview &&
        (preview.unitsPerPresentation > 1 ||
          (preview.minimumPurchaseUnits ?? preview.unitsPerPresentation) > 1) && (
        <div data-testid="marketplace-units-warning" className="max-w-3xl">
          <Alert type="warning" icon={<HiExclamationCircle />}>
            <p className="font-semibold">Precio de la presentación mínima.</p>
            <p className="mt-1">
              Se publicará Bs. {preview.price.toFixed(2)} por “{preview.presentationName}”
              {preview.unitsPerPresentation > 1
                ? ` (${preview.unitsPerPresentation} unidades por paquete)`
                : ` (mínimo ${preview.minimumPurchaseUnits ?? preview.unitsPerPresentation} ${(preview.minimumPurchaseUnits ?? preview.unitsPerPresentation) === 1 ? 'unidad' : 'unidades'})`}.
            </p>
          </Alert>
        </div>
      )}

      <div className="max-w-md">
        <Button
          className="w-full"
          size="lg"
          onClick={prepare}
          loading={preparing}
          disabled={!puedePreparar}
          data-testid="marketplace-prepare"
        >
          {status.status === 'ready'
            ? 'Facebook listo para revisar'
            : status.status === 'preparing' || preparing
              ? 'Preparando en Facebook...'
              : 'Preparar en Facebook'}
        </Button>
        {!marketplaceCategory && connected && <p className="mt-2 text-center text-xs text-gray-400">Selecciona una categoría de Facebook para continuar.</p>}
        {bloqueoProducto && <p className="mt-2 text-center text-xs text-amber-200">Corrige los avisos anteriores antes de preparar.</p>}
        <p className="mt-3 text-center text-xs leading-5 text-gray-500">Se abrirá Brave, se completará el formulario y se llegará a “Publicar en más lugares”. Publicar seguirá siendo manual.</p>
      </div>
    </section>
  )
}

function AgentBadge({ connected }: { connected: boolean }) {
  return (
    <span data-testid="marketplace-agent-badge" className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${connected ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'border-gray-600 bg-gray-800 text-gray-400'}`}>
      <span className={`h-2 w-2 rounded-full ${connected ? 'bg-emerald-400' : 'bg-gray-500'}`} />
      {connected ? 'Agente Marketplace conectado' : 'Agente no conectado'}
    </span>
  )
}

function PreviewField({ label, value, testId }: { label: string; value: string; testId?: string }) {
  return <div data-testid={testId} className="rounded-lg border border-gray-700 bg-gray-900/40 p-3"><p className="text-xs text-gray-500">{label}</p><p className="mt-1 break-words text-sm font-medium text-gray-100">{value}</p></div>
}

function PreviewList({ label, values }: { label: string; values: string[] }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
      {values.length > 0 ? (
        <ul className="mt-2 space-y-1 text-sm text-gray-200">{values.map((value) => <li key={value}>• {value}</li>)}</ul>
      ) : (
        <p className="mt-2 text-sm text-gray-500">No especificado</p>
      )}
    </div>
  )
}
