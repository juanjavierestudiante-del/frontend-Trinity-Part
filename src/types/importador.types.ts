export type EstadoBorrador = 'idle' | 'thinking' | 'error';

export type ModoTrabajoImportador = 'new' | 'reference' | 'existing-copy';

export interface ProductoOpcionImportador {
  idProducto: number;
  nombre: string;
  slug: string;
  categoria: {
    idCategoria: number;
    nombre: string;
    slug: string;
  };
  atributoPrincipal: string | null;
}

export interface SnapshotImagenImportador {
  idImagen: number;
  url: string;
  principal: boolean;
  ordenImagen: number;
  estado?: string;
}

export interface SnapshotAtributoSecundarioImportador {
  idAtributo: number;
  nombre: string;
  tipo?: string;
  unidad?: string | null;
  tipoVisualizacion?: string;
  valor?: string | number | boolean | null;
  valorTexto?: string | null;
  valorNumero?: string | null;
  valorBooleano?: boolean | null;
  orden?: number;
  estado?: string;
}

export interface SnapshotVarianteImportador {
  idVariante: number;
  idValor: number | null;
  valor: string | null;
  idMarca?: number | null;
  marca?: string | null;
  sku?: string;
  codigoBarras?: string | null;
  peso?: string | null;
  estado?: string;
  inventario?: {
    stockActual: number;
    stockMinimo: number;
    stockMaximo: number | null;
  } | null;
  imagenes?: SnapshotImagenImportador[];
}

export interface SnapshotPresentacionPrecioImportador {
  idPrecio: number;
  idListaPrecio: number;
  precioComercial?: string;
  precioUnitario: string;
  estado?: string;
}

export interface SnapshotPresentacionImportador {
  idPresentacion: number;
  nombre: string;
  unidadesReferencia?: number;
  minimo?: number;
  salto?: number;
  principal?: boolean;
  orden?: number;
  estado?: string;
  precios?: SnapshotPresentacionPrecioImportador[];
}

export interface SnapshotListaPrecioImportador {
  idListaPrecio: number;
  nombre: string;
  orden?: number;
  estado?: string;
  principal?: boolean;
}

export interface SnapshotProductoImportador {
  idProducto: number;
  nombre: string;
  slug: string;
  estado: string;
  descripcionCorta?: string | null;
  descripcion?: string | null;
  destacado?: boolean;
  rating?: string | null;
  metaTitulo?: string | null;
  metaDescripcion?: string | null;
  categoria?: {
    idCategoria: number;
    nombre: string;
    slug: string;
    estado?: string;
  };
  atributoPrincipal?: {
    idAtributo: number;
    nombre: string;
    tipo?: string;
    unidad?: string | null;
    tipoVisualizacion?: string;
    estado?: string;
  } | null;
  atributos?: SnapshotAtributoSecundarioImportador[];
  variantes?: SnapshotVarianteImportador[];
  presentaciones?: SnapshotPresentacionImportador[];
  listasPrecio?: SnapshotListaPrecioImportador[];
  imagenes?: SnapshotImagenImportador[];
  capturadoEn?: string;
}

export type RolMensaje = 'user' | 'assistant' | 'system';

export interface OpenCodeStatus {
  enabled: boolean;
  managed: boolean;
  connected: boolean;
  starting: boolean;
  version: string | null;
  agent: string;
  model: string;
  modelAvailable: boolean;
  vision: boolean;
  workspaceName: string;
  lastError: string | null;
}

export interface AdjuntoBorrador {
  id: string;
  originalName: string;
  mime: string;
  size: number;
  storedName: string;
  createdAt: string;
}

export interface MensajeBorrador {
  id: string;
  role: RolMensaje;
  text: string;
  createdAt: string;
  attachmentIds: string[];
  runId?: string;
  error?: string | null;
}

export interface PropuestaBorrador {
  id: string;
  text: string;
  createdAt: string;
}

export type ProposalStatus =
  | 'proposed'
  | 'accepted'
  | 'rejected'
  | 'edited'
  | 'needs_confirmation';
export type ProposalConfidence = 'high' | 'medium' | 'low' | 'unknown';
export type ProposalSource =
  | 'user_input'
  | 'image_analysis'
  | 'catalog'
  | 'agent_inference';
export type ProposalType = 'TEXTO' | 'NUMERO' | 'BOOLEANO' | 'unknown';
export type ProposalMergeStatus = 'new' | 'updated' | 'conflict' | 'unchanged';
export type ProposalValue = string | number | boolean | null;
export type ProposalRegenerationScope =
  | 'all'
  | 'product'
  | 'attributes'
  | 'variants'
  | 'colors'
  | 'presentations';
export type ProposalQuality =
  | 'inferred'
  | 'suggested'
  | 'accepted'
  | 'edited'
  | 'rejected';

export interface ProposalCategorySuggestion {
  name: string | null;
  slug: string | null;
  idCategoria: number | null;
  reason: string | null;
}

export interface ProposalCategory {
  name: string | null;
  slug: string | null;
  idCategoria: number | null;
  exists: boolean;
  status: ProposalStatus;
  mergeStatus: ProposalMergeStatus;
  reason: string | null;
  dependency: ProposalCategoryDependency | null;
  source?: ProposalSource;
  pendingSuggestion?: ProposalCategorySuggestion | null;
}

export interface ProposalCategoryDependency {
  attributeName: string;
  expectedValue: string;
  satisfied: boolean;
  reason: string;
}

export interface ProposalProductSuggestion {
  name: string | null;
  shortDescription: string | null;
  brand?: string | null;
  description?: string | null;
  category: ProposalCategory;
  reason: string;
}

export interface ProposalProduct {
  name: string | null;
  shortDescription: string | null;
  editedName: string | null;
  editedShortDescription: string | null;
  brand?: string | null;
  editedBrand?: string | null;
  description?: string | null;
  editedDescription?: string | null;
  source?: ProposalSource;
  confidence?: ProposalConfidence;
  category: ProposalCategory;
  reason: string;
  status: ProposalStatus;
  mergeStatus: ProposalMergeStatus;
  pendingSuggestion: ProposalProductSuggestion | null;
}

export interface ProposalVariantAxisSuggestion {
  attributeName: string | null;
  noVariantsConfirmed: boolean;
  reason: string;
}

export interface ProposalVariantAxis {
  attributeName: string | null;
  attributeExists: boolean;
  catalogAttributeId: number | null;
  noVariantsConfirmed?: boolean;
  source?: ProposalSource;
  confidence?: ProposalConfidence;
  reason: string;
  status: ProposalStatus;
  mergeStatus: ProposalMergeStatus;
  pendingSuggestion?: ProposalVariantAxisSuggestion | null;
}

export interface ProposalAttribute {
  id: string;
  name: string;
  value: ProposalValue;
  type: ProposalType;
  status: ProposalStatus;
  confidence: ProposalConfidence;
  source: ProposalSource;
  reason: string;
  existing: boolean;
  attributeExists: boolean;
  valueExists: boolean;
  attributeActive: boolean;
  valueActive: boolean;
  catalogAttributeId: number | null;
  catalogValueId: number | null;
  catalogAttributeName: string | null;
  typeMismatch: boolean;
  editedName: string | null;
  editedValue: ProposalValue;
  pendingSuggestion: ProposalAttributeSuggestion | null;
  mergeStatus: ProposalMergeStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ProposalAttributeSuggestion {
  name: string;
  value: ProposalValue;
  type: ProposalType;
  reason: string;
  confidence: ProposalConfidence;
  source: ProposalSource;
}

export interface ProposalDifferentiator {
  attribute: string;
  value: ProposalValue;
  attributeExists: boolean;
  valueExists: boolean;
  catalogAttributeId: number | null;
  catalogValueId: number | null;
  typeMismatch: boolean;
}

export interface ProposalVariantSuggestion {
  name: string;
  differentiators: ProposalDifferentiator[];
  reason: string;
  order?: number;
}

export interface ProposalVariant {
  id: string;
  name: string;
  differentiators: ProposalDifferentiator[];
  reason: string;
  status: ProposalStatus;
  mergeStatus: ProposalMergeStatus;
  complete: boolean;
  missing: string[];
  editedName: string | null;
  editedDifferentiators: ProposalDifferentiator[] | null;
  pendingSuggestion: ProposalVariantSuggestion | null;
  order?: number;
  source?: ProposalSource;
  confidence?: ProposalConfidence;
  createdAt: string;
  updatedAt: string;
}

export interface ProposalPresentationSuggestion {
  name: string;
  unitsReference: number | null;
  minimum: number | null;
  step: number | null;
  order?: number;
  principal?: boolean;
  reason: string;
}

export interface ProposalPresentation {
  id: string;
  name: string;
  unitsReference: number | null;
  minimum: number | null;
  step: number | null;
  reason: string;
  status: ProposalStatus;
  mergeStatus: ProposalMergeStatus;
  complete: boolean;
  missing: string[];
  order?: number;
  principal?: boolean;
  source?: ProposalSource;
  confidence?: ProposalConfidence;
  pendingSuggestion?: ProposalPresentationSuggestion | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProposalUnknown {
  id: string;
  field: string;
  reason: string;
  status: 'unknown' | 'needs_confirmation';
  relatedFields: string[];
}

export interface ProposalValidation {
  valid: boolean;
  errors: string[];
  warnings: string[];
  checkedAt: string;
}

export interface StructuredProposal {
  schemaVersion: '1.0';
  generatedAt: string;
  sourceMessageId: string | null;
  product: ProposalProduct;
  variantAxis: ProposalVariantAxis;
  attributes: ProposalAttribute[];
  variants: ProposalVariant[];
  presentations: ProposalPresentation[];
  unknowns: ProposalUnknown[];
  validation: ProposalValidation;
}

export interface ImportadorProposalMeta {
  schemaVersion: string;
  lastGeneratedAt: string | null;
  lastSourceMessageId: string | null;
  lastError: string | null;
  lastWarnings: string[];
  attempts: number;
}

export interface ProposalDecisionHistoryEntry {
  id: string;
  at: string;
  action: string;
  section: string;
  entityId?: string | null;
  status?: ProposalStatus | string | null;
  detail?: string | null;
}

export interface FichaApprovalActor {
  idUsuario: number;
  email: string;
}

export interface FichaApprovalState {
  status: 'not_approved' | 'approved' | 'outdated';
  currentSnapshotId: string | null;
  approvedFingerprint: string | null;
  approvedAt: string | null;
  approvedBy: FichaApprovalActor | null;
}

export interface FichaSnapshot {
  id: string;
  preparationId: string;
  version: number;
  fingerprint: string;
  createdAt: string;
  approvedBy: FichaApprovalActor;
  status: 'approved';
  ficha: StructuredProposal;
  canonicalData: unknown;
}

export type FichaQualityCounts = Record<ProposalQuality, number>;

export interface FichaQualityItem {
  key: string;
  section:
    | 'product'
    | 'category'
    | 'variantAxis'
    | 'attributes'
    | 'variants'
    | 'presentations'
    | 'unknowns';
  entityId: string | null;
  label: string;
  quality: ProposalQuality;
  source: ProposalSource | null;
  reason: string | null;
  status: string;
}

export interface FichaQualitySummary {
  counts: FichaQualityCounts;
  items: FichaQualityItem[];
  hasInferred: boolean;
  hasSuggested: boolean;
}

export interface FichaCompleteness {
  status: 'incomplete' | 'complete';
  missing: string[];
  blockers: string[];
  critical: {
    productName: boolean;
    category: boolean;
    variantAxis: boolean;
    variants: boolean;
    presentations: boolean;
  };
}

export interface FichaApprovalInfo {
  status: 'not_approved' | 'approved' | 'outdated';
  currentFingerprint: string | null;
  snapshotId: string | null;
  approvedFingerprint: string | null;
  approvedAt: string | null;
  approvedBy: FichaApprovalActor | null;
  canApprove: boolean;
  blockingReasons: string[];
}

export interface FichaPreparationState {
  status: 'draft' | 'ready_for_approval' | 'approved' | 'outdated';
  hasProposal: boolean;
  isEditable: boolean;
}

export interface FichaState {
  completeness: FichaCompleteness;
  quality: FichaQualitySummary;
  approval: FichaApprovalInfo;
  preparation: FichaPreparationState;
}

export interface Borrador {
  id: string;
  name: string;
  initialMessage: string;
  workMode?: ModoTrabajoImportador;
  referenceProduct?: SnapshotProductoImportador | null;
  originalProduct?: SnapshotProductoImportador | null;
  status: EstadoBorrador;
  createdAt: string;
  updatedAt: string;
  revision: number;
  sessionId: string | null;
  sessionAgent: string;
  sessionModel: string;
  sessionRebuilt: boolean;
  messages: MensajeBorrador[];
  attachments: AdjuntoBorrador[];
  proposals: PropuestaBorrador[];
  structuredProposal: StructuredProposal | null;
  proposalMeta: ImportadorProposalMeta;
  fichaApproval?: FichaApprovalState;
  approvedSnapshots?: FichaSnapshot[];
  decisionHistory?: ProposalDecisionHistoryEntry[];
  fichaState?: FichaState;
  activeRunId: string | null;
  lastError: string | null;
  publishedProductId?: number | null;
  publishedAt?: string | null;
  publishedBy?: string | null;
}

export interface BorradorResumen {
  id: string;
  name: string;
  status: EstadoBorrador;
  workMode?: ModoTrabajoImportador;
  selectedProductName?: string | null;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  attachmentCount: number;
  hasSession: boolean;
  approvalStatus?: FichaApprovalState['status'];
  publishedProductId?: number | null;
}

export interface RunBorrador {
  id: string;
  draftId: string;
  status: 'running' | 'done' | 'error' | 'cancelled';
  startedAt: string;
  finishedAt: string | null;
  error: string | null;
}

export interface CrearBorradorBody {
  name: string;
  initialMessage: string;
  mode?: ModoTrabajoImportador;
  productId?: number;
}

export interface ActualizarBorradorBody {
  name?: string;
  initialMessage?: string;
  revision: number;
}

export interface EnviarMensajeBody {
  text: string;
  attachmentIds?: string[];
}

export interface ActualizarProductoPropuestaBody {
  status?: ProposalStatus;
  name?: string | null;
  shortDescription?: string | null;
  brand?: string | null;
  description?: string | null;
  categoryStatus?: ProposalStatus;
  usePendingSuggestion?: boolean;
  dismissPendingSuggestion?: boolean;
}

export interface CategoriaHojaOpcion {
  idCategoria: number;
  name: string;
  slug: string;
  path: string;
}

export interface ActualizarCategoriaPropuestaBody {
  idCategoria?: number;
  name?: string;
  slug?: string;
}

export interface AtributoCatalogoValorOpcion {
  idValor: number;
  value: string;
}

export interface AtributoCatalogoOpcion {
  idAtributo: number;
  name: string;
  type: ProposalType;
  unit: string | null;
  values: AtributoCatalogoValorOpcion[];
}

export interface CrearAtributoPropuestaBody {
  idAtributo: number;
  idValor: number;
  reason?: string;
}

export interface CrearPresentacionPropuestaBody {
  name: string;
  unitsReference: number;
  minimum: number;
  step: number;
  order?: number;
  principal?: boolean;
  reason?: string;
}

export interface ActualizarEjeVariantePropuestaBody {
  status?: ProposalStatus;
  attributeName?: string | null;
  noVariantsConfirmed?: boolean;
  usePendingSuggestion?: boolean;
  dismissPendingSuggestion?: boolean;
}

export interface ActualizarAtributoPropuestaBody {
  status?: ProposalStatus;
  name?: string;
  value?: ProposalValue;
  type?: ProposalType;
  usePendingSuggestion?: boolean;
  dismissPendingSuggestion?: boolean;
}

export interface DiferencialPropuestaBody {
  attribute: string;
  value: ProposalValue;
}

export interface ActualizarVariantePropuestaBody {
  status?: ProposalStatus;
  name?: string;
  order?: number;
  differentiators?: DiferencialPropuestaBody[];
  usePendingSuggestion?: boolean;
  dismissPendingSuggestion?: boolean;
}

export interface CrearVariantePropuestaBody {
  name: string;
  differentiators: DiferencialPropuestaBody[];
  reason?: string;
  order?: number;
}

export interface ActualizarPresentacionPropuestaBody {
  status?: ProposalStatus;
  name?: string;
  reason?: string;
  unitsReference?: number | null;
  minimum?: number | null;
  step?: number | null;
  order?: number;
  principal?: boolean;
  usePendingSuggestion?: boolean;
  dismissPendingSuggestion?: boolean;
}

export interface SolicitarPropuestaBody {
  attachmentIds?: string[];
  scope?: ProposalRegenerationScope;
  instruction?: string;
}

export interface AprobarFichaBody {
  expectedFingerprint?: string | null;
  expectedRevision?: number;
}

export interface PrecioPresentacionPublicacionBody {
  presentacionId: string;
  precioComercial?: string;
  precioUnitario?: string;
}

export interface PublicarProductoBody {
  confirmar: boolean;
  expectedFingerprint?: string | null;
  expectedRevision?: number;
  preciosPresentacion: PrecioPresentacionPublicacionBody[];
}

export interface ProductoPublicadoResumen {
  idProducto: number;
  nombre: string;
  slug: string;
  estado: string;
}

export interface PublicarProductoRespuesta {
  draft: Borrador;
  producto: ProductoPublicadoResumen;
  alreadyPublished: boolean;
}
